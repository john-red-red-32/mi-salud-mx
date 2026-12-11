import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});await mkdir('lab-review-screenshots',{recursive:true});
try{for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const route=async r=>{await page.goto(base+'#/'+r);await page.locator('main').waitFor();};
 const dialog=()=>page.locator('dialog[open]').last();const close=async()=>dialog().getByRole('button',{name:'Cerrar',exact:true}).click();
 const shot=async name=>page.screenshot({path:'lab-review-screenshots/'+width+'-'+name+'.png',fullPage:true});
 await route('labs');const panel=page.locator('.lab-personal-overview');await panel.waitFor();
 assert.match(await panel.innerText(),/Cómo vas, Mariana/);assert.match(await panel.locator('.lp-paragraph').first().innerText(),/13.2 a 11.2/);
 assert.equal(await page.locator('.lab-row').count(),13);assert.equal(await panel.locator('.lp-metric').count(),4);assert.equal(await panel.locator('.lp-grid').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),2);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await shot('overview');await page.screenshot({path:'lab-review-screenshots/'+width+'-viewport.png'});
 await panel.locator('.lp-metric').filter({hasText:'Hemoglobina'}).click();assert.match(await dialog().innerText(),/11.2/);assert.match(await dialog().innerText(),/12–16/);await shot('detail');await close();
 await panel.getByRole('button',{name:'Agendar cita'}).click();assert.match(await dialog().innerText(),/no confirma disponibilidad/);assert.equal(await dialog().getByLabel('Fecha',{exact:true}).inputValue(),'');assert.equal(await dialog().getByLabel('Hora local').inputValue(),'');await shot('appointment');await close();
 await panel.getByRole('button',{name:'Contactar',exact:true}).click();assert.match(await dialog().innerText(),/No se realizará ninguna llamada/);assert.equal(await dialog().locator('a[href^="tel:"]').count(),0);await close();
 await panel.getByRole('button',{name:'Preparar mi resumen'}).click();await dialog().locator('.consult-stage[data-state=success]').waitFor();assert.match(await dialog().innerText(),/cansancio/i);await dialog().getByRole('button',{name:'Descargar resumen'}).waitFor();await shot('consultation');await close();
 await panel.getByRole('button',{name:'Consultar opciones de laboratorio'}).click();await dialog().getByRole('button',{name:'Preparar solicitud (simulación)'}).first().waitFor();await close();
 await panel.getByRole('button',{name:'Hablar con Mi Salud'}).click();await page.locator('.msv-chat').waitFor();await page.getByText('Revisando tus análisis prioritarios.',{exact:true}).waitFor();const textOnly=page.getByRole('button',{name:'Continuar por escrito'});if(await textOnly.isVisible())await textOnly.click();
 await page.getByRole('textbox',{name:'Tu mensaje'}).fill('¿Cómo han cambiado estos resultados?');await page.getByRole('button',{name:'Enviar',exact:true}).click();await page.getByRole('log').getByText(/11.2/).first().waitFor();await shot('voice-context');
 await route('labs');await page.getByRole('button',{name:'Fuera de intervalo',exact:true}).click();assert.equal(await page.locator('.lab-row').count(),5);
 // The shared persisted store is the single source; remove the contact and verify re-render.
 await page.evaluate(()=>{const k='mi-salud-demo-v1',d=JSON.parse(localStorage.getItem(k));d.patient.careTeam={};d.patient.profile.healthcare=d.patient.profile.healthcare.filter(c=>c.kind!=='primary');localStorage.setItem(k,JSON.stringify(d));});await page.reload();await page.getByRole('button',{name:'Añadir mi médico'}).waitFor();await shot('missing-contact');
 await page.evaluate(()=>{const k='mi-salud-demo-v1',d=JSON.parse(localStorage.getItem(k));d.patient.profile.preferredName='Mari';d.labs.find(x=>x.id==='records-hb-3:0').value=13.1;localStorage.setItem(k,JSON.stringify(d));});await page.reload();await page.getByRole('heading',{name:'¿Cómo vas, Mari?'}).waitFor();assert.match(await page.locator('.lp-paragraph').first().innerText(),/buena noticia/);
 assert.deepEqual(errors,[]);console.log('PASS personalised labs '+width+'px: summary, priorities, existing detail/filter, appointment, contact, consultation, booking, assistant handoff and updated records.');await page.close();
}}finally{await browser.close();}
