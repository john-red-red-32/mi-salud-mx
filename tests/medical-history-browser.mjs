import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});
await mkdir('medical-history-screenshots',{recursive:true});
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const route=async r=>{await page.goto(base+'#/'+r);await page.locator('main').waitFor();};
  const dialog=()=>page.locator('dialog[open]').last();
  const close=async()=>{await dialog().getByRole('button',{name:'Cerrar',exact:true}).click();};
  const shot=async name=>page.screenshot({path:'medical-history-screenshots/'+width+'-'+name+'.png',fullPage:true});
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
  await route('records');await page.getByRole('heading',{name:'Mi expediente',exact:true}).last().waitFor();await fit();
  assert.equal(await page.locator('.mh-category').count(),6);
  assert.equal(await page.locator('.mh-row').count(),6);
  assert.equal(await page.locator('.mh-month').count(),4);
  assert.equal(await page.getByRole('searchbox').count(),0);
  assert.equal(await page.locator('.mh-categories').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),2);await shot('timeline');
  await page.locator('.mh-category').filter({hasText:'Análisis'}).click();
  assert.equal(await page.locator('.mh-row').count(),6);assert.equal(await page.locator('.mh-month').count(),4);
  assert.match(await page.locator('.mh-month h3').first().innerText(),/1 de diciembre/i);
  await shot('reports-by-date');
  await page.getByRole('button',{name:'Ver mediciones en Mis análisis'}).click();await page.locator('.lab-row').first().waitFor();
  await route('records');await page.getByRole('button',{name:'Buscar',exact:true}).click();
  await dialog().getByRole('searchbox').fill('elena ruiz');await dialog().getByText('2 documentos encontrados').waitFor();
  await dialog().getByText('Filtros avanzados').click();await dialog().getByLabel('Desde').fill('2026-12-01');await dialog().getByText('1 documentos encontrados').waitFor();await shot('search');
  await dialog().getByRole('button',{name:'Ver resultados'}).click();assert.equal(await page.locator('.mh-row').count(),1);
  await page.getByRole('button',{name:'Ver todo'}).click();assert.equal(await page.locator('.mh-row').count(),6);
  await page.getByRole('button',{name:'Agregar documento',exact:true}).click();await dialog().getByRole('button',{name:/Tomar una foto/}).waitFor();await dialog().getByRole('button',{name:/Subir un documento/}).waitFor();await shot('add-sheet');
  await dialog().getByRole('button',{name:/Usar documento de demostración/}).click();await dialog().getByRole('button',{name:'Confirmar y guardar'}).waitFor();assert.match(await dialog().innerText(),/Extracción simulada/);await dialog().getByRole('button',{name:'Confirmar y guardar'}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));assert.equal(await page.locator('.mh-row').count(),6);
  await page.locator('.mh-row').filter({hasText:'Biometría hemática'}).first().click();await dialog().getByText('Resultados del informe').waitFor();assert.match(await dialog().innerText(),/11.2/);assert.match(await dialog().innerText(),/Bajo/);await shot('detail');
  await dialog().getByRole('button',{name:/Ver documento original/}).click();await dialog().locator('img').waitFor();await page.waitForFunction(()=>Array.from(document.querySelectorAll('dialog[open] img')).some(i=>i.naturalWidth>0));await shot('original');await close();
  await dialog().getByRole('button',{name:/Llamar a mi médico/}).click();await dialog().getByText(/Aún no tienes un contacto/).waitFor();await dialog().getByRole('button',{name:'Agregar contacto'}).click();await dialog().getByLabel('Nombre del contacto').fill('Contacto ficticio');await dialog().getByRole('button',{name:'Guardar contacto'}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
  await page.locator('.mh-row').filter({hasText:'Biometría hemática'}).first().click();await dialog().getByRole('button',{name:/Llamar a mi médico/}).click();await dialog().getByRole('button',{name:/Contacto ficticio/}).click();await dialog().getByText(/no se abrirá el teléfono/).waitFor();assert.equal(await page.locator('a[href^="tel:"]').count(),0);await close();await close();
  await page.locator('.mh-row').filter({hasText:'Biometría hemática'}).first().click();await dialog().getByRole('button',{name:/Hablar con Mi Salud/}).click();await dialog().getByRole('button',{name:'Iniciar conversación'}).click();const q=dialog().getByRole('textbox',{name:'Tu pregunta'});await q.fill('¿Cómo han cambiado estos resultados?');await dialog().getByRole('button',{name:'Enviar'}).click();await dialog().getByText(/13.2 g\/dL/).first().waitFor();await shot('voice-context');await close();
  await page.locator('.mh-row').filter({hasText:'Biometría hemática'}).first().click();await dialog().getByText('Más opciones',{exact:true}).click();await dialog().getByRole('button',{name:'Archivar',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));assert.equal(await page.locator('.mh-row').count(),5);
  await page.getByRole('button',{name:'Más opciones',exact:true}).click();await dialog().getByRole('button',{name:/Documentos archivados/}).click();assert.equal(await page.locator('.mh-row').count(),1);await page.locator('.mh-row').click();await dialog().getByText('Más opciones',{exact:true}).click();await dialog().getByRole('button',{name:'Restaurar',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));await page.getByRole('button',{name:'Ver todo'}).click();assert.equal(await page.locator('.mh-row').count(),6);
  await page.locator('.mh-row').filter({hasText:'Biometría hemática'}).first().click();await dialog().getByText('Más opciones',{exact:true}).click();page.once('dialog',d=>d.dismiss());await dialog().getByRole('button',{name:'Eliminar documento'}).click();await dialog().getByText('Más opciones',{exact:true}).waitFor();await close();assert.equal(await page.locator('.mh-row').count(),6);
  await page.locator('.mh-row').filter({hasText:'Biometría hemática'}).first().click();await dialog().getByText('Más opciones',{exact:true}).click();page.once('dialog',d=>d.accept());await dialog().getByRole('button',{name:'Eliminar documento'}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open]'));assert.equal(await page.locator('.mh-row').count(),5);
  await fit();assert.deepEqual(errors,[]);console.log('PASS medical history '+width+'px: categories, timeline, search, filters, upload review, detail, originals, voice, contact, archive and delete.');await page.close();
 }
}finally{await browser.close();}
