from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select, WebDriverWait
with webdriver.Safari() as d:
    print('Safari', d.capabilities['browserVersion'])
    def find(selector):
        return d.find_element(By.CSS_SELECTOR,selector)
    for path in ('index.html','id.html'):
        d.get('https://trustnopeps.github.io/trustNOpeps/tamuform/'+path)
        print(d.get_window_size())
        assert find('.object-caption').rect['y']-find('.paper').rect['y']-find('.paper').rect['height']>30
        find('a[href*="workspace"]').click()
        WebDriverWait(d,10).until(lambda x:find('#export-example').is_enabled())
        Select(find('.lead-update select')).select_by_value('won')
        find('.lead-update button').click()
        find('[name=q]').send_keys('zzzz')
        find('#preview-filter button[type=submit]').click()
        assert not find('.lead-card').is_displayed()
        find('#clear-filter').click()
        find('#switch-language').click()
        assert find('.metric-grid div:last-child strong').text=='1'
        d.refresh()
        assert Select(find('.lead-update select')).first_selected_option.get_attribute('value')=='new'
        print('PASS',path)
