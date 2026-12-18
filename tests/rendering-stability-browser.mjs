import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const hosted=base.includes('.pages.dev');
const kind=hosted?'hosted':'local';
await mkdir('artifacts/rendering-stability',{recursive:true});
const browser=await chromium.launch();
try {
 for(const width of [390,1280,1440]){
  const p=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  let styleFetches=0;
  await p.route(/(?:experience|dashboard)\.css(?:\?|$)|\/watch\.svg(?:\?|$)|\/mariana\.svg(?:\?|$)/,async route=>{
   if(route.request().resourceType()==='stylesheet')styleFetches++;
   await new Promise(resolve=>setTimeout(resolve,hosted?300:650));
   await route.continue();
  });
  await p.route('**/api/voice/capabilities*',r=>r.fulfill({json:{speak:false,transcribe:false,plan:false}}));
  await p.addInitScript(()=>{
   window.__unstableFrames=[];
   const frame=()=>{
    const wd=document.querySelector('.wd-page'),voice=document.querySelector('.msv-chat');
    if(wd||voice){
     const watch=wd?.querySelector('.wd-hero img'),avatar=voice?.querySelector('.msv-avatar img');
     const icon=wd?.querySelector('.wd-label svg');
     const bad=wd&&getComputedStyle(wd).display!=='grid'||voice&&getComputedStyle(voice).display!=='flex'||
       watch&&(watch.getBoundingClientRect().width>265||watch.getBoundingClientRect().height>215)||
       icon&&(icon.getBoundingClientRect().width>30||icon.getBoundingClientRect().height>30)||
       avatar&&(avatar.getBoundingClientRect().width>44||avatar.getBoundingClientRect().height>44);
     if(bad)window.__unstableFrames.push({route:location.hash,display:wd?getComputedStyle(wd).display:getComputedStyle(voice).display,
       watch:watch?.getBoundingClientRect().toJSON(),icon:icon?.getBoundingClientRect().toJSON(),avatar:avatar?.getBoundingClientRect().toJSON()});
    }
    requestAnimationFrame(frame);
   };requestAnimationFrame(frame);
  });
  const info=await (await p.request.get(base+'build-info.json')).json();
  if(hosted&&process.env.GITHUB_SHA)assert.equal(info.commit,process.env.GITHUB_SHA);
  await p.goto(base+'#/wearable');
  await p.locator('.wd-grid .wd-metric').first().waitFor();
  await p.waitForFunction(()=>document.querySelector('.wd-hero img')?.naturalWidth>0);
  assert.equal(await p.locator('head link[href*="wearable-insights/dashboard.css"]').count(),1,'wearable CSS not preloaded');
  assert.equal(await p.locator('head link[href*="voice/experience.css"]').count(),1,'voice CSS not preloaded');
  assert.equal(await p.locator('main link[rel=stylesheet]').count(),0,'route injected CSS into transient DOM');
  await p.evaluate(()=>{window.__hero=document.querySelector('.wd-hero');window.__main=document.querySelector('main');window.__sidebar=document.querySelector('.sidebar');window.scrollTo(0,190);});
  const scroll=await p.evaluate(()=>scrollY);
  for(let i=0;i<5;i++){
   for(const name of ['Última noche','3 días','7 días']){
    await p.getByRole('button',{name,exact:true}).click();
    assert.equal(await p.locator('.wd-metric').count(),5);
    assert(await p.evaluate(()=>document.querySelector('.wd-hero')===window.__hero),'period update remounted watch');
    assert(Math.abs((await p.evaluate(()=>scrollY))-scroll)<5,'period update moved document scroll');
   }
  }
  await p.locator('.wd-metric[data-metric=oxygen]').click();
  await p.locator('dialog[open]').getByRole('button',{name:'Cerrar'}).click();
  await p.getByRole('button',{name:/Gestionar conexión/}).click();
  await p.locator('dialog[open]').getByRole('button',{name:'Desconectar simulación'}).click();
  await p.getByText('Simulación desconectada',{exact:true}).waitFor();
  assert(await p.evaluate(()=>document.querySelector('main')===window.__main&&document.querySelector('.sidebar')===window.__sidebar),'state update replaced route shell');
  await p.getByRole('button',{name:/Gestionar conexión/}).click();
  await p.locator('dialog[open]').getByRole('button',{name:'Reconectar simulación'}).click();
  await p.getByText('Simulación conectada',{exact:true}).waitFor();
  await p.getByRole('button',{name:/Añadir entrada/}).click();
  await p.locator('dialog[open]').getByRole('button',{name:'Me sentí descansada.'}).click();
  await p.locator('.wd-diary').getByText('Me sentí descansada.',{exact:true}).waitFor();
  assert(await p.evaluate(()=>document.querySelector('main')===window.__main),'diary update replaced page');
  await p.screenshot({path:`artifacts/rendering-stability/${kind}-${width}-wearable.png`});
  await p.getByRole('button',{name:'Hablar sobre mi descanso'}).click();
  await p.locator('.msv-chat').waitFor();
  assert.equal(await p.locator('main link[rel=stylesheet]').count(),0,'assistant injected CSS into transient DOM');
  assert.equal(await p.locator('head link[href*="voice/experience.css"]').count(),1,'assistant CSS disappeared');
  await p.getByRole('button',{name:'Continuar por escrito'}).click();
  const input=p.getByRole('textbox',{name:'Tu mensaje'});
  for(let i=0;i<3;i++){
   await input.fill('¿Qué medicamentos tengo registrados?');
   await p.getByRole('button',{name:'Enviar',exact:true}).click();
   await p.waitForFunction(count=>document.querySelectorAll('.msv-chat-log .msv-message.user').length===count,i+1);
   await p.waitForFunction(()=>document.querySelector('.msv-chat-status')?.textContent==='Listo');
  }
  await p.screenshot({path:`artifacts/rendering-stability/${kind}-${width}-assistant.png`});
  const flags=await p.evaluate(()=>window.__unstableFrames);
  assert.deepEqual(flags,[],'oversized illustration/avatar or temporarily unstyled component: '+JSON.stringify(flags.slice(0,4)));
  assert.equal(await p.locator('head link[href*="wearable-insights/dashboard.css"]').count(),1);
  assert.equal(await p.locator('head link[href*="voice/experience.css"]').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS '+kind+' rendering-stability '+width+'px, 15 period updates, two connection updates, diary, three assistant messages, throttled styles and media, shell preserved, no unstyled/oversized frames; build '+info.commit+'; style requests '+styleFetches);
  await p.close();
 }
} finally {await browser.close();}
