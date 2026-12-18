import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.FILMING_URL||'http://127.0.0.1:4173';
const prompts=[
 'Últimamente me siento muy cansada, aunque duermo bastante. ¿Puedes revisar mis análisis de sangre y mis registros de sueño para ver si hay algo relevante?',
 '¿Cómo han cambiado mis niveles de hemoglobina y ferritina durante los últimos meses?',
 'Me recomendaron ibuprofeno de 400 mg. ¿Hay algún riesgo teniendo en cuenta mis medicamentos actuales y mis antecedentes médicos?',
 'Me recetaron diazepam de 5 mg para dormir. ¿Hay algo en mis análisis o en mis registros de sueño que debería comentar con mi médico antes de tomarlo?',
 'Prepara un resumen para mi próxima consulta médica, incluyendo mis resultados de laboratorio, mis medicamentos, mis registros de sueño y las preguntas que debería hacerle a mi médico.'
];
const browser=await chromium.launch({headless:true});
try{
 for(const [width,height,touch] of [[1440,900,false],[390,844,true]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));let providerCalls=0;
  await page.route('**/api/voice/capabilities*',r=>r.fulfill({json:{transcribe:false,speak:false,plan:false}}));
  await page.route('**/api/voice/speak',r=>{providerCalls++;return r.fulfill({status:503,body:'stub blocked'});});
  await page.goto(base+'/#/voice');await page.getByRole('button',{name:'Continuar por escrito'}).click();
  const input=page.getByRole('textbox',{name:'Tu mensaje'});
  if(touch){await input.fill('prueba');const layout=await page.locator('.msv-chat').evaluate(n=>{const f=n.querySelector('.msv-chat-form'),i=f.querySelector('textarea'),s=f.querySelector('.msv-send'),m=f.querySelector('.msv-mic');return {border:getComputedStyle(n).borderTopWidth,heights:[i,s,m].map(x=>x.getBoundingClientRect().height),gaps:[s.getBoundingClientRect().left-i.getBoundingClientRect().right,m.getBoundingClientRect().left-s.getBoundingClientRect().right],hint:getComputedStyle(n.querySelector('.msv-chat-bottom')).display}});assert.equal(layout.border,'0px');assert.deepEqual(layout.heights,[44,44,44]);assert.ok(layout.gaps.every(g=>Math.abs(g-10)<1));assert.equal(layout.hint,'none');await input.fill('');}
  for(let i=0;i<prompts.length;i++){
   await input.fill(prompts[i]);await page.getByRole('button',{name:'Enviar',exact:true}).click();
   await page.waitForFunction(n=>document.querySelectorAll('.msv-chat-log .msv-message.user').length===n+1&&document.querySelectorAll('.msv-chat-log .msv-message.agent').length>=n+2&&document.querySelector('.msv-chat-status')?.textContent==='',i,{timeout:30000});
   const reply=await page.locator('.msv-chat-log .msv-message.user').nth(i).evaluate(n=>n.nextElementSibling?.innerText||'');assert.ok(reply.length>20,'main answer must be rendered');
   const cards=await page.locator('.msv-chat-log .msv-medical').count();
   console.log('BROWSER_REPLY '+JSON.stringify({width,prompt:i+1,text:reply.slice(0,490),totalCards:cards}));
  }
  assert.equal(await page.getByRole('button',{name:'Ver resumen',exact:true}).count(),1);
  await page.getByRole('button',{name:'Ver resumen',exact:true}).click();const dialog=page.getByRole('dialog');
  await dialog.getByText('Recetas nuevas o pendientes · no son tratamientos actuales').waitFor();
  assert.match(await dialog.innerText(),/ibuprofen/i);assert.match(await dialog.innerText(),/diazepam/i);
  assert.ok(await dialog.getByRole('button',{name:'Exportar texto'}).isVisible());
  await dialog.getByRole('button',{name:'Cerrar'}).click();
  await page.keyboard.press('Escape')
  await page.reload();assert.equal(await page.getByRole('button',{name:'Ver resumen',exact:true}).count(),1);
  assert.equal(providerCalls,0);
  const transcript=page.locator('.msv-chat-log');const style=await transcript.evaluate(n=>({overflow:getComputedStyle(n).overflowY,height:n.scrollHeight}));assert.equal(style.overflow,'visible');
  await page.evaluate(()=>window.scrollTo(0,0));await transcript.scrollIntoViewIfNeeded();await page.mouse.wheel(0,600);await page.waitForTimeout(200);
  assert.ok(await page.evaluate(()=>window.scrollY)>=40);
  assert.deepEqual(errors,[]);
  console.log('BROWSER_PASS '+JSON.stringify({width,height,touch,messages:prompts.length,scroll:true,summary:true,providerCalls}));
  await page.reload()
  await page.getByRole('button',{name:'Continuar por escrito'}).click({timeout:3000}).catch(()=>{})
  let queries=0
  await page.route('**/api/medication-reference',async route=>{
    queries++
    assert.equal(route.request().postDataJSON().ingredient,'metformin')
    await page.getByText('Consultando fuentes médicas…',{exact:true}).waitFor({timeout:4000})
    await route.fulfill({json:{found:true,source_url:'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=12345678-1234-1234-1234-123456789abc',checked_at:Date.now(),payload:{name:'TEST',route:['ORAL'],adverse_reactions:'The most common reactions are nausea and diarrhea.'}}})
  })
  const ask=async message=>{await input.fill(message);await page.getByRole('button',{name:'Enviar',exact:true}).click()}
  await ask('¿Qué efectos secundarios tiene la metformina?')
  await page.getByText(/náusea, diarrea/).last().waitFor({timeout:8000})
  const done=page.locator('.msv-message.agent details').filter({hasText:'Fuentes (1)'}).last()
  await done.locator('summary').click({timeout:4000})
  assert.ok(await done.getByText(/DailyMed/).isVisible())
  await ask('Tomé metformina y no puedo respirar')
  await page.getByText(/Llama al 911 ahora/).last().waitFor({timeout:5000})
  assert.equal(queries,1)
  console.log('REFERENCE_PASS',width)
  await context.close();
 }
}finally{await browser.close();}
