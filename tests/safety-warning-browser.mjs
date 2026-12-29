import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const url=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});
await mkdir('safety-warning-screenshots',{recursive:true});
const popup=p=>p.getByRole('alertdialog',{name:'Alerta de seguridad'});
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
async function demo(p){await btn(p,'Escanear medicamento').click();await btn(p,'Usar muestra de demostración').click();await btn(p,'Analizar medicamento').click();assert(await btn(p,'Revisar seguridad').isDisabled());await p.locator('#ms-confirm').check();await btn(p,'Revisar seguridad').click();}
try{
 for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url+'#/medications');await p.getByRole('heading',{name:'Actualmente tomo'}).waitFor();
 await btn(p,'Agregar manualmente').click();
 await p.locator('.ms-ingredient input').nth(0).fill('Ibuprofeno');await p.locator('.ms-ingredient input').nth(1).fill('400');await p.locator('.ms-ingredient select').selectOption('mg');
 await p.getByLabel('Nombre comercial',{exact:true}).fill('Ibuprofeno');await p.getByLabel('Forma farmacéutica',{exact:true}).fill('Tabletas');
 await p.locator('#ms-confirm').check();await p.locator('#ms-check').click();await popup(p).waitFor();
 assert.equal(await popup(p).locator('[data-finding=MS-DDI-001]').count(),1);
 await btn(p,'Cerrar alerta').click();await btn(p,'Cancelar').click();
 await demo(p);await popup(p).waitFor();
 assert.equal(await popup(p).locator('[data-finding=MS-DDI-001]').count(),1);assert.equal(await popup(p).locator('[data-finding=MS-CON-003]').count(),1);
 assert.equal(await p.getByRole('alertdialog').count(),1);
 await popup(p).getByText('Consultar referencias clínicas',{exact:true}).click();assert.equal(await popup(p).getByRole('link').count(),2);
 await popup(p).getByRole('button',{name:'Preparar pregunta para mi médico o farmacéutico'}).click();await popup(p).getByText(/Tengo antecedentes de úlceras/).waitFor();
 await p.screenshot({path:'safety-warning-screenshots/'+width+'-both.png'});
 await btn(p,'Cerrar alerta').click();await popup(p).waitFor({state:'detached'});
 await p.locator('.ms-result [data-finding=MS-DDI-001]').waitFor();await btn(p,'Guardar medicamento').click();
 await p.locator('.ms-treatment[data-group=clarify]').getByText('Ibuprofeno Mi Salud',{exact:true}).waitFor();
 await p.locator('.ms-saved-alerts [data-finding=MS-CON-003]').waitFor();
 await p.reload();await p.locator('.ms-saved-alerts [data-finding=MS-DDI-001]').waitFor();assert.equal(await popup(p).count(),0);
 await p.locator('.ms-saved-alerts').getByRole('button',{name:'Revisar seguridad',exact:true}).click();await popup(p).waitFor();assert.equal(await popup(p).locator('.ms-warning-content').count(),2);
 await btn(p,'Cerrar alerta').click();await p.locator('.ms-treatment[data-group=clarify]').getByRole('button',{name:'Ver tratamiento'}).click();
 const detail=p.getByRole('dialog',{name:'Ver tratamiento'});await detail.getByRole('button',{name:'Revisar seguridad'}).click();await popup(p).waitFor();await btn(p,'Cerrar alerta').click();await detail.getByRole('button',{name:'Cerrar',exact:true}).click();
 await p.goto(url+'#/commercial');await p.locator('[data-action=pharmacy-refills]').click();await p.locator('.pharmacy-refill').getByRole('button',{name:'Revisar medicamentos',exact:true}).first().click();await popup(p).waitFor();assert.equal(await popup(p).locator('[data-finding=MS-DDI-001]').count(),1);await btn(p,'Cerrar alerta').click();
 await p.goto(url+'#/home');await p.getByText('Alerta de medicamentos',{exact:true}).waitFor();await p.getByRole('button',{name:/Alerta de medicamentos/}).click();await popup(p).waitFor();await popup(p).getByRole('button',{name:'Hablar con Mi Salud'}).click();
 const start=btn(p,'Iniciar conversación');if(await start.isVisible())await start.click();
 await p.getByLabel('Tu mensaje').fill('¿Por qué me salió esta alerta?');await btn(p,'Enviar').click();await p.getByText(/úlcera péptica/i).first().waitFor();await p.getByText(/ibuprofeno y warfarina/i).first().waitFor();
 assert.deepEqual(errors,[]);console.log('PASS '+url+' '+width+'px canonical Mariana: both findings, pending save, reload, explicit review, detail, dashboard and contextual voice');await p.close();
 }
 // Exercise desktop browsers in which the native warning dialog cannot be opened.
 const fallback=await browser.newPage({viewport:{width:1440,height:900}});
 await fallback.goto(url+'#/medications');await fallback.getByRole('heading',{name:'Actualmente tomo'}).waitFor();
 await fallback.evaluate(()=>{const native=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){if(this.classList.contains('ms-warning-popup'))throw new Error('Simulated native dialog failure');return native.call(this)}});
 await demo(fallback);await popup(fallback).waitFor();assert.equal(await popup(fallback).getAttribute('data-presentation'),'fallback');assert.equal(await popup(fallback).locator('.ms-warning-content').count(),2);
 await btn(fallback,'Cerrar alerta').click();await popup(fallback).waitFor({state:'detached'});await btn(fallback,'Ver alerta de seguridad').click();await popup(fallback).waitFor();await fallback.keyboard.press('Escape');await popup(fallback).waitFor({state:'detached'});await fallback.close();console.log('PASS desktop native-dialog failure: fallback, close, reopen, Escape');
 // Actual scanner inputs: packaging form synonyms and incomplete input visibility.
 const formsPage=await browser.newPage({viewport:{width:1440,height:900}});
 await formsPage.goto(url+'#/medications');await formsPage.getByRole('heading',{name:'Actualmente tomo'}).waitFor();
 async function manualForm(form){await btn(formsPage,'Agregar manualmente').click();await formsPage.locator('.ms-ingredient input').nth(0).fill('Ibuprofeno');await formsPage.locator('.ms-ingredient input').nth(1).fill('400');await formsPage.locator('.ms-ingredient select').selectOption('mg');await formsPage.getByLabel('Nombre comercial',{exact:true}).fill('Ibuprofeno');await formsPage.getByLabel('Forma farmacéutica',{exact:true}).fill(form);await formsPage.locator('#ms-confirm').check();await formsPage.locator('#ms-check').click();}
 for(const form of ['Capletas','Comprimidos','Caplets','Comprimés']){await manualForm(form);await popup(formsPage).waitFor();assert.equal(await popup(formsPage).locator('[data-finding=MS-DDI-001]').count(),1);assert.equal(await popup(formsPage).locator('[data-finding=MS-CON-003]').count(),1);await btn(formsPage,'Cerrar alerta').click();await btn(formsPage,'Cancelar').click();}
 await manualForm('Presentación sin confirmar');await formsPage.locator('.ms-result').getByText('Confirma la vía de administración; esta biblioteca solo cubre uso oral.').waitFor();assert.equal(await popup(formsPage).count(),0);await formsPage.close();console.log('PASS desktop oral tablet synonyms and visible missing route explanation');
 // Alternate scenario: both quick choices, strict keyed language changes while modal is open, and persistence.
 for(const width of [390,1280]){
 const p=await browser.newPage({viewport:{width,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'#/medications');await p.getByRole('heading',{name:'Actualmente tomo'}).waitFor();
 await btn(p,'Escanear medicamento').click();await btn(p,'Ibuprofeno — 400 mg').click();await p.locator('#ms-confirm').waitFor();assert(await p.locator('#ms-check').isDisabled());await p.locator('#ms-confirm').check();await p.locator('#ms-check').click();await popup(p).waitFor();assert.equal(await popup(p).locator('[data-finding=MS-CON-003]').count(),1);await btn(p,'Cerrar alerta').click();await btn(p,'Cancelar').click();
 await btn(p,'Escanear medicamento').click();await btn(p,'Diazepam — 5 mg').click();await p.locator('#ms-confirm').waitFor();assert(await p.locator('#ms-check').isDisabled());await p.locator('#ms-confirm').check();await p.locator('#ms-check').click();await popup(p).waitFor();assert.equal(await popup(p).locator('[data-finding=MS-CTX-001]').count(),1);assert.equal(await popup(p).getAttribute('data-tone'),'warning');assert.equal(await popup(p).locator('[data-finding=MS-CON-004]').count(),0);assert.match(await popup(p).innerText(),/720\/2400/);assert.match(await popup(p).innerText(),/55%/);
 for(const [lang,title,label] of [['en-GB','This medicine needs review','Contextual safety concern'],['fr-FR','Ce médicament mérite une vérification','Préoccupation contextuelle de sécurité'],['es-MX','Conviene revisar este medicamento','Revisión contextual']]){
 await p.evaluate(lang=>{const select=document.querySelector('.mi-language select');select.value=lang;select.dispatchEvent(new Event('change',{bubbles:true}));},lang);
 const d=p.locator('.ms-warning-popup[open]');await d.getByRole('heading',{name:title,exact:true}).waitFor();assert.match(await d.innerText(),new RegExp(label));assert.equal(await d.locator('[data-finding=MS-CTX-001]').count(),1);assert.match(await d.innerText(),/SpO₂/);assert.match(await d.innerText(),lang==='en-GB'?/more red blood cells to compensate/:lang==='fr-FR'?/davantage de globules rouges/:/más glóbulos rojos para compensarlo/);if(lang!=='es-MX')assert.doesNotMatch(await d.innerText(),/A veces me despierto sintiendo/);
 }
 await btn(p,'Cerrar alerta').click();await btn(p,'Guardar medicamento').click();await p.locator('.ms-treatment[data-group=clarify]').getByText('Diazepam Mi Salud',{exact:true}).waitFor();await p.reload();await p.locator('.ms-saved-alerts [data-finding=MS-CTX-001]').waitFor();await p.goto(url+'#/commercial');await p.locator('[data-action=pharmacy-refills]').click();await p.getByText('Receta pendiente de aclaración; no se puede solicitar una reposición.',{exact:true}).waitFor();await p.goto(url+'#/medications');await btn(p,'Volver al escenario original').click();await p.getByRole('heading',{name:'Actualmente tomo'}).waitFor();await p.waitForFunction(()=>!document.querySelector('.ms-saved-alerts [data-finding=MS-CTX-001]'));assert.deepEqual(errors,[]);await p.close();console.log('PASS '+url+' '+width+'px alternate scenario, trilingual live modal, pending, reload, pharmacy and original restoration');
 }
 // Real canonical engine, distinct fictional test-only profiles; no fabricated finding objects.
 const p=await browser.newPage({viewport:{width:390,height:844}});
 await p.goto(url);const scenarios=await p.evaluate(async()=>{
 const {safetyEngine}=await import('/features/medication-safety/core.mjs');
 const {prominent,openSafetyWarning}=await import('/features/medication-scanner/safety-presentation.mjs');
 const mk=(id,name,strength)=>({id,confirmed:true,form:'Tabletas',ingredients:[{name,strength,unit:'mg'}]});
 const ibu=mk('i','ibuprofeno',400),war=mk('w','warfarina',5),gab=mk('g','gabapentina',300);
 const h={conditionsReviewed:true,allergiesReviewed:true,conditions:[],allergies:[]};
 const cases=[['interaction',[ibu,war],h,true,'warning'],['contraindication',[ibu],{...h,allergies:[{ingredient:'ibuprofen',confirmed:true,source:'clinician'}]},true,'danger'],['precaution',[gab],{...h,conditions:[{code:'copd',confirmed:true,source:'clinician'}]},false,null],['no match',[war],h,false,null]];
 return cases.map(([name,medications,history,expected,tone])=>{const report=safetyEngine.evaluate({medications,history});const eligible=report.findings.some(prominent);let actual=null;if(eligible){const d=openSafetyWarning(document.body,report.findings);actual=d?.dataset.tone;d?.close();d?.remove()}return {name,eligible,expected,tone,actual,status:report.status}});
 });for(const s of scenarios){assert.equal(s.eligible,s.expected,s.name);assert.equal(s.actual,s.tone,s.name)}console.log('PASS canonical distinct cases '+JSON.stringify(scenarios));await p.close();
}finally{await browser.close();}
