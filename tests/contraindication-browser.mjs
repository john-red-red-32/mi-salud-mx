import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
await mkdir('treatment-previews',{recursive:true});
async function mount(page,contra){
 await page.goto('http://127.0.0.1:4173/');
 await page.evaluate(async contraindicated=>{
  const [{mountMedicationScanner},{safetyEngine}]=await Promise.all([import('/features/medication-scanner/ui.mjs'),import('/features/medication-safety/core.mjs')]);
  // Explicitly synthetic test history; not a change to Mariana's shared clinical fixture.
  const history={conditionsReviewed:true,allergiesReviewed:true,conditions:contraindicated?[{code:'nsaid-induced-asthma',source:'clinician',confirmed:true}]:[],allergies:[]};
  const root=document.createElement('main');document.body.replaceChildren(root);
  const safetyAdapter=req=>safetyEngine.scannerAdapter({...req,history});
  mountMedicationScanner(root,{safetyAdapter,previewOnly:true,reviewSaved:rows=>{const current=rows.filter(m=>m.confirmed&&m.treatmentStatus==='taking');return current.length?safetyAdapter({candidate:current[0],medications:current.slice(1)}):null;}});
 },contra);
}
try{
 for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await mount(page,true);
 await page.getByRole('button',{name:'Escanear medicamento',exact:true}).click();await page.getByRole('button',{name:'Usar muestra de demostración'}).click();await page.getByRole('button',{name:'Analizar medicamento'}).click();
 await page.locator('#ms-confirm').check();await page.getByRole('button',{name:'Revisar seguridad'}).click();
 const popup=page.getByRole('alertdialog',{name:'Contraindicación detectada'});await popup.waitFor();
 await popup.getByRole('heading',{name:'Ibuprofeno y asma desencadenada por AINE'}).waitFor();
 assert.equal(await popup.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(249, 229, 226)');
 assert.equal(await popup.evaluate(n=>getComputedStyle(n).animationName),'ms-warning-expand');
 assert.equal(await popup.locator('.ms-warning-emblem svg').count(),1);
 assert.equal(await popup.getByRole('link').count(),1);
 const close=popup.getByRole('button',{name:'Cerrar alerta'});await close.waitFor();
 const [a,b]=await Promise.all([popup.boundingBox(),close.boundingBox()]);assert.ok(b.x>a.x+a.width/2&&b.y<a.y+50);
 await page.waitForTimeout(300);await page.screenshot({path:'treatment-previews/'+width+'-contraindication-popup.png'});
 await close.click();await popup.waitFor({state:'detached'});
 const inline=page.locator('.ms-result .ms-alert[data-tone=danger]');await inline.getByText('Ibuprofeno y asma desencadenada por AINE',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Guardar medicamento'}).click();
 const saved=page.locator('.ms-saved-alerts .ms-alert[data-tone=danger]');await saved.getByText('Ibuprofeno y asma desencadenada por AINE',{exact:true}).waitFor();
 assert.equal(await page.getByRole('alertdialog').count(),0);
 await mount(page,true);await page.locator('.ms-saved-alerts .ms-alert[data-tone=danger]').waitFor();assert.equal(await page.getByRole('alertdialog').count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 assert.deepEqual(errors,[]);console.log('PASS '+width+'px: verified contraindication, red animated popup, top-right close, inline alert, saved alert and reload.');await page.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await mount(page,false);
 await page.getByRole('button',{name:'Escanear medicamento',exact:true}).click();await page.getByRole('button',{name:'Usar muestra de demostración'}).click();await page.getByRole('button',{name:'Analizar medicamento'}).click();await page.locator('#ms-confirm').check();await page.getByRole('button',{name:'Revisar seguridad'}).click();
 await page.locator('.ms-result .ms-alert[data-tone=warning]').getByText('Ibuprofeno y warfarina',{exact:true}).waitFor();assert.equal(await page.getByRole('alertdialog').count(),0);
 console.log('PASS interaction remains a distinct inline warning, not a contraindication.');await page.close();
}finally{await browser.close();}
