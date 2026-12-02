"""Browser + neutral CAD acceptance. Run from repository root."""
import json, math, os, pathlib, tempfile, threading, zipfile, csv, io
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import xml.etree.ElementTree as ET
import cadquery as cq
import ezdxf
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
def verify_zip(path,count):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        assert set(z.namelist())=={"frame.step","plan.dxf","drawing.svg","cuts.csv","quotation.csv","project.json","frame.FCMacro","screening.json","manifest.json","README.txt"}
        manifest=json.loads(z.read("manifest.json"))
        assert manifest["version"]=="3.1" and manifest["units"]=="mm"
        assert manifest["geometry"]["members"]==count and manifest["cutStock"]["minimumBarCountProven"] is True
        p=json.loads(z.read("project.json"))
        assert p["version"]==3
        w,d,h,s,t=map(lambda k:float(p[k]),("w","d","h","s","t"))
        total=4*h+(count-4)/2*(w-2*s+d-2*s)
        step=path.parent/"frame.step"
        step.write_bytes(z.read("frame.step"))
        shape=cq.importers.importStep(str(step)).val()
        solids=shape.Solids()
        assert len(solids)==count and all(x.isValid() for x in solids)
        assert math.isclose(sum(x.Volume() for x in solids),(s*s-(s-2*t)**2)*total,rel_tol=1e-7)
        bb=shape.BoundingBox()
        assert all(math.isclose(a,b,abs_tol=1e-5) for a,b in zip((bb.xlen,bb.ylen,bb.zlen),(w,d,h)))
        doc=ezdxf.read(io.StringIO(z.read("plan.dxf").decode()))
        assert doc.units==4 and len(doc.modelspace().query("LINE"))==32
        assert not doc.audit().errors
        ET.fromstring(z.read("drawing.svg"))
        cuts=list(csv.reader(io.StringIO(z.read("cuts.csv").decode())))
        assert sum(int(x[2]) for x in cuts[1:4])==count
        assert math.isclose(sum(float(x[3]) for x in cuts[1:4]),total)
        assert json.loads(z.read("screening.json"))["quote"]["total"]>=0
        compile(z.read("frame.FCMacro"),"frame.FCMacro","exec")
with tempfile.TemporaryDirectory() as td, sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox"])
    for width in (320,390,768,1440):
        context=browser.new_context(viewport={"width":width,"height":900},accept_downloads=True)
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
        page.locator("#kerf").fill("")
        assert page.locator("#step").is_disabled() and page.locator("#package").is_disabled()
        page.locator("#reset").click()
        assert page.locator("#package").is_enabled()
        page.locator("#load").fill("")
        assert page.locator("#package").is_disabled()
        page.locator("#load").fill("500")
        assert page.locator("#package").is_enabled()
        assert not errors,errors
        print("PASS viewport",width,flush=True)
        context.close()
    browser.close()
server.shutdown()
