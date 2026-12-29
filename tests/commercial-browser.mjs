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
  await go('commercial');await page.getByRole('heading',{name:'Próximas reposiciones'}).waitFor();await fit();assert.equal(await page.locator('[data-catalogue-id]').count(),12);await page.getByRole('button',{name:'Ver más productos',exact:true}).click();assert.equal(await page.locator('[data-catalogue-id]').count(),24);await page.getByRole('combobox',{name:'Categoría',exact:true}).selectOption('medicine');assert.equal(await page.locator('[data-catalogue-id]').count(),6);await page.getByRole('searchbox',{name:'Buscar productos'}).fill('Ozempic');await page.getByRole('button',{name:'Ver producto',exact:true}).click();assert.equal(await page.getByRole('dialog').getByRole('button',{name:'Simular solicitud de recogida'}).count(),0);await close();await page.getByRole('combobox',{name:'Categoría',exact:true}).selectOption('all');await page.getByRole('searchbox',{name:'Buscar productos'}).fill('Luminous 630');await page.getByRole('button',{name:'Ver producto',exact:true}).click();await page.getByRole('dialog').getByText('Disponibles a menos de 3 km: 5',{exact:true}).waitFor();await page.getByRole('dialog').getByRole('button',{name:'Simular solicitud de recogida'}).click();await page.getByRole('dialog').getByText(/No se ha enviado ni reservado/).waitFor();await close();await page.getByRole('searchbox',{name:'Buscar productos'}).fill('');
  assert.equal(await page.locator('.pharmacy-preferred .pharmacy-refill').count(),0);
  assert.equal(await page.locator('.pharmacy-service').count(),2);
  assert.equal(await page.locator('.pharmacy-refill progress').count(),0);
  assert.equal(await page.getByRole('button',{name:'Consultar disponibilidad',exact:true}).isDisabled(),true);
  assert.ok(await page.locator('.pharmacy-preferred').evaluate(n=>getComputedStyle(n).borderTopWidth==='0px'));
  assert.ok(await page.locator('.pharmacy-refill h3').evaluate(n=>!getComputedStyle(n).fontFamily.startsWith('Georgia')));
  assert.ok(await page.locator('.pharmacy-service').first().evaluate(n=>Math.abs(n.getBoundingClientRect().top-n.nextElementSibling.getBoundingClientRect().top)<2));
  await page.evaluate(()=>document.fonts.ready);
  const geometry=await page.evaluate(()=>{
   const rect=n=>n.getBoundingClientRect(),css=n=>getComputedStyle(n),errors=[];
   const fail=(condition,message)=>{if(!condition)errors.push(message);};
   for(const row of document.querySelectorAll('.pharmacy-identity,.pharmacy-med-header,.pharmacy-service')){
    const chip=row.querySelector(':scope > .mi-icon-chip'),copy=row.querySelector(':scope > .pharmacy-identity-copy,:scope > .pharmacy-med-name,:scope > .pharmacy-service-title');
    if(!chip||!copy)continue;const i=rect(chip),t=rect(copy),s=rect(chip.querySelector('svg'));
    fail(i.right+5<=t.left,'icon overlaps title: '+row.className);
    fail(i.width<=36&&i.height<=36&&s.width<=20&&s.height<=20,'oversized icon: '+row.className);
    fail(s.left>=i.left&&s.right<=i.right&&s.top>=i.top&&s.bottom<=i.bottom,'svg outside chip: '+row.className);
   }
   for(const card of document.querySelectorAll('.pharmacy-preferred,.pharmacy-refill,.pharmacy-service')){
    const a=rect(card);fail(parseFloat(css(card).paddingLeft)>=10,'card padding too small');
    for(const child of card.children){const b=rect(child);fail(b.left>=a.left-1&&b.right<=a.right+1,'card content overflow '+child.className);}
   }
   const buttons=[...document.querySelectorAll('.pharmacy-actions>.button,.pharmacy-change')];
   for(const b of buttons){const s=css(b);fail(parseFloat(s.paddingLeft)>=14&&parseFloat(s.paddingRight)>=14,'tight button padding');fail(rect(b).height>=44,'short button');}
   for(const row of document.querySelectorAll('.pharmacy-actions')){const bs=[...row.children];for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=rect(bs[i]),b=rect(bs[j]);fail(a.right+9<=b.left||b.right+9<=a.left||a.bottom+9<=b.top||b.bottom+9<=a.top,'buttons crowded or overlapping');}}
   return errors;
  });assert.deepEqual(geometry,[]);
  await shot('es-default');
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
  await go('commercial');for(const [locale,heading,action] of [['en-GB','Upcoming refills','Change'],['fr-FR','Renouvellements à venir','Modifier']]){if(!(await page.locator('.mi-language select').isVisible()))await page.locator('.menu').click();await page.locator('.mi-language select').selectOption(locale);await page.getByRole('heading',{name:heading}).waitFor();if(width===390&&await page.locator('.mi-language select').isVisible())await page.locator('.menu').click();await page.getByRole('button',{name:action,exact:true}).waitFor();await fit();await shot(locale);}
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
 await page.reload();await page.locator('.pharmacy-redesign').waitFor();const avail=page.getByRole('button',{name:'Consultar disponibilidad',exact:true});assert.equal(await avail.isEnabled(),true);
 await avail.click();await page.getByRole('button',{name:'Revisar y confirmar',exact:true}).click();const dialog=page.getByRole('dialog');const confirm=dialog.getByRole('button',{name:'Confirmar y consultar (simulación)'});assert.equal(await confirm.isDisabled(),true);await dialog.getByLabel('Consulta de disponibilidad',{exact:true}).check();assert.equal(await confirm.isDisabled(),true);await dialog.getByLabel('Principio activo, concentración y unidad',{exact:true}).check();assert.equal(await confirm.isEnabled(),true);await confirm.click();await page.getByText(/Disponibilidad simulada; sujeta/).waitFor();
 await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('mi-salud-demo-v1'));d.medications.push({id:'ibu-test',patientId:d.patient.id,name:'Ibuprofeno',status:'active',ingredients:[{name:'ibuprofeno',strength:400,unit:'mg',confirmedAt:'2026-12-10'}]});d.scannerV1=[{id:'ibu-test',brand:'Ibuprofeno',generic:'ibuprofeno',form:'Tabletas',confirmed:true,treatmentStatus:'taking'}];localStorage.setItem('mi-salud-demo-v1',JSON.stringify(d));});
 await page.reload();await page.locator('.pharmacy-redesign').waitFor();assert.equal(await page.locator('[data-medication-id=warfarin]').getByRole('button',{name:'Consultar disponibilidad'}).isDisabled(),true);assert.equal(await page.getByText(/Disponibilidad simulada; sujeta/).count(),0);await page.getByText(/Hay alertas de seguridad por revisar/).first().waitFor();
 await page.screenshot({path:'pharmacy-screenshots/local-390-safety-block.png',fullPage:true});await page.close();}
 console.log('PASS pharmacy: responsive sibling sections, 3 locales, pharmacy switch, inventory writeback, lab/clinic consent and cancellation, reporting, refund, disconnect, conditional pharmacy enquiry and safety block.');
}finally{await browser.close();}
