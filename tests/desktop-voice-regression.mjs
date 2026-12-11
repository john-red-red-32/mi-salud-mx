import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.VOICE_TEST_URL||'http://127.0.0.1:4173';
const engine=process.env.BROWSER||'chromium';
const browser=await ({chromium,firefox,webkit}[engine]).launch({headless:true,...(engine==='chromium'?{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}: {})});
try {
 for(const mobile of [false,true]){
 const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let captures=0,tts=0;await page.route('**/api/voice/capabilities*',r=>r.fulfill({json:{transcribe:true,speak:true,plan:false}}));
 await page.route('**/api/voice/transcribe',async r=>{assert.ok(r.request().postDataBuffer()?.length>0);captures++;await r.fulfill({json:{text:'¿Qué medicamentos tengo registrados?'}});});
 await page.route('**/api/voice/speak',async r=>{tts++;const w=Buffer.alloc(16044);w.write('RIFF');w.writeUInt32LE(w.length-8,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(8000,24);w.writeUInt32LE(16000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(16000,40);for(let i=0;i<8000;i++)w.writeInt16LE(Math.round(4000*Math.sin(i*2*Math.PI*440/8000)),44+2*i);await r.fulfill({contentType:'audio/wav',body:w});});
 await page.addInitScript(()=>{const orig=navigator.mediaDevices?.getUserMedia?.bind(navigator.mediaDevices);window.__mediaCalls=0;if(orig)navigator.mediaDevices.getUserMedia=(...args)=>{window.__mediaCalls++;return orig(...args);};});
 await page.goto(base+'/#/voice');await page.getByRole('button',{name:'Comenzar',exact:true}).click();
 const input=page.getByRole('textbox',{name:'Tu mensaje'});await input.fill('¿Qué medicamentos tengo registrados?');await page.getByRole('button',{name:'Enviar',exact:true}).click();
 await page.locator('.msv-chat-log .msv-message.user').first().waitFor();assert.equal(await page.evaluate(()=>window.__mediaCalls),0,'entry and typed message must not request microphone');
 await page.locator('.msv-chat-log .msv-message.agent').last().waitFor();await page.waitForTimeout(650);
 if(engine==='chromium'){
 await ctx.grantPermissions(['microphone']);const mic=page.locator('.msv-mic');
 for(let i=0;i<3;i++){
 await mic.scrollIntoViewIfNeeded();const box=await mic.boundingBox();assert.ok(box);
 const hit=await mic.evaluate(n=>{const b=n.getBoundingClientRect();return n.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));});assert.ok(hit,'mic hit target is obstructed');
 if(mobile||i===1){if(mobile)await mic.tap();else await mic.click();await page.locator('.msv-mic.recording').waitFor();await page.waitForTimeout(700);if(mobile)await mic.tap();else await mic.click();}
 else{await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.locator('.msv-mic.recording').waitFor();await page.waitForTimeout(700);await page.mouse.move(5,5);await page.mouse.up();}
 await page.waitForFunction(n=>document.querySelectorAll('.msv-chat-log .msv-message.user').length>=n,i+2);
 await page.waitForTimeout(1200);
 assert.equal(captures,i+1);
 }
 }
 await page.getByLabel('Más opciones').click();await page.getByRole('button',{name:'Diagnóstico de voz'}).click();const panel=page.getByRole('dialog');await panel.getByRole('button',{name:'Copiar informe de diagnóstico'}).click();const report=JSON.parse(await panel.locator('textarea').inputValue());assert.ok(report.environment.viewport);if(engine==='chromium')assert.ok(report.events.some(e=>e.stage==='mic_pointer'));await panel.getByRole('button',{name:'Cerrar',exact:true}).click();
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,mobile,mode:'synthetic mic and mocked speech endpoints; real browser DOM and recorder',captures,tts,mediaCalls:await page.evaluate(()=>window.__mediaCalls)}));await ctx.close();
 }
}finally{await browser.close();}
