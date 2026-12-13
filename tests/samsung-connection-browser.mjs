import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4173/';
const target='https://v3.account.samsung.com/';
const locales=[['es-MX','Conectar con Samsung','Integración en desarrollo'],['en-GB','Connect with Samsung','Integration in development'],['fr-FR','Se connecter à Samsung','Intégration en cours de développement']];
const browser=await chromium.launch({headless:true});
await mkdir('samsung-preview-screenshots',{recursive:true});
let requested=0;
try{
 for(const width of [320,390,1280]) {
  const context=await browser.newContext({viewport:{width,height:844}});
  // Intercept the third-party request at the browser boundary. No real login or credentials.
  await context.route(target,route=>{requested++;return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>External navigation test</title>'});});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'#/wearable');
  await page.locator('.wd-grid').waitFor();
  const metrics=await page.locator('.wd-metric .wd-value').allTextContents();
  assert.equal(metrics.length,5);
  const status=await page.locator('.wd-status').textContent();
  const originalUrl=page.url();
  const selectLocale=async locale=>{
   if(width<760&&!(await page.locator('.sidebar').evaluate(n=>n.classList.contains('open'))))await page.locator('.menu').click();
   await page.locator('.mi-language select').selectOption(locale);
   await page.waitForFunction(l=>document.documentElement.lang===l,locale);
   if(width<760&&await page.locator('.sidebar').evaluate(n=>n.classList.contains('open')))await page.locator('.menu').click();
  };
  for(const [locale,label,disclosure] of locales){
   await selectLocale(locale);
   const card=page.locator('.wd-samsung-preview'),link=card.locator('a');
   await card.getByText(disclosure,{exact:false}).waitFor();
   assert.ok((await link.innerText()).includes(label));
   assert.equal(await link.getAttribute('href'),target);
   assert.equal(await link.getAttribute('target'),'_blank');
   assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
   assert.equal(await link.getAttribute('referrerpolicy'),'no-referrer');
   assert.equal(await card.locator('input,form').count(),0);
   assert.ok(await card.evaluate(n=>n.previousElementSibling?.classList.contains('wd-hero')));
   assert.ok(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'card overflow '+width+' '+locale);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+width+' '+locale);
   assert.ok((await link.boundingBox()).height>=44);
   const before=await page.evaluate(()=>JSON.stringify(localStorage));
   const pending=context.waitForEvent('page');await link.click();const external=await pending;await external.waitForLoadState('domcontentloaded');
   assert.equal(external.url(),target);assert.equal(await external.evaluate(()=>window.opener),null);
   await external.close();assert.equal(page.url(),originalUrl);assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
   assert.equal(await page.locator('.wd-metric').count(),5);
   await card.screenshot({path:'samsung-preview-screenshots/'+width+'-'+locale+'.png'});
  }
  await selectLocale('es-MX');
  assert.deepEqual(await page.locator('.wd-metric .wd-value').allTextContents(),metrics);
  assert.equal(await page.locator('.wd-status').textContent(),status);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: nine responsive locale cases, nine external navigation requests, no opener, no state changes; requests intercepted before Samsung sign-in');
 assert.equal(requested,9);
}finally{await browser.close();}
