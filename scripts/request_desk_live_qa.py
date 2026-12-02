"""Check deployed bytes and execute read-only/public local-first workflow."""
import hashlib, pathlib, time, urllib.request, shutil, tempfile, zipfile
from playwright.sync_api import sync_playwright
BASE='https://trustnopeps.github.io/trustNOpeps/apps/request-desk/'
ROOT=pathlib.Path(__file__).resolve().parents[1]/'apps/request-desk'
FILES=('index.html','app.js','core.js','styles.css','xlsx-worker.js','vendor/xlsx.full.min.js')
for attempt in range(12):
    try:
        for name in FILES:
            with urllib.request.urlopen(BASE+name+'?release=v2-20261202',timeout=20) as r:
                assert r.status==200,name
                assert hashlib.sha256(r.read()).digest()==hashlib.sha256((ROOT/name).read_bytes()).digest(),name
        print('PASS live source bytes',len(FILES),flush=True)
        break
    except Exception as e:
        if attempt==11: raise
        print('Publication not yet synchronized:',str(e),flush=True)
        time.sleep(5)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,390,768,1440):
        c=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True,has_touch=width<=390,is_mobile=width<=390)
        page=c.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        res=page.goto(BASE+'?release=v2-20261202',wait_until='domcontentloaded')
        assert res and res.ok
        page.locator('#sample').click()
        assert page.locator('#eligible').inner_text()=='2'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        with tempfile.TemporaryDirectory() as td:
            with page.expect_download() as d:
                page.locator('#xlsx').click()
            path=pathlib.Path(td)/'evaluation.xlsx'
            d.value.save_as(path)
            with zipfile.ZipFile(path) as z:
                assert z.testzip() is None and 'xl/workbook.xml' in z.namelist()
        assert not errors,errors
        print('PASS live viewport',width,'sample / comparison / XLSX',flush=True)
        c.close()
    browser.close()
