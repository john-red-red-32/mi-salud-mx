import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('voice-previews',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const wav=()=>{const samples=16000,b=Buffer.alloc(44+samples*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples*2,40);return b;};
const results=[];
try{
for(const [width,locale] of [[390,'es-MX'],[1280,'es-MX'],[390,'en'],[390,'fr']]){
 const context=await browser.newContext({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390,permissions:['microphone'],reducedMotion:width===390?'reduce':'no-preference'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));let captures=[],plays=0,plans=0;
 await page.route('**/api/voice/capabilities',r=>r.fulfill({json:{transcribe:true,speak:true,plan:true}}));
 await page.route('**/api/voice/transcribe',r=>{const body=r.request().postDataBuffer();captures.push({bytes:body.length,type:r.request().headers()['content-type']});return r.fulfill({json:{text:'Me siento cansada'}});});
 await page.route('**/api/voice/plan',r=>{plans++;return r.fulfill({json:{tools:['getLaboratoryTrend','getWearableSummary','prepareConsultationSummary']}});});
 await page.route('**/api/voice/speak',r=>{plays++;return r.fulfill({contentType:'audio/wav',body:wav()});});
 await page.route('**/assets/voice/medication.json',r=>r.fulfill({status:404}));
 await page.goto('http://127.0.0.1:4173/#/home');await page.locator('main').waitFor();await page.evaluate(async locale=>{const {configureVoiceExperience}=await import('/src/features/voice/config.js');const {makeDemoServices}=await import('/src/features/voice/engine.js');configureVoiceExperience({locale:()=>locale,services:d=>makeDemoServices(d,'fatigue')});location.hash='/voice';},locale);
 const root=page.locator('.msv-chat');await root.waitFor();assert.equal(await root.locator('select,input[type=checkbox]').count(),0);assert.equal(await root.locator('.msv-orb').count(),0);assert.ok(await root.locator('textarea').isVisible());
 const input=root.locator('textarea');const prompt=locale==='fr'?'Je suis fatiguée. Prépare un résumé pour mon rendez-vous avec mes analyses et mon sommeil.':locale==='en'?'I am exhausted. Prepare a summary for my doctor using sleep and blood tests.':'Últimamente me siento muy cansada. ¿Puedes revisar mis análisis y mis registros de sueño y prepararme un resumen para mi próxima consulta?';
 await input.fill(prompt);await root.locator('button[type=submit]').click();await root.locator('.msv-summary').waitFor();assert.equal(plans,0);assert.equal(plays,0);assert.equal(await root.locator('.msv-lab').count(),1);assert.equal(await root.locator('.msv-sleep').count(),1);assert.equal(await root.locator('.msv-activity li').count(),6);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await root.locator('.msv-summary button').click();await page.locator('.msv-dialog').waitFor();assert.equal(await page.locator('.msv-doc-section').count(),6);await page.screenshot({path:'voice-previews/'+width+'-'+locale+'-summary.png',fullPage:true});await page.locator('.msv-dialog button').last().click();await page.screenshot({path:'voice-previews/'+width+'-'+locale+'-chat.png',fullPage:true});
 if(locale==='es-MX'){
  // First use is explicit consent; a fresh press after acknowledgement.
  await root.locator('.msv-mic').click();await page.getByRole('button',{name:'Aceptar',exact:true}).click();
  await page.evaluate(()=>{window.__tracks=[];const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{const stream=await g(c);window.__tracks.push(...stream.getTracks());return stream;};});
  const mic=root.locator('.msv-mic'),box=await mic.boundingBox();assert.ok(box); 
  if(width===390){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await mic.locator('xpath=self::*').waitFor();await page.waitForFunction(()=>document.querySelector('.msv-mic').classList.contains('recording'));await page.waitForTimeout(800);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForFunction(()=>document.querySelector('.msv-mic').classList.contains('recording'));await page.waitForTimeout(800);await page.mouse.up();}
  await page.waitForFunction(()=>document.querySelector('.msv-chat-input').value==='Me siento cansada');assert.equal(captures.length,1);assert.ok(captures[0].bytes>100);assert.match(captures[0].type,/audio\//);assert.equal(await page.evaluate(()=>window.__tracks.every(t=>t.readyState==='ended')),true);
  await input.fill('Me siento cansada. Prepara un resumen para mi consulta.');await root.locator('button[type=submit]').click();await page.waitForFunction(()=>document.querySelectorAll('.msv-message.user').length===2);await page.waitForFunction(()=>document.querySelectorAll('.msv-activity').length===2);await page.waitForTimeout(100);assert.equal(plans,1);assert.equal(plays,1);assert.equal(await root.locator('.msv-summary').count(),1);
  await root.getByRole('button',{name:'Silenciar audio',exact:true}).click();assert.equal(await root.getByRole('button',{name:'Activar audio',exact:true}).getAttribute('aria-pressed'),'true');await root.locator('[data-play]').last().click();await page.waitForTimeout(150);assert.ok(plays>=1);
  // Denied microphone after actual capture. Do not falsely label as recording.
  await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');};});await root.locator('.msv-tap').click();await root.getByText(/Permiso del micrófono denegado/).waitFor();assert.equal(await mic.evaluate(n=>n.classList.contains('recording')),false);
  await root.getByLabel('Más opciones',{exact:true}).click();await root.getByRole('button',{name:'Escuchar una demostración',exact:true}).click();await page.getByText('La grabación aún no está disponible.').waitFor();await page.getByRole('button',{name:'Cerrar',exact:true}).click();
 }
 const before=await root.locator('.msv-message.user').count();await page.evaluate(()=>location.hash='/home');await page.locator('.msv-chat').waitFor({state:'detached'});await page.evaluate(()=>location.hash='/voice');await root.waitFor();assert.equal(await root.locator('.msv-message.user').count(),before);await page.reload();await root.waitFor();assert.equal(await root.locator('.msv-message.user').count(),before);assert.deepEqual(errors,[]);
 results.push({width,locale,realMediaRecorder:captureCount(captures),captures,planEndpointStubCalls:plans,speechEndpointStubCalls:plays,persistence:true});console.log('MESSAGING_PASS '+JSON.stringify(results.at(-1)));await context.close();
}
await writeFile('voice-previews/messaging-test-results.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
function captureCount(x){return x.length;}
