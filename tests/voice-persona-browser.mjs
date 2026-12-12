import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.VOICE_TEST_URL||'http://127.0.0.1:4173';
const prompt='Últimamente me siento muy cansada, aunque duermo bastante. ¿Puedes revisar mis análisis de sangre y mis registros de sueño para ver si hay algo relevante?';
const audio=Buffer.alloc(16044);audio.write('RIFF');audio.writeUInt32LE(audio.length-8,4);audio.write('WAVEfmt ',8);audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22);audio.writeUInt32LE(8000,24);audio.writeUInt32LE(16000,28);audio.writeUInt16LE(2,32);audio.writeUInt16LE(16,34);audio.write('data',36);audio.writeUInt32LE(16000,40);for(let i=0;i<8000;i++)audio.writeInt16LE(Math.round(4000*Math.sin(2*Math.PI*440*i/8000)),44+i*2);
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
try{
 for(const mobile of [false,true]){
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile});
  const page=await ctx.newPage();const errors=[];let reqs=0,actualSpeech='';
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/voice/capabilities*',r=>r.fulfill({json:{transcribe:true,speak:true,plan:false}}));
  await page.route('**/api/voice/speak',r=>{
   reqs++;const body=r.request().postDataJSON();actualSpeech=body.text;
   return r.fulfill({status:200,contentType:'audio/wav',body:audio});
  });
  await page.addInitScript(()=>{
   window.__localSpeak=0;
   const old=window.speechSynthesis?.speak?.bind(window.speechSynthesis);
   if(old)window.speechSynthesis.speak=(...a)=>{window.__localSpeak++;return old(...a);};
  });
  await page.goto(base+'/#/voice');await page.getByRole('button',{name:'Continuar por escrito'}).click();
  const input=page.getByRole('textbox',{name:'Tu mensaje'});await input.fill(prompt);await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.locator('.msv-chat-log .msv-message.user').first().waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.msv-chat-log .msv-message.agent').length>=3);
  const text=await page.locator('.msv-chat-log .msv-message.user').first().evaluate(n=>n.nextElementSibling?.innerText||'');
  assert.match(text,/Mariana, entiendo que sea frustrante/);
  assert.match(text,/ferritina.*reservas de hierro/i);
  assert.match(text,/ronquidos/);
  assert.match(text,/el reloj no diagnostica/i);
  assert.doesNotMatch(text,/En tus análisis destacan/);
  const replay=page.getByRole('button',{name:'Reproducir respuesta'});
  await replay.last().click();
  const modal=page.getByRole('dialog');await modal.getByRole('button',{name:'Aceptar',exact:true}).waitFor({timeout:6000});await modal.getByRole('button',{name:'Aceptar',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.msv-chat-status')?.textContent?.includes('Reproduciendo respuesta'),{timeout:10000});
  assert.equal(reqs,1,'one real TTS protocol call, no repeats or hidden cost');
  assert.match(actualSpeech,/Mariana, entiendo/);
  assert.match(actualSpeech,/por debajo del 90%/);
  assert.equal(await page.evaluate(()=>window.__localSpeak),0,'browser must not auto-swap in a generic device voice');
  assert.deepEqual(errors,[]);
  console.log('VOICE_PERSONA_ELEVENLABS_MOCK_PASS '+JSON.stringify({mobile,characters:actualSpeech.length,requests:reqs,deviceSpeakCalls:0,answer:text.slice(0,350)}));
  await ctx.close();
 }
}finally{await browser.close();}
