
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('voice-previews',{recursive:true});
const browser=await chromium.launch({headless:true});const measurements=[];
try{
 for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4173/#/home');await page.locator('main').waitFor();
 await page.evaluate(async()=>{const {configureVoiceExperience}=await import('/src/features/voice/config.js');const {makeDemoServices}=await import('/src/features/voice/engine.js');configureVoiceExperience({services:d=>makeDemoServices(d,'fatigue')});document.addEventListener('mi-salud-summary-visible',e=>{window.__summaryMs=e.detail.durationMs;});location.hash='/voice';});
 const root=page.locator('.msv');await root.waitFor();await root.getByLabel('Más opciones',{exact:true}).click();await root.getByRole('button',{name:'Conversar por escrito',exact:true}).click();
 const q=width===390?'Últimamente me siento muy cansada. ¿Puedes revisar mis análisis y mis registros de sueño y prepararme un resumen para mi próxima consulta?':'Estoy agotada, reúne mi hemoglobina y descanso en un informe para mi consulta.';
 await root.locator('input').fill(q);const started=Date.now();await root.locator('form button').click();await root.getByRole('button',{name:'Ver resumen',exact:true}).waitFor();const visibleMs=Date.now()-started;
 const result=await page.evaluate(async()=>{const e=await import('/src/features/voice/execution.js');return {trace:e.executionTraces().at(-1),document:JSON.parse(localStorage.getItem(e.summaryKey)),uiMs:window.__summaryMs};});
 assert.equal(result.trace.outcome,'completed');assert.equal(result.trace.saved,true);assert.equal(result.trace.steps.length,6);assert.equal(result.document.labs.at(-1).value,11.2);assert.equal(result.document.sleep.average,462);assert.equal(result.document.medications.length,1);assert.ok(result.uiMs>=250);
 const detail=root.getByText('Cómo preparé tu respuesta',{exact:true});await detail.click();assert.equal(await root.locator('.msv-activity li').count(),6);assert.match(await root.locator('.msv-activity').innerText(),/Guardé el resumen/);await root.locator('.msv-transcript').evaluate(e=>e.scrollTop=e.scrollHeight);await page.screenshot({path:'voice-previews/'+width+'-competition-execution.png',fullPage:true});
 await root.getByRole('button',{name:'Ver resumen',exact:true}).click();const dialog=page.getByRole('dialog');assert.match(await dialog.innerText(),/Warfarina/i);assert.match(await dialog.innerText(),/Próximas citas/);const downloadPromise=page.waitForEvent('download');await dialog.getByRole('button',{name:'Exportar texto',exact:true}).click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),'mi-salud-consulta.txt');await download.saveAs('voice-previews/'+width+'-consultation.txt');await page.screenshot({path:'voice-previews/'+width+'-competition-summary.png',fullPage:true});await dialog.getByRole('button',{name:'Cerrar',exact:true}).click();
 await page.reload();await root.waitFor();await root.getByLabel('Más opciones',{exact:true}).click();await root.getByRole('button',{name:'Último resumen guardado',exact:true}).click();await root.getByRole('button',{name:'Ver resumen',exact:true}).waitFor();assert.deepEqual(errors,[]);
 const m={width,mode:'local-fixture-browser',visibleMs,uiMs:result.uiMs,executionMs:result.trace.durationMs,tools:result.trace.steps.map(s=>({tool:s.tool,status:s.status,durationMs:s.durationMs,records:s.records})),saved:true,downloaded:true,reopenedAfterReload:true};measurements.push(m);console.log('BROWSER_COMPETITION '+JSON.stringify(m));await page.close();
 }
 await writeFile('voice-previews/competition-browser-metrics.json',JSON.stringify(measurements,null,2));
}finally{await browser.close();}
