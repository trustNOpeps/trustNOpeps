"""Verify live publication bytes and synthetic signal analysis."""
import hashlib, json, pathlib, time, urllib.request, shutil, tempfile
from playwright.sync_api import sync_playwright
BASE='https://trustnopeps.github.io/trustNOpeps/apps/machinescope/'
ROOT=pathlib.Path(__file__).resolve().parents[1]/'apps/machinescope'
FILES=('index.html','app.js','core.js','style.css')
for attempt in range(12):
    try:
        for name in FILES:
            with urllib.request.urlopen(BASE+name+'?release=ms21-7ef3c71',timeout=20) as r:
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
        res=page.goto(BASE+'?release=ms21-7ef3c71',wait_until='domcontentloaded')
        assert res and res.ok
        assert page.locator('#dominant').inner_text()=='32'
        assert page.locator('#count').inner_text()=='1024'
        page.locator('#rpm').fill('1920')
        page.locator('#rpm').dispatch_event('change')
        assert page.locator('#peakRows tr td:last-child').all_text_contents()[:2]==['1','2']
        assert page.locator('html').get_attribute('lang')=='id'
        assert page.locator('h1').inner_text()=='Dengarkan mesin Anda.'
        page.locator('#language').select_option('en')
        assert page.locator('h1').inner_text()=='Listen to your machine.'
        assert page.locator('#rpm').input_value()=='1920'
        assert page.locator('#dominant').inner_text()=='32'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        page.locator('#mode').select_option('time')
        assert page.locator('#dominant').inner_text()=='32'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        with tempfile.TemporaryDirectory() as td:
            with page.expect_download() as d:
                page.locator('#export').click()
            path=pathlib.Path(td)/'report.json'
            d.value.save_as(path)
            report=json.loads(path.read_text())
            assert report['synthetic'] is True and report['spectrum']['dominant']['frequency']==32
        page.reload()
        assert page.locator('html').get_attribute('lang')=='en'
        assert not errors,errors
        print('PASS live viewport',width,'FFT / timestamp mapping / JSON report',flush=True)
        c.close()
    browser.close()
