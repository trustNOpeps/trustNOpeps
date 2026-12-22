const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
for(const engine of [chromium]){
 const browser=await engine.launch({channel:'msedge'});
 try {
 for(const width of [360,844,768,1366,1920]){
 const page=await browser.newPage({viewport:{width,height:({360:800,844:390,768:1024,1366:768,1920:1080})[width]}});
 page.setDefaultTimeout(12000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const path of ['index.html','id.html']){
 await page.goto('https://trustnopeps.github.io/trustNOpeps/tamuform/'+path);
 const metrics=await page.evaluate(async()=>{
 await document.fonts.ready;
 const r=s=>document.querySelector(s).getBoundingClientRect();
 return [document.documentElement.scrollWidth-innerWidth,r('.object-caption').top-r('.paper').bottom];
 });
 assert.equal(metrics[0],0);assert(metrics[1]>30);
 await page.click('a[href*="workspace"]');
 await page.waitForLoadState('domcontentloaded');
 if(!(await page.locator('script[src*="20261223e"]').count())){
   await page.reload({waitUntil:'domcontentloaded'});
 }
 assert.equal(await page.locator('script[src*="20261223e"]').count(),1,'new CRM build expected');
 const card=page.locator('.lead-card').first();
 await card.locator('select').selectOption('won');await card.locator('button').click();
 await page.fill('[name=q]','zzz');await page.click('#preview-filter [type=submit]');
 assert.equal(await page.locator('.lead-card:visible').count(),0);
 await page.click('#clear-filter');await page.click('#switch-language');
 assert.equal(await page.locator('.metric-grid strong').last().textContent(),'1');
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#export-example')]);
 assert.equal(await dl.failure(),null);
 await page.reload();assert.equal(await card.locator('select').inputValue(),'new');
 assert.deepEqual(errors,[]);
 console.log('PASS',engine.name(),browser.version(),width,path,metrics);
 }
 await page.close()
 }
 }finally{await browser.close()}
}
})().catch(e=>{console.error(e);process.exit(1)})