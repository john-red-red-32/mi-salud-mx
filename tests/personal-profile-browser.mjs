import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
const base=process.env.PROFILE_URL||'http://127.0.0.1:4173/';
await mkdir('profile-previews',{recursive:true});
try{
 for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const go=async route=>{await page.goto(base+'#/'+route);await page.locator('main[data-route="'+route+'"]').waitFor();};
  const section=(title)=>page.locator('.pp-card').filter({has:page.getByRole('heading',{name:title,exact:true})});
  const edit=async title=>{await section(title).getByRole('button',{name:new RegExp('^(Editar|Añadir información) · '+title+'$')}).click();await page.getByRole('dialog').waitFor();};
  const d=()=>page.getByRole('dialog');
  const fill=(name,value)=>d().getByLabel(name,{exact:true}).fill(value);
  const save=async(label='Guardar')=>{await d().getByRole('button',{name:label,exact:true}).click();await d().waitFor({state:'detached'});};
  const content=async title=>section(title).innerText();
  const overflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow');
  await go('profile');await page.locator('.pp-hero').waitFor();await overflow();assert.equal(await page.locator('main input').count(),0,'profile must use summary rows');assert.equal(await page.locator('.pp-grid>.pp-card').count(),8);assert.match(await page.locator('.pp-card h2').first().evaluate(e=>getComputedStyle(e).fontFamily),/Inter|sans-serif/i);
  await page.screenshot({path:'profile-previews/'+viewport.width+'-initial.png',fullPage:true});
  await edit('Datos personales');await fill('Nombre(s)','Mariana Luz');await fill('Apellidos','Demostración');await fill('Nombre preferido','Mari');await fill('Fecha de nacimiento','1990-12-11');await fill('Pronombres (opcional)','ella');await save();
  assert.match(await page.locator('.pp-hero').innerText(),/Mari/);assert.match(await content('Datos personales'),/Mariana Luz/);await go('home');assert.match(await page.locator('.dash-welcome').innerText(),/Hola, Mari/);assert.match(await page.locator('.patient-identity').innerText(),/Mari/);
  await go('profile');await edit('Datos de contacto');await fill('Teléfono móvil','33 1234 5678');await fill('Teléfono fijo (opcional)','+44 20 7946 0958');await fill('Correo electrónico','mariana@example.invalid');await d().getByLabel('Uso este número móvil para WhatsApp').check();await save();assert.match(await content('Datos de contacto'),/\+523312345678/);
  await edit('Dirección de entrega');for(const [name,value] of Object.entries({'Nombre del destinatario':'Mariana Demo','Calle':'Calle Ficticia','Número exterior':'123','Número interior':'4','Colonia':'Colonia Muestra','Código postal':'00000','Municipio o alcaldía':'Municipio Demo','Ciudad o localidad':'Ciudad Demo','Estado o región':'Jalisco'}))await fill(name,value);await save();assert.match(await content('Dirección de entrega'),/Calle Ficticia/);assert.match(await content('Datos de facturación'),/Calle Ficticia/);
  await edit('Datos de facturación');await d().getByLabel('Usar mi dirección de entrega').uncheck();for(const [name,value] of Object.entries({'Nombre del destinatario':'Demo','Calle':'Example Road','Ciudad o localidad':'London','País (código ISO, MX para México)':'GB','Código postal':'SW1A 1AA'}))await fill(name,value);await d().locator('summary').click();await fill('Nombre o razón social','Demo Fiscal');await fill('RFC','XAXX010101000');await fill('Código postal fiscal','00000');await save();assert.match(await content('Datos de facturación'),/Example Road/);assert.match(await content('Dirección de entrega'),/Calle Ficticia/);
  await edit('Datos de facturación');await d().getByLabel('Usar mi dirección de entrega').check();await save();assert.match(await content('Datos de facturación'),/Calle Ficticia/);
  await section('Contacto de emergencia').getByRole('button',{name:'Añadir información',exact:true}).click();await fill('Nombre completo','Contacto Ficticio');await fill('Parentesco o relación','Amistad');await fill('Teléfono móvil','+1 202 555 0100');await save();assert.match(await content('Contacto de emergencia'),/Contacto Ficticio/);
  await section('Contacto de emergencia').getByRole('button',{name:'Editar',exact:true}).click();await fill('Nombre completo','Contacto Editado');await save();assert.match(await content('Contacto de emergencia'),/Contacto Editado/);
  await section('Contacto de emergencia').getByRole('button',{name:'Eliminar',exact:true}).click();await save();assert.doesNotMatch(await content('Contacto de emergencia'),/Contacto Editado/);
  await edit('Mis preferencias');await d().getByLabel('Recordatorios de medicamentos',{exact:true}).uncheck();await d().getByLabel('Novedades de investigación',{exact:true}).uncheck();await d().getByLabel('Idioma',{exact:true}).selectOption('en-GB');await save();await page.getByRole('heading',{name:'Personal details',exact:true}).waitFor();await overflow();
  await page.reload();await page.getByRole('heading',{name:'Personal details',exact:true}).waitFor();assert.match(await content('Contact details'),/mariana@example.invalid/);assert.match(await content('My preferences'),/Disabled/);
  await section('My preferences').getByRole('button',{name:'Edit · My preferences',exact:true}).click();await d().getByLabel('Language',{exact:true}).selectOption('fr-FR');await save('Save');await page.getByRole('heading',{name:'Informations personnelles',exact:true}).waitFor();await overflow();
  await page.screenshot({path:'profile-previews/'+viewport.width+'-french.png',fullPage:true});
  await section('Mes préférences').getByRole('button',{name:'Modifier · Mes préférences',exact:true}).click();await d().getByLabel('Langue',{exact:true}).selectOption('es-MX');await save('Enregistrer');await page.getByRole('heading',{name:'Datos personales',exact:true}).waitFor();
  await page.reload();await page.locator('.pp-hero').waitFor();assert.match(await content('Datos personales'),/Mariana Luz/);assert.match(await content('Dirección de entrega'),/Calle Ficticia/);await overflow();
  for(const route of ['medications','records','voice','commercial','appointments']){await go(route);assert(await page.locator('main').isVisible());await overflow();}
  await go('profile');await page.screenshot({path:'profile-previews/'+viewport.width+'-complete.png',fullPage:true});await page.getByRole('button',{name:'Restablecer demostración',exact:true}).click();await d().getByRole('button',{name:'Restablecer',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.pp-hero h2')?.textContent==='Mariana');assert.doesNotMatch(await content('Dirección de entrega'),/Calle Ficticia/);assert.deepEqual(errors,[]);
  console.log('PASS '+base+' '+viewport.width+'x'+viewport.height+': personal details, contact, MX/international billing, emergency CRUD, ES/EN/FR, reload, dashboard/sidebar, reset and related routes.');await context.close();
 }
}finally{await browser.close();}
