import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});await mkdir('lab-education-screenshots',{recursive:true});
const env=base.includes('pages.dev')?'hosted':'local';
try{for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const dialog=()=>page.locator('dialog[open]').last(),card=()=>dialog().locator('.lab-edu-card');
 const shot=async name=>page.screenshot({path:'lab-education-screenshots/'+env+'-'+width+'-'+name+'.png',fullPage:true});
 const open=async name=>{await page.locator('.lab-row').filter({hasText:name}).first().click();await card().waitFor();};
 const close=async()=>dialog().locator('button').last().click();
 await page.goto(base+'#/labs');await page.locator('.lab-row').first().waitFor();assert.equal(await page.locator('.lab-row').count(),13);
 const info=await page.request.get(base+'build-info.json');assert.ok(info.ok());console.log(env+' build '+(await info.json()).commit);
 await open('Ferritina');assert.equal(await card().getAttribute('data-status'),'low');assert.match(await card().innerText(),/reservas reducidas/);assert.match(await dialog().locator('.lab-edu-intro').innerText(),/almacena hierro/);
 assert.ok(await dialog().locator('.lab-chart svg').count());assert.ok(await dialog().locator('.lab-history-row').count()>=2);await dialog().locator('.lab-edu-source summary').click();assert.match(await dialog().locator('.lab-edu-source a').getAttribute('href'),/ferritin-blood-test/);await shot('low-source');
 await dialog().getByRole('button',{name:'Ver informe original'}).click();await dialog().locator('img').waitFor();await close();await dialog().getByRole('button',{name:'Ver seguimiento y disponibilidad'}).click();await dialog().getByRole('button',{name:'Preparar solicitud (simulación)'}).first().waitFor();await close();await close();
 await open('Neutrófilos absolutos');assert.equal(await card().getAttribute('data-status'),'within');assert.match(await card().innerText(),/no descarta/);await shot('within');await close();
 await page.evaluate(async()=>{const k='mi-salud-demo-v1',d=JSON.parse(localStorage.getItem(k));const {blank,blankReading,prepare,commit}=await import('/src/features/records/service.js'+new URL(document.querySelector('script[type=module][src]').src).search);const date='2026-12-09';const mk=(name,value,unit,low,high)=>({...blankReading(),name,value,unit,low,high,collected:date,reported:date,lab:'Ficticio'});const f={...blank(),title:'Informe sintético educativo',date,type:'Laboratorio',readings:[mk('Neutrófilos %','85','%','30','75'),mk('Linfocitos absolutos','1.2','10^3/µL','',''),mk('Prueba sin ficha','8','mg/dL','1','4')]};commit(d,prepare([]),f,['Laboratorio'],'edu-test');localStorage.setItem(k,JSON.stringify(d));});await page.reload();await page.locator('.lab-row').first().waitFor();
 await open('Neutrófilos %');assert.equal(await card().getAttribute('data-status'),'high');assert.match(await card().innerText(),/recuento absoluto/);await shot('high');await close();
 await open('Linfocitos absolutos');assert.equal(await card().getAttribute('data-status'),'unknown');assert.match(await card().innerText(),/intervalo válido/);await shot('unknown');await close();
 await open('Prueba sin ficha');assert.equal(await card().getAttribute('data-status'),'unknown');assert.match(await card().innerText(),/No hay contenido educativo/);await shot('unsupported');await close();
 await open('Ferritina');for(const [locale,pattern] of [['en-GB',/What might a low result mean/],['fr-FR',/Que peut signifier un résultat bas/],['es-MX',/Qué significa un resultado bajo/]]){await page.evaluate(async l=>{const select=document.querySelector('.mi-language select');select.value=l;select.dispatchEvent(new Event('change',{bubbles:true}));},locale);await page.waitForFunction(x=>document.documentElement.lang===x,locale);await card().getByRole('heading',{name:pattern}).waitFor();await shot(locale);}
 assert.ok(await dialog().evaluate(d=>d.getBoundingClientRect().width<=innerWidth+1&&d.scrollWidth<=d.clientWidth+2));
 await dialog().locator('.lab-edu-talk').click();await page.locator('.msv-chat').waitFor();const gate=page.getByRole('button',{name:'Continuar por escrito'});if(await gate.isVisible())await gate.click();await page.getByText('Revisando el análisis seleccionado.',{exact:true}).waitFor();await page.getByRole('textbox',{name:'Tu mensaje'}).fill('¿Qué significa este resultado?');await page.getByRole('button',{name:'Enviar',exact:true}).click();await page.getByRole('log').getByText(/reservas reducidas/).first().waitFor();await shot('assistant');
 assert.deepEqual(errors,[]);console.log('PASS '+env+' educational lab popups '+width+'px: low, high, within, unknown, unsupported, three locales, sources, history, report, booking and selected-result assistant');await page.close();
}}finally{await browser.close();}
