import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const remote=base.includes('pages.dev');await mkdir('pharmacy-screenshots',{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const go=async route=>{await page.goto(base+'#/'+route);await page.locator('main[data-route="'+route+'"]').waitFor();};
  const shot=async label=>page.screenshot({path:'pharmacy-screenshots/'+(remote?'hosted':'local')+'-'+width+'-'+label+'.png',fullPage:true});
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
  const close=async()=>page.locator('dialog[open]').last().getByRole('button',{name:'Cerrar',exact:true}).click();
  await go('commercial');await page.getByRole('searchbox',{name:'Buscar productos'}).waitFor();await fit();assert.equal(await page.locator('#shop-refills').isVisible(),false);await page.getByRole('button',{name:'Información de mi farmacia'}).click();await page.getByRole('dialog').getByText('Horario: 08:00–20:00').waitFor();await close();assert.equal(await page.locator('[data-catalogue-id]').count(),12);await page.getByRole('button',{name:'Ver más productos',exact:true}).click();assert.equal(await page.locator('[data-catalogue-id]').count(),24);await page.getByRole('group',{name:'Categorías de productos'}).getByRole('button',{name:'Medicamentos',exact:true}).click();assert.equal(await page.locator('[data-catalogue-id]').count(),6);await page.getByRole('searchbox',{name:'Buscar productos'}).fill('Ozempic');await page.getByRole('button',{name:'Ver producto',exact:true}).click();assert.equal(await page.getByRole('dialog').getByRole('button',{name:'Simular solicitud de recogida'}).count(),0);await close();await page.getByRole('group',{name:'Categorías de productos'}).getByRole('button',{name:'Todos',exact:true}).click();await page.getByRole('searchbox',{name:'Buscar productos'}).fill('Luminous 630');await page.getByRole('button',{name:'Ver producto',exact:true}).click();await page.getByRole('dialog').getByText('Disponibles a menos de 3 km: 5',{exact:true}).waitFor();await page.getByRole('dialog').getByRole('button',{name:'Simular solicitud de recogida'}).click();await page.getByRole('dialog').getByText(/No se ha enviado ni reservado/).waitFor();await close();await page.getByRole('searchbox',{name:'Buscar productos'}).fill('');
  assert.equal(await page.locator('.shop-product-grid').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),width===390?2:4);
  assert.equal(await page.locator('.shop-product-art svg').first().evaluate(n=>Math.round(n.getBoundingClientRect().width)),54);
  assert.ok(await page.locator('.shop-product-size').count()>0);
  assert.ok(await page.locator('.shop-product').first().getByText('En sucursal cercana').isVisible());
  await page.getByRole('combobox',{name:'Ordenar productos'}).selectOption('asc');
  const prices=await page.locator('.shop-price').allTextContents();const amounts=prices.map(x=>Number(x.replace(/[^0-9.]/g,'')));assert.ok(amounts.every((v,i)=>i===0||amounts[i-1]<=v));
  await page.getByRole('combobox',{name:'Ordenar productos'}).selectOption('featured');
  await page.evaluate(()=>document.fonts.ready);await fit();
  const geometry=await page.evaluate(()=>Array.from(document.querySelectorAll('.shop-product')).flatMap(card=>{
   const r=card.getBoundingClientRect();return Array.from(card.querySelectorAll('.shop-product-copy,.shop-product-action,.shop-product-art')).filter(n=>{const b=n.getBoundingClientRect();return b.left<r.left-1||b.right>r.right+1;}).map(n=>n.className);
  }));assert.deepEqual(geometry,[]);
  await shot('es-default');await page.getByRole('button',{name:'Mis medicamentos',exact:true}).click();await page.locator('main[data-route="medications"]').waitFor();await go('commercial');await page.getByRole('button',{name:'Consultar reposiciones'}).click();await page.getByRole('heading',{name:'Próximas reposiciones'}).waitFor();assert.equal(await page.getByRole('button',{name:'Consultar disponibilidad',exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'Cambiar',exact:true}).click();
  await page.getByRole('dialog').getByRole('heading',{name:'Farmacia Nube Demo'}).waitFor();
  await page.getByRole('dialog').getByLabel('Buscar por nombre, zona o servicio').fill('Nube');
  await page.getByRole('dialog').getByRole('button',{name:'Elegir farmacia',exact:true}).click();
  await page.getByRole('heading',{name:'Farmacia Nube Demo',exact:true}).waitFor();
  await page.getByRole('button',{name:'Cambiar',exact:true}).click();await page.getByRole('dialog').getByRole('heading',{name:'Farmacia Brisa Demo'}).locator('..').getByRole('button',{name:'Elegir farmacia',exact:true}).click();
  await page.getByRole('heading',{name:'Farmacia Brisa Demo',exact:true}).waitFor();
  await page.getByRole('button',{name:'Actualizar existencias',exact:true}).click();await page.getByLabel('Existencias totales',{exact:false}).fill('20');
  await page.getByRole('button',{name:'Registrar existencias obtenidas'}).click();await page.locator('.pharmacy-date strong').filter({hasText:'2026-12-30'}).waitFor();
  await page.locator('details.pharmacy-info').filter({has:page.locator('summary',{hasText:'Otros servicios'})}).locator('summary').click();await page.getByRole('button',{name:/Laboratorios.*Estudios y precios/}).click();await page.getByRole('dialog').getByLabel('Buscar por nombre, zona o servicio').fill('Horizonte');await shot('lab-directory');
  await page.getByRole('dialog').getByRole('button',{name:'Crear solicitud',exact:true}).first().click();
  await page.getByRole('button',{name:'Revisar y confirmar',exact:true}).click();const dlg=page.getByRole('dialog'),confirm=dlg.getByRole('button',{name:'Confirmar y consultar (simulación)'});
  assert.equal(await confirm.isDisabled(),true);await dlg.getByLabel('Solicitud de laboratorio',{exact:true}).check();assert.equal(await confirm.isEnabled(),true);await shot('consent');await confirm.click();await page.getByText(/Solicitud simulada recibida/).waitFor();
  const other=page.locator('details.pharmacy-info').filter({has:page.locator('summary',{hasText:'Otros servicios'})});if(!await other.evaluate(n=>n.open))await other.locator('summary').click();await page.getByRole('button',{name:/Clínicas y especialistas.*Consultas y especialidades/}).click();await page.getByRole('dialog').getByLabel('Buscar por nombre, zona o servicio').fill('Cardiología');await page.getByRole('dialog').getByRole('button',{name:'Crear solicitud',exact:true}).first().click();await page.getByRole('button',{name:'Revisar y confirmar',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Cancelar solicitud'}).click();await page.getByText('Cancelada',{exact:true}).waitFor();
  await go('partnerDemo');await page.getByRole('button',{name:'Simular operación completada'}).click();await page.getByRole('button',{name:'Simular reembolso'}).waitFor();await page.getByRole('button',{name:'Simular reembolso'}).click();await page.getByText('Reembolsada',{exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Expansión',exact:true}).count(),0);
  await go('commercial');for(const [locale,heading,action] of [['en-GB','Search products','Change'],['fr-FR','Rechercher des produits','Modifier']]){if(!(await page.locator('.mi-language select').isVisible()))await page.locator('.menu').click();await page.locator('.mi-language select').selectOption(locale);await page.getByRole('searchbox',{name:heading}).waitFor();if(width===390&&await page.locator('.mi-language select').isVisible())await page.locator('.menu').click();await page.getByRole('button',{name:action,exact:true}).waitFor();await fit();await shot(locale);}
  if(!(await page.locator('.mi-language select').isVisible()))await page.locator('.menu').click();await page.locator('.mi-language select').selectOption('es-MX');if(width===390&&await page.locator('.mi-language select').isVisible())await page.locator('.menu').click();
  await page.getByText('Integraciones y permisos',{exact:true}).click();await page.getByRole('button',{name:'Desconectar integraciones'}).click();await page.getByRole('button',{name:'Activar integraciones'}).waitFor();assert.equal(await page.getByRole('button',{name:'Consultar disponibilidad',exact:true}).count(),0);
  await go('appointments');await page.getByText('20 tabletas registradas',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);await page.close();
 }
 // Use the real history module; clear conditions only in this isolated fictional test store.
 // The previous module replacement removed initializeMarianaHistory and prevented app startup.
 if(!remote){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(base+'#/commercial');await page.locator('.pharmacy-redesign').waitFor();
 await page.evaluate(async()=>{const a=await import('/src/features/appointments/service.js');const d=JSON.parse(localStorage.getItem('mi-salud-demo-v1'));a.setSchedule(d,{medicationId:'warfarin',confirmed:true,zone:a.ZONE,times:['09:00'],mode:'fixed',quantity:1,unit:'tabletas'});Object.assign(d.safetyHistoryV2,{conditions:[],episodes:[],allergies:[],conditionsReviewed:true,allergiesReviewed:true,medicationsReviewed:true});localStorage.setItem('mi-salud-demo-v1',JSON.stringify(d));});
 await page.reload();await page.locator('.pharmacy-redesign').waitFor();await page.getByRole('button',{name:'Consultar reposiciones'}).click();const avail=page.getByRole('button',{name:'Consultar disponibilidad',exact:true});assert.equal(await avail.isEnabled(),true);
 await avail.click();await page.getByRole('button',{name:'Revisar y confirmar',exact:true}).click();const dialog=page.getByRole('dialog');const confirm=dialog.getByRole('button',{name:'Confirmar y consultar (simulación)'});assert.equal(await confirm.isDisabled(),true);await dialog.getByLabel('Consulta de disponibilidad',{exact:true}).check();assert.equal(await confirm.isDisabled(),true);await dialog.getByLabel('Principio activo, concentración y unidad',{exact:true}).check();assert.equal(await confirm.isEnabled(),true);await confirm.click();await page.getByText(/Disponibilidad simulada; sujeta/).waitFor();
 await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('mi-salud-demo-v1'));d.medications.push({id:'ibu-test',patientId:d.patient.id,name:'Ibuprofeno',status:'active',ingredients:[{name:'ibuprofeno',strength:400,unit:'mg',confirmedAt:'2026-12-10'}]});d.scannerV1=[{id:'ibu-test',brand:'Ibuprofeno',generic:'ibuprofeno',form:'Tabletas',confirmed:true,treatmentStatus:'taking'}];localStorage.setItem('mi-salud-demo-v1',JSON.stringify(d));});
 await page.reload();await page.locator('.pharmacy-redesign').waitFor();await page.getByRole('button',{name:'Consultar reposiciones'}).click();assert.equal(await page.locator('[data-medication-id=warfarin]').getByRole('button',{name:'Consultar disponibilidad'}).isDisabled(),true);assert.equal(await page.getByText(/Disponibilidad simulada; sujeta/).count(),0);await page.getByText(/Hay alertas de seguridad por revisar/).first().waitFor();
 await page.screenshot({path:'pharmacy-screenshots/local-390-safety-block.png',fullPage:true});await page.close();}
 console.log('PASS pharmacy: responsive sibling sections, 3 locales, pharmacy switch, inventory writeback, lab/clinic consent and cancellation, reporting, refund, disconnect, conditional pharmacy enquiry and safety block.');
}finally{await browser.close();}
