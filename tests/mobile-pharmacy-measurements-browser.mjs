import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch();
try {
 for(const width of [320,390,430,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.route('**/api/demo-profile',route=>route.fulfill({json:{id:'similares-mobile-test',name:'Farmacias Similares',branchName:'Sucursal Centro',postalCode:'48300'}}));
  for(const name of ['home','commercial','wearable']){
   await page.goto(base+'#/'+name);
   await page.locator('main[data-route="'+name+'"] .shop-pharmacy').waitFor();
   const brand=page.locator('.shop-pharmacy-name'),menu=page.locator('main .menu'),change=page.locator('.shop-change');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+width+' '+name);
   if(width<=760){
    const a=await menu.boundingBox(),b=await brand.boundingBox(),logo=await page.locator('.shop-pharmacy-logo').boundingBox();
    assert.ok(a&&b&&logo&&a.x+a.width<=logo.x+1&&Math.abs((a.y+a.height/2)-(logo.y+logo.height/2))<=1&&Math.abs((a.y+a.height/2)-(b.y+b.height/2))<=1,'menu, logo and name vertically aligned '+width+' '+name);
    const identity=page.locator('.shop-pharmacy');
    assert.equal(await identity.evaluate(el=>getComputedStyle(el).borderBottomWidth),'1px');
    await page.evaluate(()=>window.scrollTo(0,400));
    await page.waitForFunction(()=>window.scrollY>0);
    assert.ok(Math.abs((await identity.boundingBox()).y)<=1,'pharmacy identity remains at the viewport top '+width+' '+name);
    if(name!=='commercial')assert.ok((await page.locator('.mi-header-actions').boundingBox()).y<0,'quick actions scroll away');
    await page.evaluate(()=>window.scrollTo(0,0));
    assert.equal(await change.isVisible(),false,'branch change is hidden from mobile header');
    assert.equal(await page.locator('.shop-pharmacy .shop-branch-summary').isVisible(),false,'branch summary is hidden from mobile header');
    const h=await identity.boundingBox();assert.ok(Math.abs(a.y-h.y-(h.height-a.height-(a.y-h.y)-1))<=1,'even header padding');
    await brand.click();const details=page.locator('dialog[open]');await details.locator('.shop-info-change').waitFor();
    assert.ok((await details.locator('.shop-info-change').boundingBox()).height>=44,'branch change touch target in info dialog');
    await details.locator('.shop-info-change').click();await page.locator('dialog[open] .shop-info-change').waitFor({state:'hidden'});
    await page.locator('dialog[open] .mi-popup-close').click();
    await menu.click();await page.locator('.sidebar.open').waitFor();
    await page.locator('.drawer-close').click();await page.locator('.sidebar.open').waitFor({state:'hidden'});
   }else assert.equal(await menu.isVisible(),false);
  }
  await page.locator('.daily-measurement .daily-primary').click();
  const dialog=page.locator('dialog.daily-dialog[open]');
  assert.equal(await dialog.locator('input[name=fasted]').count(),2);
  assert.equal(await dialog.locator('input[name=fasted]:checked').count(),0);
  await dialog.locator('input[value=yes]').check();
  await dialog.locator('input[value=no]').check();
  assert.ok(await dialog.locator('input[value=no]').isChecked());
  await dialog.locator('.daily-extra summary').click();
  const box=await dialog.locator('.daily-extra').boundingBox();
  for(const field of await dialog.locator('.daily-extra input').all()){
   const input=await field.boundingBox();assert.ok(input.x-box.x>=10&&box.x+box.width-input.x-input.width>=10,'optional field padding '+width);
  }
  await page.close();
 }
 console.log('Mobile header and measurement regression checks passed.');
} finally {await browser.close();}
