import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});
await mkdir('persistent-safety-screenshots',{recursive:true});
try{for(const width of [390,1280]){
 const context=await browser.newContext({viewport:{width,height:844},permissions:['clipboard-read','clipboard-write']});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const go=async id=>{await page.goto(base+'#/'+id);await page.locator('main[data-route="'+id+'"]').waitFor();};
 const btn=(name)=>page.getByRole('button',{name,exact:true});
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 const cards=()=>page.locator('.ms-persistent-alerts .persistent-warning');
 const exact=async()=>{await cards().first().waitFor();assert.equal(await cards().count(),2);assert.deepEqual(await cards().evaluateAll(x=>x.map(n=>n.dataset.finding)),['MS-CON-003','MS-DDI-001']);};
 await go('medications');await btn('Escanear medicamento').click();await btn('Usar muestra de demostración').click();await btn('Analizar medicamento').click();
 assert.equal(await btn('Revisar seguridad').isDisabled(),true);await page.locator('#ms-confirm').check();await btn('Revisar seguridad').click();await page.locator('.ms-alert[data-tone=danger]').waitFor();await page.locator('.ms-alert[data-tone=warning]').first().waitFor();await btn('Guardar medicamento').click();
 await page.locator('.ms-treatment[data-group=pending]').waitFor();assert.equal(await page.locator('.ms-treatment[data-group=current]').count(),1);await exact();await fit();
 const alert=cards().first();assert.equal(await alert.evaluate(n=>n.open),false);await alert.locator('summary').click();assert.equal(await alert.evaluate(n=>n.open),true);assert.match(await alert.locator('a').getAttribute('href'),/cima.aemps.es/);await alert.locator('summary').click();assert.equal(await alert.evaluate(n=>n.open),false);
 await page.reload();await exact();await go('home');await page.getByText('2 alertas de seguridad',{exact:true}).first().waitFor();await btn('Mostrar mis medicamentos').click();
 const dialog=page.locator('dialog.medication-summary');await dialog.waitFor();assert.equal(await dialog.locator('.dash-med-row[data-status=taking]').count(),1);assert.equal(await dialog.locator('.dash-med-row[data-status=pending]').count(),1);
 assert.ok(await dialog.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert.ok(await dialog.locator('.med-summary-body').evaluate(n=>parseFloat(getComputedStyle(n).paddingLeft)>=16));await dialog.locator('.med-summary-safety>summary').click();assert.equal(await dialog.locator('.persistent-warning').count(),2);
 await dialog.getByRole('button',{name:'Copiar lista',exact:true}).click();await dialog.getByText('Lista copiada.',{exact:true}).waitFor();assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Ibuprofeno/);
 // Explicit test adapter only; verifies exactly the data handed to the native share API.
 await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__shareTest=data;}}));await dialog.getByRole('button',{name:'Compartir lista',exact:true}).click();assert.match(await page.evaluate(()=>window.__shareTest.text),/cima.aemps.es/);
 await page.screenshot({path:'persistent-safety-screenshots/'+width+'-summary.png',fullPage:true});await dialog.getByRole('button',{name:'Cerrar',exact:true}).click();
 await go('medications');await exact();await btn('Hablar con Mi Salud sobre estas alertas').click();await btn('Iniciar conversación').click();await btn('¿Por qué me salió esta alerta?').click();await page.getByText(/Antecedentes de úlcera péptica/).first().waitFor();await page.getByText(/Ibuprofeno y warfarina/).first().waitFor();
 await go('medications');await exact();const pending=page.locator('.ms-treatment[data-group=pending]');await pending.getByRole('button',{name:'Editar medicamento',exact:true}).click();await page.getByLabel('Estado del tratamiento').selectOption('taking');await page.getByRole('button',{name:'Revisar seguridad'}).click();await page.getByRole('button',{name:'Guardar medicamento'}).click();await page.waitForFunction(()=>document.querySelectorAll('.ms-treatment[data-group=current]').length===2);await exact();
 await page.locator('.ms-treatment[data-group=current]').filter({hasText:'Ibuprofeno'}).getByRole('button',{name:'Editar medicamento',exact:true}).click();await page.getByLabel('Estado del tratamiento').selectOption('completed');await page.getByRole('button',{name:'Guardar medicamento'}).click();await page.locator('.ms-treatment[data-group=past]').waitFor();assert.equal(await cards().count(),0);await page.locator('.ms-treatment[data-group=past]').getByRole('button',{name:'Ver tratamiento'}).click();await page.getByText('Alertas históricas',{exact:true}).waitFor();await page.getByRole('button',{name:'Cerrar',exact:true}).click();
 for(const [locale,label] of [['en-GB','Safety alerts'],['fr-FR','Alertes de sécurité'],['es-MX','Alertas de seguridad']]){await page.evaluate(async l=>{const m=await import('/src/i18n.js');m.setLocale(l);},locale);await page.getByRole('heading',{name:label,exact:true}).waitFor();await fit();}
 assert.deepEqual(errors,[]);console.log('PASS persistent safety '+width+': pending, verified dual findings, disclosure, reload, dashboard summary, copy, mocked share, contextual assistant, active and historical transitions, locales and layout.');await context.close();
}}finally{await browser.close();}
