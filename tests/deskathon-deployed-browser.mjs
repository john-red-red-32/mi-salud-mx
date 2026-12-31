import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});
await mkdir('deskathon-previews',{recursive:true});
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];const assetErrors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)assetErrors.push(r.status()+' '+r.url());});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.getByText('Hola, Mariana.',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'dashboard overflow');
  await page.screenshot({path:'deskathon-previews/'+width+'-dashboard.png',fullPage:true});
  await page.getByRole('button',{name:/Escanear medicamento/}).first().click();
  await page.getByRole('button',{name:'Usar muestra de demostración'}).click();
  await page.getByRole('button',{name:'Analizar medicamento'}).click();
  const confirmed=page.getByRole('checkbox',{name:/Confirmo que revisé cada principio activo/});
  await confirmed.waitFor();
  assert.equal(await page.getByRole('button',{name:'Revisar seguridad'}).isDisabled(),true);
  await confirmed.check();
  await page.getByRole('button',{name:'Revisar seguridad'}).click();
  await page.getByText(/riesgo de sangrado/i).first().waitFor();
  await page.screenshot({path:'deskathon-previews/'+width+'-safety.png',fullPage:true});
  await page.getByRole('button',{name:'Explícame esta alerta'}).first().click();
  const assistant=page.getByRole('region',{name:'Asistente de Mi Salud'});
  await assistant.getByRole('button',{name:'Iniciar conversación'}).click();
  await assistant.getByRole('button',{name:'¿Por qué me salió esta alerta?'}).click();
  await assistant.getByRole('button',{name:'Sí, por favor'}).click();
  assert.match(await assistant.innerText(),/sangrado/i);
  await assistant.getByRole('link',{name:'Consultar referencia original'}).first().waitFor();
  await page.screenshot({path:'deskathon-previews/'+width+'-voice.png',fullPage:true});
  await page.goto(base+'#/wearable');
  const init=page.getByRole('button',{name:'Activar historial ficticio confirmado'});
  if(await init.isVisible()){await init.click();await init.waitFor({state:'detached'});}
  await page.getByRole('button',{name:'Ver mis observaciones'}).click();
  await page.getByRole('heading',{name:'Tus datos, en contexto'}).waitFor();
  const body=await page.locator('body').innerText();
  assert.match(body,/11\.2/);assert.match(body,/13\.2/);assert.match(body,/ronquidos/i);
  await page.getByRole('button',{name:'Preparar mi consulta'}).click();
  await page.getByRole('heading',{name:'Resumen para consulta'}).waitFor();
  await page.goto(base+'#/appointments');
  await page.getByRole('button',{name:'Preparar mi consulta'}).first().click();
  const dialog=page.getByRole('dialog');
  await dialog.getByText(/11\.2 g\/dL/).first().waitFor();
  await dialog.getByRole('button',{name:'Guardar resumen'}).click();
  await dialog.waitFor({state:'detached'});
  await page.getByText('6 días',{exact:true}).waitFor();
  await page.screenshot({path:'deskathon-previews/'+width+'-agenda.png',fullPage:true});
  for(const route of ['medications','labs','records','research','commercial','voice','profile']){
   await page.goto(base+'#/'+route);await page.locator('main h1').first().waitFor();
   assert.ok(await page.locator('main').isVisible(),route+' route');
  }
  await page.getByRole('button',{name:'Restablecer demostración'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Restablecer',exact:true}).click();
  await page.getByRole('dialog').waitFor({state:'detached'});
  await page.goto(base+'#/home');await page.getByText('Hola, Mariana.',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(assetErrors,[]);
  console.log('PASS '+width+'px: deployed routes, scanner, verified alert, voice fallback, fatigue, confirmed records, consultation, stock, reset');
  await page.close();
 }
}finally{await browser.close();}
