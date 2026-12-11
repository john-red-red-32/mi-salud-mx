import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base='https://mi-salud-mx.pages.dev';
const expected='2314ef940d4311db4a7fa523320d7ab816a640fa';
let current;for(let i=0;i<30;i++){try{current=(await (await fetch(base+'/build-info.json',{cache:'no-store'})).json()).commit;if(current===expected)break;}catch{}await new Promise(r=>setTimeout(r,2000));}
assert.equal(current,expected);
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
try{for(const mobile of [false,true]){
const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,permissions:['microphone']});
const page=await ctx.newPage();const res=await page.goto(base+'/#/voice');const h=res.headers();console.log('HEADERS '+JSON.stringify({mobile,commit:current,policy:h['permissions-policy'],csp:h['content-security-policy']}));
assert.match(h['permissions-policy'],/microphone=\(self\)/);
const caps=await page.evaluate(async()=>{const r=await fetch('/api/voice/capabilities?diagnostics=1',{cache:'no-store'});return {status:r.status,redirected:r.redirected,mime:r.headers.get('content-type'),data:await r.json()};});console.log('CAPS '+JSON.stringify({mobile,...caps}));assert.equal(caps.status,200);assert.equal(caps.redirected,false);assert.equal(caps.data.transcribe,true);assert.equal(caps.data.speak,true);
if(!mobile){const result=await page.evaluate(async()=>{const audio=await (await fetch('/assets/voice/diagnostic-es.ogg')).blob();const stt=await fetch('/api/voice/transcribe',{method:'POST',headers:{'Content-Type':'audio/ogg','X-Mi-Salud-Locale':'es-MX','X-Mi-Salud-Demo':'1'},body:audio});const sd=await stt.json();const tts=await fetch('/api/voice/speak',{method:'POST',headers:{'Content-Type':'application/json','X-Mi-Salud-Demo':'1'},body:JSON.stringify({text:'Hola, Mariana.',locale:'es-MX'})});const blob=await tts.blob();let played=false,err;if(tts.ok){const a=new Audio(URL.createObjectURL(blob));try{await a.play();await new Promise(r=>setTimeout(r,250));played=a.currentTime>0;a.pause();}catch(e){err=String(e);}}return {stt:{status:stt.status,data:sd},tts:{status:tts.status,mime:blob.type,bytes:blob.size,played,err,...(!tts.ok?{error:await blob.text()}:{})}};});console.log('REAL_PROVIDER '+JSON.stringify(result));assert.equal(result.stt.status,200);assert.ok(result.stt.data.text);assert.equal(result.tts.status,200);assert.ok(result.tts.played);}
await ctx.close();
}}finally{await browser.close();}
