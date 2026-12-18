"""Browser + neutral CAD acceptance. Run from repository root."""
import json, math, os, pathlib, tempfile, threading, zipfile, csv, io
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import xml.etree.ElementTree as ET
import cadquery as cq
import ezdxf
from reference import verify_frame
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def verify_zip(path,count):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        assert set(z.namelist())=={"analysis.json","members.csv","frame.step","plan.dxf","drawing.svg","cuts.csv","quotation.csv","project.json","frame.FCMacro","screening.json","manifest.json","README.txt"}
        manifest=json.loads(z.read("manifest.json"))
        assert manifest["version"]=="4.0" and manifest["units"]=="mm"
        assert manifest["geometry"]["members"]==count and manifest["cutStock"]["minimumBarCountProven"] is True
        p=json.loads(z.read("project.json"))
        assert p["version"]==4
        w,d,h,s,t=map(lambda k:float(p[k]),("w","d","h","s","t"))
        total=4*h+(count-4)/2*(w-2*s+d-2*s)
        step=path.parent/"frame.step"
        step.write_bytes(z.read("frame.step"))
        shape=cq.importers.importStep(str(step)).val()
        solids=shape.Solids()
        assert len(solids)==count and all(x.isValid() for x in solids)
        assert math.isclose(sum(x.Volume() for x in solids),(s*s-(s-2*t)**2)*total,rel_tol=1e-7)
        report=json.loads(z.read("analysis.json"))
        verify_frame(report)
        assert report["frame"]["balance"]<1e-6 and report["frame"]["lambda"]>0
        assert report["geometry"]["interfaces"]==2*(count-4)
        assert len(z.read("members.csv").decode().splitlines())==count+1
        # Match by position, never assume a kernel preserves STEP ordering.
        def check_solids(solids):
            by_pos={}
            for obj in solids:
                b=obj.BoundingBox()
                by_pos[tuple(round(x,5) for x in (b.xmin,b.ymin,b.zmin))]=obj
            assert len(by_pos)==count and len(solids)==count
            for m in manifest["members"]:
                pos=tuple(round(x,5) for x in m["originMm"])
                obj=by_pos[pos]
                axis="XYZ".index(m["axis"])
                dim=[s,s,s]
                dim[axis]=m["lengthMm"]
                box=obj.BoundingBox()
                assert obj.isValid()
                assert all(abs(x-y)<1e-5 for x,y in zip(dim,(box.xlen,box.ylen,box.zlen)))
                assert math.isclose(obj.Volume(),(s*s-(s-2*t)**2)*dim[axis],rel_tol=1e-7)
                center=[x+l/2 for x,l in zip(pos,dim)]
                assert not obj.isInside(tuple(center))
                for j in range(3):
                    if j==axis: continue
                    for side in [1,-1]:
                        wall=center.copy()
                        wall[j]+=side*(s-t)/2
                        assert obj.isInside(tuple(wall))
                        wall[j]-=side*t
                        assert not obj.isInside(tuple(wall))
        check_solids(solids)
        for i,solid in enumerate(solids):
            for other in solids[:i]:
                assert sum(s.Volume() for s in solid.intersect(other).Solids())<1e-6
        rewritten=path.parent/"reexport.step"
        cq.exporters.export(shape,str(rewritten))
        check_solids(cq.importers.importStep(str(rewritten)).val().Solids())
        bb=shape.BoundingBox()
        assert all(math.isclose(a,b,abs_tol=1e-5) for a,b in zip((bb.xlen,bb.ylen,bb.zlen),(w,d,h)))
        doc=ezdxf.read(io.StringIO(z.read("plan.dxf").decode()))
        assert doc.units==4 and len(doc.modelspace().query("LINE"))==32
        assert not doc.audit().errors
        def segments(doc):
            return sorted(tuple(sorted((tuple(round(x,6) for x in e.dxf.start),
                                       tuple(round(x,6) for x in e.dxf.end))))
                          for e in doc.modelspace().query("LINE"))
        expected=[]
        for x,y,a,b in ([(x,y,s,s) for x in (0,w-s) for y in (0,d-s)]
                        +[(s,y,w-2*s,s) for y in (0,d-s)]+[(x,s,s,d-2*s) for x in (0,w-s)]):
            pts=[(round(X,6),round(Y,6),0) for X,Y in [(x,y),(x+a,y),(x+a,y+b),(x,y+b)]]
            expected.extend(tuple(sorted((u,v))) for u,v in zip(pts,pts[1:]+pts[:1]))
        assert segments(doc)==sorted(expected)
        doc.saveas(str(path.parent/"roundtrip.dxf"))
        reopened=ezdxf.readfile(str(path.parent/"roundtrip.dxf"))
        assert segments(reopened)==segments(doc) and not reopened.audit().errors
        svg=ET.fromstring(z.read("drawing.svg"))
        assert all(m["id"] in list(svg.itertext()) for m in manifest["members"])
        if os.getenv("FABFRAME_CAD_DIR"):
            folder=pathlib.Path(os.environ["FABFRAME_CAD_DIR"])
            folder.mkdir(exist_ok=True,parents=True)
            (folder/(path.stem+".FCMacro")).write_bytes(z.read("frame.FCMacro"))
            (folder/(path.stem+".step")).write_bytes(z.read("frame.step"))
            (folder/(path.stem+".json")).write_bytes(z.read("manifest.json"))
        cuts=list(csv.reader(io.StringIO(z.read("cuts.csv").decode())))
        assert sum(int(x[2]) for x in cuts[1:4])==count
        assert math.isclose(sum(float(x[3]) for x in cuts[1:4]),total)
        assert {row[5] for row in cuts[6:]}=={m["id"] for m in manifest["members"]}
        assert json.loads(z.read("screening.json"))["quote"]["total"]>=0
        compile(z.read("frame.FCMacro"),"frame.FCMacro","exec")
with tempfile.TemporaryDirectory() as td, sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox"])
    for width in (320,390,768,1440):
        context=browser.new_context(locale="en-GB",viewport={"width":width,"height":900},accept_downloads=True)
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url)
        assert page.locator("#mass").inner_text()=="11.11 kg"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"),width
        assert page.locator("#package").is_enabled()
        for design,count in (("upper",8),("open",12),("mid",16)):
            page.locator("#design").select_option(design)
            assert str(count) in page.locator("#piececount").inner_text()
            assert page.locator("#package").is_enabled()
            if width==1440:
                with page.expect_download() as download:
                    page.locator("#package").click()
                path=pathlib.Path(td)/f"{design}.zip"
                download.value.save_as(path)
                verify_zip(path,count)
                print("PASS browser ZIP / STEP / DXF",design,count,flush=True)
        if width==1440:
            page.locator("#w").fill("712.5")
            page.locator("#s").fill("32.1")
            page.locator("#h").fill("802.3")
            page.locator("#t").fill("1.8")
            page.locator("#support").select_option("pinned")
            page.locator("#fx").fill("-45")
            page.locator("#fy").fill("65")
            with page.expect_download() as download:
                page.locator("#package").click()
            path=pathlib.Path(td)/"fractional.zip"
            download.value.save_as(path)
            verify_zip(path,16)
            print("PASS fractional geometry and CAD round trip",flush=True)
        page.locator("#kerf").fill("")
        assert page.locator("#step").is_disabled() and page.locator("#package").is_disabled()
        page.locator("#reset").click()
        assert page.locator("#package").is_enabled()
        page.locator("#load").fill("")
        assert page.locator("#package").is_disabled()
        page.locator("#load").fill("500")
        assert page.locator("#package").is_enabled()
        page.locator("#id").click()
        assert page.locator("html").get_attribute("lang")=="id"
        assert page.locator("#mass").inner_text()=="11,11 kg"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.locator("#wcount").fill("1.5")
        assert page.locator("#json").is_disabled()
        assert page.evaluate("JSON.parse(localStorage.getItem('fabframe-v2')).wcount")=="2"
        page.locator("#wcount").fill("2")
        page.locator("#axis").select_option("depth")
        assert "340" in page.locator("#beamresult").inner_text()
        page.locator("#fatigueType").select_option("demo")
        page.locator("#cycles2").fill("500000")
        page.locator("#min1").fill("-1")
        assert "0,011552" in page.locator("#fatigueResult").inner_text()
        page.locator("#shape").select_option("mode")
        assert "Modus" in page.locator("#scaleNote").inner_text()
        page.locator("#compareFrames").click()
        assert page.locator("#alternatives tbody tr").count()==3
        if width==1440:
            with page.expect_download() as download:
                page.locator("#layoutFile").click()
            assert download.value.suggested_filename=="fabframe-comparison.csv"
            comparison=pathlib.Path(td)/"comparison.csv"
            download.value.save_as(comparison)
            rows=list(csv.reader(io.StringIO(comparison.read_text())))
            assert len(rows)==4 and [int(r[2]) for r in rows[1:]]==[1,2,2]
        page.locator("#gravity").select_option("off")
        assert "0,16077" in page.locator("#globalResult").inner_text()
        page.locator("#support").select_option("pinned")
        page.locator("#fx").fill("500")
        assert "angkur" in page.locator("#structureAlert").inner_text()
        page.locator("#secondPanel summary").click()
        page.locator("#order").select_option("second")
        page.locator("#bow").fill("1")
        assert page.evaluate("proState.frame.second.length===2 && proState.frame.second.every(s=>s.converged && s.ratio<1e-7)")
        page.locator("#evidence > summary").click()
        for kind,raw in [("weld","0,0\n60,30\n0,0"),("trial","1,-0.1"),("offers","50000,0\n50000,1")]:
            page.locator("#eKind").select_option(kind)
            page.locator("#eSource").fill("QA fixture")
            if kind=="weld":
                for key,value in [("eRef","80"),("eN","2000000"),("eM","3")]:
                    page.locator("#"+key).fill(value)
            page.locator("#eRaw").fill(raw)
            page.locator("#eRun").click()
            assert page.locator("#eSave").is_enabled()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            page.locator("#eRaw").fill("1,")
            assert page.locator("#eSave").is_disabled()
        page.locator("#material").select_option("2700")
        assert not page.locator("#elastic").input_value()
        assert page.locator("#package").is_disabled()
        if width==1440:
            with page.expect_download() as download:
                page.locator("#shop").click()
            path=pathlib.Path(td)/"workshop.zip"
            download.value.save_as(path)
            with zipfile.ZipFile(path) as z:
                assert z.testzip() is None
                assert set(z.namelist())=={"plan.dxf","frame.step","drawing.svg","cuts.csv","README.txt"}
        assert not errors,errors
        print("PASS viewport",width,flush=True)
        context.close()
    browser.close()
server.shutdown()
