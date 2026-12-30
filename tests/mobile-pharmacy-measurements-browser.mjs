import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch();
try {
 for(const width of [320,390,430,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});
  await page.route('**/api/demo-profile',route=>route.fulfill({json:{id:'similares-mobile-test',name:'Farmacias Similares',branchName:'Sucursal Centro',postalCode:'48300'}}));
  for(const name of ['commercial','wearable']){
   await page.goto(base+'#/'+name);
   await page.locator('main[data-route="'+name+'"] .shop-pharmacy').waitFor();
   const brand=page.locator('.shop-pharmacy-name'),menu=page.locator('main .menu'),change=page.locator('.shop-change');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+width+' '+name);
   if(width<=760){
    const a=await menu.boundingBox(),b=await brand.boundingBox();
    assert.ok(a&&b&&a.x+a.width<=b.x+1&&Math.abs(a.y-b.y)<18,'menu beside pharmacy '+width+' '+name);
    assert.ok((await change.boundingBox()).height>=44,'branch action touch target');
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
