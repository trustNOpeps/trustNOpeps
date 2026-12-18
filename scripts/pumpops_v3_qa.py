import sys, time, urllib.request, shutil, tempfile, pathlib, json, csv, hashlib, zipfile
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')+'/'
root=pathlib.Path(__file__).resolve().parents[1]/'apps/pumpops'
for attempt in range(15):
    try:
        for name in ('index.html','legacy-id.js','studio.html','studio.css','studio.js','pumps.js','hydro.js','maintenance.js','maintenance.html','network.html','network.js','lifecycle.html','lifecycle.js','curve-core.js','curve-app.js','vendor/xlsx.full.min.js'):
            with urllib.request.urlopen(base+name+'?v=4',timeout=20) as r:
                assert hashlib.sha256(r.read()).digest()==hashlib.sha256((root/name).read_bytes()).digest(),name
        print('PASS runtime source bytes 16',flush=True)
        break
    except Exception:
        if attempt==14: raise
        time.sleep(5)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,390,768,1440):
        c=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True,is_mobile=width<=390,has_touch=width<=390)
        page=c.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        assert page.goto(base+'?v=4',wait_until='domcontentloaded').ok
        assert page.locator('#cv-rows tr').count()==2
        assert 'All profiles meet' in page.locator('#cv-error').inner_text()
        assert page.locator('#cv-summary > div').count()==10
        assert page.locator('#baseline').inner_text().endswith(' kW')
        page.locator('#flow').fill('')
        assert page.locator('#csv').is_disabled()
        page.locator('#reset').click()
        assert page.locator('#csv').is_enabled()
        with tempfile.TemporaryDirectory() as td:
            path=pathlib.Path(td)
            for name,sel in [('report.json','#cv-json'),('results.csv','#cv-csv'),('project.json','#cv-save'),('results.xlsx','#cv-xlsx')]:
                with page.expect_download() as d: page.locator(sel).click()
                d.value.save_as(path/name)
            with zipfile.ZipFile(path/'results.xlsx') as z:
                assert z.testzip() is None and 'xl/workbook.xml' in z.namelist()
            report=json.loads((path/'report.json').read_text())
            assert report['eligible'] and report['result']['kwh']>0
            assert abs(report['rows'][0]['A']['q']-80)<1e-6
            assert abs(report['rows'][0]['B']['q']-80)<1e-6
            assert 'baseline_kW' in (path/'results.csv').read_text()
            profile=page.locator('#cv-profile').input_value()
            page.locator('#cv-profile').fill(profile.replace(',100,80',',100,90'))
            assert page.locator('#cv-json').is_disabled()
            page.locator('#cv-run').click()
            assert 'Economics withheld' in page.locator('#cv-error').inner_text()
            assert page.locator('#cv-summary > div').count()==0
            page.locator('#cv-restore').set_input_files(path/'project.json')
            page.wait_for_function("document.querySelector('#cv-summary').children.length===10")
            curve=path/'curve.csv'
            curve.write_text('flow,head,eff_pct\n0,60,45\n100,40,78\n200,0,50')
            page.locator('#cv-fileA').set_input_files(curve)
            page.wait_for_function("document.querySelector('#cv-error').textContent.includes('Imported')")
            page.locator('#cv-run').click()
            assert 'All profiles meet' in page.locator('#cv-error').inner_text()
            duty=path/'duty.csv'
            duty.write_text(profile)
            page.locator('#cv-fileP').set_input_files(duty)
            page.wait_for_function("document.querySelector('#cv-error').textContent.includes('Imported')")
            page.locator('#cv-run').click()
            assert 'All profiles meet' in page.locator('#cv-error').inner_text()
        page.locator('#cv-view').select_option('1')
        assert 'Reduced demand' in page.locator('#cv-chart-note').inner_text()
        page.evaluate("window.print=()=>{window.__print=document.body.classList.contains('curve-print')}")
        page.locator('#cv-print').click()
        assert page.evaluate('window.__print===true')
        if width==1440:
            page.evaluate("document.body.classList.add('curve-print')")
            pdf=page.pdf(path='pumpops-v3-report.pdf',format='A4',print_background=True)
            assert pdf.startswith(b'%PDF') and len(pdf)>1000
            page.evaluate("document.body.classList.remove('curve-print')")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'),width
        assert not errors,errors
        page.screenshot(path=f'pumpops-v3-{width}.png',full_page=True)
        print('PASS viewport',width,'fixed duty, curves, VFD, service gate, CSV/JSON/XLSX, restore, print',flush=True)
        c.close()
    browser.close()

# Run the system studio regression against this same base URL.
import subprocess
subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name("pumpops_studio_qa.py")), base], check=True)
