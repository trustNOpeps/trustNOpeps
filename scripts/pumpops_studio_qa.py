"""Run against the served PumpOps directory, e.g. python scripts/pumpops_studio_qa.py http://localhost:8000/."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/') + '/'
widths = (320, 375, 390, 430, 768, 820, 1024, 1280, 1440, 1920)
ready = {
    'studio': '#report article',
    'network': '#results table',
    'maintenance': '#run',
    'lifecycle': '#output table',
}


def exercise(page, name):
    if name == 'studio':
        result = page.locator('#report article').first
        duty = page.locator('#editor [name=duty]')
        original = duty.input_value()
        assert original
        duty.fill('')
        assert not result.is_visible(), 'Results remained visible after clearing duty'
        duty.fill(original)
        page.locator('#editor').evaluate('(form) => form.requestSubmit()')
        result.wait_for(state='visible')
        title = page.locator('#title').inner_text()
        page.locator('#lang').click()
        assert page.locator('#title').inner_text() != title, 'Studio language did not change'
        page.locator('#lang').click()
        assert page.locator('#title').inner_text() == title
        page.locator('#editor').evaluate('(form) => form.requestSubmit()')
        result.wait_for(state='visible')
    elif name == 'network':
        assert page.locator('#results table').count() >= 3
        assert page.locator('#export').is_enabled()
        page.locator('#example').click()
        assert '72.000' in page.locator('#results').inner_text()
        assert '108.000' in page.locator('#results').inner_text()
        page.locator('#factors').fill('0')
        assert page.locator('#hourly').is_disabled()
        page.locator('#run').click()
        assert page.locator('#export').is_disabled()
        page.locator('#example').click()
        assert page.locator('#hourly').is_enabled()
    elif name == 'maintenance':
        before = page.locator('#run').inner_text()
        page.locator('#lang').click()
        assert before and before != page.locator('#run').inner_text()
        page.locator('#lang').click()
    elif name == 'lifecycle':
        page.locator('#same').check()
        assert 'NPV' in page.locator('#output').inner_text()
        page.locator('#factor').fill('0.7')
        assert page.locator('#error').inner_text()
        assert not page.locator('#output').inner_text()
        page.locator('#source').fill('Synthetic QA fixture')
        assert 'NPV' in page.locator('#output').inner_text()


with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
        args=['--no-sandbox', '--disable-dev-shm-usage'],
    )
    for width in widths:
        context = browser.new_context(viewport={'width': width, 'height': 900},
                                      is_mobile=width <= 430, has_touch=width <= 430)
        page = context.new_page()
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
        for name, selector in ready.items():
            url = base + name + '.html'
            response = page.goto(url, wait_until='load')
            assert response.ok, (url, response.status)
            assert not errors, (name, width, errors)
            page.locator(selector).first.wait_for(state='visible')
            exercise(page, name)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'), (name, width)
            if width in (390, 1440):
                page.screenshot(path=f'pumpops-studio-{name}-{width}.png', full_page=True)
            if width == 1440:
                pdf = page.pdf(path=f'pumpops-studio-{name}.pdf', format='A4', print_background=True)
                assert pdf.startswith(b'%PDF') and len(pdf) > 1000, name
            assert not errors, (name, width, errors)
            print('PASS', name, width, flush=True)
        context.close()
    browser.close()
