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
   window.__playAttempts=0;
   HTMLMediaElement.prototype.play=function(){
    window.__playAttempts++;
    if(window.__playAttempts===1)return Promise.reject(new DOMException('Not allowed without a gesture','NotAllowedError'));
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
   };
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
    if(speaks>1)return route.fulfill({status:429,contentType:'application/json',body:JSON.stringify({error:'quota_or_unavailable'})});
    return route.fulfill({status:200,contentType:'audio/wav',body:speech});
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
  await page.getByText('Audio listo. Toca ▶ para escucharlo.').waitFor();
  const fallback=page.getByRole('button',{name:'Escuchar con la voz del dispositivo'});
  assert.ok(await fallback.isVisible(),'recovery button must be exposed after autoplay rejection');
  assert.equal(speaks,1,'first attempt fetches audio once');
  await page.locator('.msv-replay').first().click();
  await page.getByText('Reproduciendo respuesta…').waitFor();
  assert.equal(speaks,1,'manual replay must reuse cached speech without another paid provider call');
  const scrollBefore=await page.evaluate(()=>document.scrollingElement.scrollTop);
  await input.fill('¿Cuándo es mi próxima cita?');
  await page.getByRole('button',{name:'Enviar',exact:true}).click();
  await page.locator('.msv-replay').nth(1).waitFor();
  await page.locator('.msv-replay').nth(1).click();
  await page.getByText('Se alcanzó un límite de voz. Puedes escuchar con la voz del dispositivo.').waitFor();
  assert.ok(await fallback.isVisible(),'recovery button must be exposed for speech quota errors');
  assert.equal(speaks,2);
  assert.ok(await page.evaluate(()=>window.__playAttempts)>=2);
  assert.deepEqual(errors,[]);
  console.log('DESKTOP_AUDIO_RECOVERY_PASS '+JSON.stringify({mobile,host:new URL(page.url()).hostname,speechRequests:speaks,playAttempts:await page.evaluate(()=>window.__playAttempts),capabilityRequests:caps,unauthorisedProviderCalls:deniedHostCalls,scrollBefore}));
  await context.close();
 }
}finally{await browser.close();}
