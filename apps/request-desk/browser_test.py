from playwright.sync_api import sync_playwright
import json, tempfile, pathlib, time, urllib.request, shutil
for i in range(20):
    try:
        urllib.request.urlopen('http://127.0.0.1:8000').close()
        break
    except Exception:
        time.sleep(.5)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (320,390,768,1440):
        c=browser.new_context(viewport={'width':width,'height':900},accept_downloads=True)
        page=c.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.goto('http://127.0.0.1:8000')
        page.locator('#name').fill('Cable')
        page.locator('#unit').fill('roll')
        page.locator('#quantity').fill('2')
        page.locator('#submit').click()
        assert page.locator('#count').inner_text()=='1'
        page.locator('#suppliername').fill('Example A')
        page.locator('#suppliersubmit').click()
        page.locator('#price-0').fill('100')
        page.locator('#quality').fill('80')
        page.locator('#lead').fill('3')
        page.locator('#responsive').check()
        page.locator('#quotesave').click()
        assert page.locator('#eligible').inner_text()=='1'
        page.get_by_role('button',name='Pilih Example A').click()
        assert 'Example A' in page.locator('#selection').inner_text()
        page.reload()
        assert page.locator('#eligible').inner_text()=='1'
        assert page.locator('#stage').input_value()=='selected'
        with tempfile.TemporaryDirectory() as tmp:
            with page.expect_download() as d:
                page.locator('#json').click()
            path=pathlib.Path(tmp)/'backup.json'
            d.value.save_as(path)
            data=json.loads(path.read_text())
            assert data['selected'] and data['quotes'][0]['prices']==[100]
            page.locator('#new').click()
            assert page.locator('#count').inner_text()=='0'
            page.locator('#restore').set_input_files(path)
            page.wait_for_function("document.getElementById('count').textContent === '1'")
            assert page.locator('#count').inner_text()=='1'
            with page.expect_download() as d:
                page.locator('#xlsx').click()
            book=pathlib.Path(tmp)/'evaluation.xlsx'
            d.value.save_as(book)
            import zipfile
            with zipfile.ZipFile(book) as z:
                assert z.testzip() is None and 'xl/workbook.xml' in z.namelist()
            with page.expect_download() as d:
                page.locator('#xlsxitems').click()
            book=pathlib.Path(tmp)/'items.xlsx'
            d.value.save_as(book)
            page.locator('#importcsv').set_input_files(book)
            page.wait_for_function("document.getElementById('eligible').textContent === '0'")
            assert page.locator('#count').inner_text()=='1'
            page.locator('#restore').set_input_files(path)
            page.wait_for_function("document.getElementById('eligible').textContent === '1'")
            with page.expect_download() as d:
                page.locator('#comparisoncsv').click()
            csv=pathlib.Path(tmp)/'eval.csv'
            d.value.save_as(csv)
            assert 'Example A' in csv.read_text()
            with page.expect_download() as d:
                page.locator('#csv').click()
            csv=pathlib.Path(tmp)/'items.csv'
            d.value.save_as(csv)
            page.locator('#importcsv').set_input_files(csv)
            page.wait_for_function("document.getElementById('eligible').textContent === '0'")
            assert page.locator('#count').inner_text()=='1'
            assert page.locator('#eligible').inner_text()=='0'
        page.locator('#sample').click()
        assert page.locator('#eligible').inner_text()=='2'
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
        page.emulate_media(media='print')
        page.evaluate("window.print=()=>{window.__printed=document.getElementById('printsheet').innerText}")
        page.locator('#print').evaluate('(el)=>el.click()')
        assert 'REQUEST DESK / RFQ DRAFT' in page.evaluate('window.__printed')
        page.emulate_media(media='screen')
        assert not errors,errors
        print('PASS viewport',width,'RFQ, supplier, quote, select, persistence, backup, CSV, XLSX, print content, demo',flush=True)
        c.close()
    browser.close()
