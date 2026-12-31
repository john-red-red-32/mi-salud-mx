import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport}); const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url());});
  const route=async name=>{await page.goto(base+'#/'+name);await page.locator('main').waitFor();};
  const btn=(name)=>page.getByRole('button',{name,exact:true});
  const has=async re=>{await page.waitForFunction(re=>new RegExp(re,'i').test(document.body.innerText),re.source);};
  await route('home'); await has(/Hola, Mariana/);await has(/7 h 42 min/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow on home');
  for(const name of ['medications','labs','records','appointments','wearable','research','voice','commercial','profile','partnerDemo']){
   await route(name); await page.locator('h1').first().waitFor(); await page.reload();await page.locator('main').waitFor();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow on '+name);
  }
  await route('home');await page.getByRole('button',{name:/Escanear medicamento/}).first().click();
  await btn('Usar muestra de demostración').click();
  await page.getByAltText('Caja ficticia de ibuprofeno 400 mg').waitFor();
  await page.waitForFunction(()=>document.querySelector('img[alt="Caja ficticia de ibuprofeno 400 mg"]')?.naturalWidth>0);
  await btn('Analizar medicamento').click();await page.locator('#ms-confirm').waitFor();
  assert(await btn('Revisar seguridad').isDisabled());
  await page.locator('#ms-confirm').check();await btn('Revisar seguridad').click();
  await page.getByRole('alertdialog',{name:'Alerta de seguridad'}).waitFor();
  await has(/warfarina/);await has(/ibuprofeno/);
  assert(await page.locator('.ms-alert a[href^="https://"]').count()>0,'clinical reference absent');
  await page.getByRole('alertdialog').getByRole('button',{name:'Hablar con Mi Salud'}).click();await btn('Iniciar conversación').click();
  await btn('¿Por qué me salió esta alerta?').click();await has(/sangrado|hemorragia/);
  await page.getByLabel('Tu mensaje').fill('Sí, por favor');await page.getByRole('button',{name:'Enviar',exact:true}).click();await has(/Pregunta para tu farmacéutico/);
  await route('wearable');const activate=btn('Activar historial ficticio confirmado');if(await activate.isVisible())await activate.click();
  await btn('Ver mis observaciones').click();await has(/7 h 42 min/);await has(/5 de 7/);await has(/13\.2/);await has(/11\.2/);
  await btn('Preparar mi consulta').click();await page.getByRole('heading',{name:'Resumen para consulta'}).waitFor();
  const summary=await page.locator('textarea').last().inputValue();assert(summary.includes('13.2')&&summary.includes('11.2')&&/preguntas/i.test(summary),'consultation summary incomplete');
  await route('research');await btn('Leer publicación').first().click();await page.locator('dialog[open]').getByRole('button',{name:'Hablar con Mi Salud',exact:true}).click();await btn('Iniciar conversación').click();await btn('Explícame esta publicación').click();await page.getByRole('link',{name:'Consultar referencia original'}).first().waitFor();
  await route('profile');await btn('Restablecer demostración').click();await btn('Restablecer').click();await route('home');await has(/Hola, Mariana/);
  assert.deepEqual(errors,[],'browser errors');
  console.log('PASS '+base+' '+viewport.width+'x'+viewport.height+': routes and refresh; no overflow; sample scan; confirmation; reference; contextual assistant; fatigue; summary; reset; no page errors.');
  await ctx.close();
 }
}finally{await browser.close();}
