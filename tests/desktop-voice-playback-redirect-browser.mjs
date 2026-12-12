import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const local='http://127.0.0.1:4173';
const canonical='https://mi-salud-mx.pages.dev';
const snapshot='https://4b302390.mi-salud-mx.pages.dev';
const speech=Buffer.alloc(16044);
speech.write('RIFF');speech.writeUInt32LE(speech.length-8,4);speech.write('WAVEfmt ',8);
speech.writeUInt32LE(16,16);speech.writeUInt16LE(1,20);speech.writeUInt16LE(1,22);
speech.writeUInt32LE(8000,24);speech.writeUInt32LE(16000,28);
speech.writeUInt16LE(2,32);speech.writeUInt16LE(16,34);
speech.write('data',36);speech.writeUInt32LE(16000,40);
for(let i=0;i<8000;i++)speech.writeInt16LE(Math.round(4500*Math.sin(i*2*Math.PI*440/8000)),44+i*2);
const browser=await chromium.launch({headless:true});
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile});
  const page=await context.newPage();let speaks=0,caps=0,deniedHostCalls=0,rejected=1;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.__deviceSays=[];window.__deviceCancels=0;
   const voices=[{name:'Microsoft Spanish',lang:'es-MX',localService:true,default:true}];
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
     getVoices:()=>voices,
     speak:(utter)=>{window.__deviceSays.push({text:utter.text,lang:utter.lang});queueMicrotask(()=>utter.onstart?.());},
     cancel:()=>{window.__deviceCancels++;},
     addEventListener:()=>{},removeEventListener:()=>{}
   }});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {
     constructor(text){this.text=text;this.lang='';this.rate=1;}
   }});
  });
  // Serve our exact source build under a realistic snapshot hostname:
  // the browser must relocate the voice page before asking for a provider.
  const serve=async route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/api/voice/capabilities'){
    if(url.hostname!=='mi-salud-mx.pages.dev')deniedHostCalls++;
    caps++;
    return route.fulfill({json:{speak:true,transcribe:true,plan:false}});
   }
   if(url.pathname==='/api/voice/speak'){
    if(url.hostname!=='mi-salud-mx.pages.dev')deniedHostCalls++;
    speaks++;
    return route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({error:'quota_or_unavailable'})});
   }
   const response=await fetch(local+url.pathname+url.search);
   return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  };
  await page.route('https://4b302390.mi-salud-mx.pages.dev/**',serve);
  await page.route('https://mi-salud-mx.pages.dev/**',serve);
  await page.goto(snapshot+'/#/voice');
  await page.waitForURL(url=>url.href===canonical+'/#/voice');
  await page.getByRole('button',{name:'Continuar por escrito'}).click();
  assert.equal(deniedHostCalls,0,'immutable link must not attempt unauthorised provider calls');
  const input=page.getByRole('textbox',{name:'Tu mensaje'});
  await input.fill('¿Qué medicamentos tengo registrados?');
  await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.locator('.msv-replay').first().waitFor();
  await page.locator('.msv-replay').first().click();
  // The microphone-free text entry deliberately does not grant external audio consent.
  // Explicitly accept the application's actual TTS privacy prompt before attempting speech.
  const consent=page.getByRole('dialog');
  await consent.getByRole('button',{name:'Aceptar',exact:true}).waitFor({timeout:8000});
  await consent.getByRole('button',{name:'Aceptar',exact:true}).click();
  await page.getByText('ElevenLabs no pudo generar más audio por ahora. Si quieres, puedes usar la voz del dispositivo.').waitFor({timeout:10000});
  const fallback=page.getByRole('button',{name:'Escuchar con la voz del dispositivo'});
  assert.ok(await fallback.isVisible(),'device voice must remain an explicit recovery choice');
  assert.equal(speaks,1,'the capped provider is attempted once');
  assert.equal((await page.evaluate(()=>window.__deviceSays)).length,0,'never surprise the user with a Microsoft system voice');
  await fallback.click();
  await page.getByText('Reproduciendo con la voz del dispositivo · no ElevenLabs').waitFor({timeout:10000});
  const firstVoice=await page.evaluate(()=>window.__deviceSays[0]);
  assert.equal(firstVoice.lang,'es-MX');
  assert.ok(firstVoice.text.length>0);
  const scrollBefore=await page.evaluate(()=>document.scrollingElement.scrollTop);
  await input.fill('¿Cuándo es mi próxima cita?');
  await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.locator('.msv-replay').nth(1).waitFor();
  await page.locator('.msv-replay').nth(1).click();
  await page.getByText('ElevenLabs alcanzó el límite temporal. Puedes escuchar con la voz del dispositivo si tú lo eliges.').waitFor({timeout:10000});
  assert.equal(speaks,1,'remember provider limit for this tab without repeatedly charging');
  assert.equal((await page.evaluate(()=>window.__deviceSays)).length,1,'no automatic system narration on subsequent messages');
  await fallback.click();
  await page.waitForFunction(()=>window.__deviceSays.length>1);
  assert.ok((await page.evaluate(()=>window.__deviceSays)).length>=2);
  assert.ok(await page.evaluate(()=>document.scrollingElement.scrollHeight>innerHeight),'conversation remains naturally scrollable');

  assert.deepEqual(errors,[]);
  console.log('DESKTOP_AUDIO_RECOVERY_PASS '+JSON.stringify({mobile,host:new URL(page.url()).hostname,speechRequests:speaks,nativeChunks:await page.evaluate(()=>window.__deviceSays.length),capabilityRequests:caps,unauthorisedProviderCalls:deniedHostCalls,scrollBefore}));
  await context.close();
 }
}finally{await browser.close();}
