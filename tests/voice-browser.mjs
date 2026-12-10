import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {script} from '../dist/src/features/voice/dialogue.js';
await mkdir('voice-previews',{recursive:true});
const browser=await chromium.launch({headless:true});
const url='http://127.0.0.1:4173/';
const wave=()=>{const samples=80000,b=Buffer.alloc(44+samples*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples*2,40);return b;};
const manifest={version:1,provider:'elevenlabs',audio:'/assets/voice/test.wav',duration:10,voices:{user:'TEST-A',agent:'TEST-B'},cues:script.map((_,i)=>({turn:i,start:i,end:i+.9})),reveals:[{key:'medications',at:1.2},{key:'interaction',at:1.7},{key:'question',at:7.2}]};
try{
 for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/voice/token',r=>r.fulfill({status:503,body:'Unavailable'}));await page.route('**/assets/voice/medication.json',r=>r.fulfill({status:404,body:'not found'}));await page.route('**/assets/voice/test.wav',r=>r.fulfill({contentType:'audio/wav',body:wave()}));
 const open=async()=>{await page.goto(url+'#/home');await page.locator('main').waitFor();await page.evaluate(()=>location.hash='/voice');await page.getByRole('region',{name:'Asistente de Mi Salud'}).waitFor();};
 await open();const root=page.getByRole('region',{name:'Asistente de Mi Salud'}),btn=name=>root.getByRole('button',{name,exact:true});
 assert.deepEqual(await root.locator('button:visible').allTextContents(),['Empezar conversación','Escuchar una demostración']);assert.equal(await root.locator('select').count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.screenshot({path:'voice-previews/'+width+'-idle.png',fullPage:true});
 await btn('Empezar conversación').click();await btn('Continuar por escrito').waitFor();await btn('Continuar por escrito').click();await btn('¿Qué medicamentos tengo registrados?').click();assert.match(await root.getByRole('log').innerText(),/Warfarina/i);await btn('Terminar conversación').click();
 await btn('Escuchar una demostración').click();await root.getByText('La demostración de audio aún no está disponible. Puedes conversar por escrito.',{exact:true}).waitFor();assert.equal(await root.locator('.msv-message').count(),0);
 // Install test-only provider and manifest into runtime, never into deployed assets.
 await page.evaluate(async m=>{const {configureVoiceExperience}=await import('/src/features/voice/config.js');const {makeDemoServices}=await import('/src/features/voice/engine.js');configureVoiceExperience({manifest:async()=>m,demoServices:d=>makeDemoServices(d,'safety'),provider:{async start(_entry,_services,events){events.state('listening');events.message('agent','Hola, Mariana.');events.state('speaking');return {async end(){window.__ended=true;},mute(v){window.__muted=v;},send(t){events.message('user',t);events.message('agent','Te escucho.');}};}}});},manifest);
 await page.evaluate(()=>location.hash='/home');await page.getByText('Hola, Mariana.',{exact:true}).waitFor();await page.evaluate(()=>location.hash='/voice');await root.waitFor();
 await btn('Empezar conversación').click();await root.getByRole('log').getByText('Hola, Mariana.',{exact:true}).waitFor();await btn('Silenciar micrófono').click();assert.equal(await page.evaluate(()=>window.__muted),true);await root.getByRole('textbox',{name:'Tu pregunta'}).fill('Hola');await btn('Enviar').click();await root.getByText('Te escucho.',{exact:true}).waitFor();await btn('Terminar conversación').click();assert.equal(await page.evaluate(()=>window.__ended),true);
 await btn('Escuchar una demostración').click();await btn('Pausar').waitFor();await page.waitForFunction(()=>document.querySelector('.msv audio').currentTime>.1);assert.equal(await root.locator('.msv-message').count(),1);await btn('Pausar').click();const t=await page.locator('audio').evaluate(a=>a.currentTime);await page.waitForTimeout(200);assert.equal(await page.locator('audio').evaluate(a=>a.currentTime),t);
 await btn('Reproducir').click();await page.waitForFunction(t=>document.querySelector('.msv audio').currentTime>t+.08,t);await btn('Pausar').click();
 await page.locator('audio').evaluate(a=>a.currentTime=1.8);await root.getByRole('heading',{name:'Medicamentos registrados'}).waitFor();await root.getByText(/riesgo de sangrado/i).first().waitFor();assert.equal(await root.locator('.msv-message').count(),2);assert.equal(await root.getByRole('heading',{name:'Pregunta para tu farmacéutico'}).count(),0);
 await page.locator('audio').evaluate(a=>a.currentTime=7.5);await root.getByRole('heading',{name:'Pregunta para tu farmacéutico'}).waitFor();assert.equal(await root.locator('.msv-message').count(),8);await root.getByRole('link',{name:'Consultar referencia original'}).first().waitFor();await page.screenshot({path:'voice-previews/'+width+'-test-timeline.png',fullPage:true});
 await btn('Reiniciar').click();await page.waitForFunction(()=>document.querySelector('.msv audio').currentTime<.8);assert.equal(await root.getByRole('heading',{name:'Pregunta para tu farmacéutico'}).count(),0);await btn('Volver al inicio').click();assert.equal(await root.locator('.msv-message').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS '+width+': two buttons, unavailable provider and audio, written fallback, injected SDK session and transcript, actual synthetic test WAV playback, pause/resume, seek, timed cards, restart and reset. No generated voice audio tested.');await page.close();
 }
}finally{await browser.close();}
