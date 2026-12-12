import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.VOICE_URL||'http://127.0.0.1:4173';
const sha=process.env.GITHUB_SHA;
if(process.env.VOICE_URL){
 const r=await fetch(base+'/build-info.json',{cache:'no-store'});assert.ok(r.ok);const info=await r.json();console.log('HOSTED_BUILD',info);
 const cap=await fetch(base+'/api/voice/capabilities?diagnostics=1',{cache:'no-store'});const caps=await cap.json();assert.equal(caps.speak,true);assert.equal(caps.transcribe,true);console.log('HOSTED_CAPABILITIES',caps);
 const home=await fetch(base+'/',{cache:'no-store'});assert.match(home.headers.get('permissions-policy')||'',/microphone=\(self\)/);assert.match(home.headers.get('cache-control')||'',/no-cache|no-store/);
 const html=await home.text();assert.ok(html.includes('app.js?v='+info.commit),'release-qualified entry');
 assert.ok(html.includes('experience.css?v='+info.commit),'voice stylesheet loaded with HTML');
 const voice=await fetch(base+'/src/features/voice/index.js?v='+info.commit);const js=await voice.text();assert.ok(!js.includes('experience.css'),'voice stylesheet is not reinjected in component');assert.ok(!js.includes('Audio is available only in the private demo.'));
}
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height,touch] of [[390,844,true],[844,390,true],[1440,900,false]]){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/voice/capabilities*',r=>r.fulfill({json:{speak:false,transcribe:false,plan:false}}));
 await p.goto(base+'/#/voice');await p.getByRole('button',{name:'Continuar por escrito'}).click();
 const log=p.locator('.msv-chat-log'),input=p.getByRole('textbox',{name:'Tu mensaje'});
 for(let n=0;n<4;n++){
 await input.fill('¿Qué medicamentos tengo registrados?');await p.getByRole('button',{name:'Enviar',exact:true}).click();
 await p.waitForFunction(n=>document.querySelectorAll('.msv-chat-log .msv-message.user').length===n+1&&document.querySelector('.msv-chat-status')?.textContent==='Listo',n);
 }
 await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(150);
 const geometry=await log.evaluate(e=>({overflow:getComputedStyle(e).overflowY,touchAction:getComputedStyle(e).touchAction,overscroll:getComputedStyle(e).overscrollBehaviorY,rect:e.getBoundingClientRect().toJSON(),pageHeight:document.scrollingElement.scrollHeight}));
 assert.equal(geometry.overflow,'visible');assert.equal(geometry.overscroll,'auto');assert.ok(geometry.pageHeight>height+300);
 const x=Math.round(geometry.rect.x+geometry.rect.width*.5),y=Math.round(Math.min(height-50,Math.max(geometry.rect.y+35,height*.64)));
 const hit=await p.evaluate(({x,y})=>{const n=document.elementFromPoint(x,y);return n?.closest('.msv-chat-log')!==null&&!!n;},{x,y});assert.ok(hit,'conversation touch/wheel target obstructed');
 if(touch){const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*25}]});await p.waitForTimeout(25);}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}else{await p.mouse.move(x,y);await p.mouse.wheel(0,450);}
 await p.waitForTimeout(400);assert.ok(await p.evaluate(()=>window.scrollY)>40,'real gesture must scroll document');
 await p.evaluate(()=>window.scrollTo(0,document.scrollingElement.scrollHeight));await p.locator('.msv-mic').scrollIntoViewIfNeeded();assert.ok(await p.locator('.msv-mic').isVisible());
 assert.deepEqual(errors,[]);console.log('SCROLL_PASS',JSON.stringify({width,height,touch,geometry,scrollY:await p.evaluate(()=>window.scrollY)}));await ctx.close();
 }
}finally{await browser.close();}
