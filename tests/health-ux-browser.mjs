import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const label=base.includes('pages.dev')?'hosted':'local';
const browser=await chromium.launch({headless:true});await mkdir('health-ux-screenshots',{recursive:true});
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url());});
  const route=async r=>{await page.goto(base+'#/'+r);await page.locator('main').waitFor();};
  const dialog=()=>page.locator('dialog[open]').last();
  const close=async()=>{await dialog().getByRole('button',{name:'Cerrar',exact:true}).click();};
  const shot=async name=>page.screenshot({path:'health-ux-screenshots/'+label+'-'+width+'-'+name+'.png',fullPage:true});
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
  await route('home');
  const ver=await page.request.get(base+'build-info.json');assert.equal(ver.ok(),true);const info=await ver.json();if(process.env.GITHUB_SHA)assert.equal(info.commit,process.env.GITHUB_SHA,'wrong deployed commit');
  await page.getByRole('heading',{name:'Hola, Mariana.'}).waitFor();await fit();
  await page.waitForFunction(()=>document.querySelector('.dash-portrait')?.naturalWidth>0);
  assert.ok(await page.evaluate(()=>{const a=document.querySelector('.dash-portrait').getBoundingClientRect(),b=document.querySelector('.dash-welcome').getBoundingClientRect();return a.top<b.top&&a.bottom>b.top;}),'avatar overlap');
  assert.equal(await page.locator('.dash-grid').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),width===390?2:3);
  await page.getByRole('heading',{name:'Hemoglobina baja'}).waitFor();
  await page.getByText('Hemoglobina · En 14 días',{exact:true}).waitFor();
  await page.getByText('Próxima reposición',{exact:true}).waitFor();
  assert.equal(await page.locator('.dash-tile').filter({hasText:'Glucosa'}).count(),0);
  await shot('dashboard');await page.screenshot({path:'health-ux-screenshots/'+label+'-'+width+'-dashboard-viewport.png'});
  await page.getByRole('button',{name:'Mostrar mis medicamentos'}).click();
  assert.match(await dialog().innerText(),/Warfarina/);assert.match(await dialog().innerText(),/Dosis y frecuencia no registradas/);await shot('medications');await close();
  await route('labs');await fit();assert.equal(await page.locator('.lab-row').count(),13);await shot('lab-categories');
  await page.getByRole('button',{name:'Fuera de intervalo',exact:true}).click();assert.equal(await page.locator('.lab-row').count(),5);
  await page.getByRole('button',{name:'Próximos análisis',exact:true}).click();assert.equal(await page.locator('.lab-row').count(),2);
  await page.locator('.lab-row').filter({hasText:'Hemoglobina'}).click();
  assert.match(await dialog().innerText(),/11.2/);assert.match(await dialog().innerText(),/12–16/);assert.match(await dialog().innerText(),/13.2/);
  await shot('hemoglobin-detail');
  await dialog().getByRole('button',{name:'¿Qué mide Hemoglobina?'}).click();assert.match(await dialog().innerText(),/transporta oxígeno/);await close();
  await dialog().getByRole('button',{name:'Ver informe original'}).click();await dialog().locator('img').waitFor();await page.waitForFunction(()=>Array.from(document.querySelectorAll('dialog[open] img')).some(i=>i.naturalWidth>0));await close();
  await dialog().getByRole('button',{name:'¿Por qué se repite este análisis?'}).click();assert.match(await dialog().innerText(),/Solicitud registrada/);await close();
  await dialog().getByRole('button',{name:'Ver seguimiento y disponibilidad'}).click();assert.match(await dialog().innerText(),/Dra. Elena Ruiz/);assert.match(await dialog().innerText(),/comisión/);assert.match(await dialog().innerText(),/Laboratorio Lucero Demo/);await shot('repeat-booking');
  await dialog().getByRole('button',{name:'Preparar solicitud (simulación)'}).first().click();await page.getByRole('heading',{name:'Mis solicitudes'}).waitFor();assert.match(await page.locator('body').innerText(),/Por confirmar/);
  await route('labs');await page.getByRole('button',{name:'Próximos análisis',exact:true}).click();assert.equal(await page.locator('.lab-row').count(),2);
  await route('profile');await page.getByRole('button',{name:'Restablecer demostración'}).click();await dialog().getByRole('button',{name:'Restablecer',exact:true}).click();
  await route('labs');assert.equal(await page.locator('.lab-row').count(),13);
  await route('records');await page.getByRole('button',{name:'Agregar documento',exact:true}).click();await dialog().getByRole('button',{name:/Usar documento de demostración/}).click();await dialog().getByRole('button',{name:'Confirmar y guardar',exact:true}).click();await page.locator('.mh-row').filter({hasText:'Control de laboratorio de muestra'}).waitFor();assert.deepEqual(errors,[]);
  console.log('PASS health UX '+label+' '+width+'px: deployed commit, portrait overlap, responsive grid, priorities, medication summary, 13 labs, filters, reference/source, help, repeat booking, reset and additional document upload.');await page.close();
 }
}finally{await browser.close();}
