import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const label=base.includes('pages.dev')?'hosted':'local';
await mkdir('language-screenshots',{recursive:true});const browser=await chromium.launch({headless:true});
const names={
 'es-MX':['Hola, Mariana.','Mis medicamentos','Mis análisis','Mi expediente','Mis citas','Mi actividad y sueño','Investigación','Habla con Mi Salud','Farmacias y servicios','Mi perfil'],
 'en-GB':['Hello, Mariana.','My medications','My blood tests','My medical file','My appointments','My activity and sleep','Research','Talk to Mi Salud','Pharmacies and services','My profile'],
 'fr-FR':['Bonjour Mariana.','Mes médicaments','Mes analyses sanguines','Mon dossier médical','Mes rendez-vous','Mon activité et mon sommeil','Recherche','Parler à Mi Salud','Pharmacies et services','Mon profil']
};
const taglines={'es-MX':'Mantén el control de tu salud.','en-GB':'Stay in control of your health.','fr-FR':'Gardez le contrôle de votre santé.'};
const routes=['home','medications','labs','records','appointments','wearable','research','voice','commercial','profile'];
try{for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:844},locale:'fr-FR'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const go=async id=>{await page.goto(base+'#/'+id);await page.locator('main[data-route="'+id+'"]').waitFor();};
 const select=async l=>{if(width===390&&!(await page.locator('.sidebar').evaluate(n=>n.classList.contains('open'))))await page.locator('.menu').click();await page.locator('.mi-language select').selectOption(l);if(width===390)await page.locator('.menu').click();await page.waitForFunction(x=>document.documentElement.lang===x,l);};
 const fit=async name=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+name+' '+width);
 await go('home');assert.equal(await page.locator('html').getAttribute('lang'),'es-MX');
 const storage=await page.evaluate(()=>localStorage.getItem('mi-salud-demo-v1'));
 for(const [lang,labels] of Object.entries(names)){
  await select(lang);
  for(let i=0;i<routes.length;i++){await go(routes[i]);await page.locator('main h1').first().waitFor();await page.waitForFunction(n=>document.querySelector('main h1')?.textContent===n,labels[i]);await fit(lang+' '+routes[i]);if(i===0){assert.equal(await page.locator('.dash-welcome h1 + .dash-tagline').textContent(),taglines[lang]);assert.equal(await page.locator('.sidebar-wordmark small').textContent(),taglines[lang]);assert.equal(await page.title(),'Mi Salud — '+taglines[lang]);assert.equal(await page.locator('.sidebar-wordmark').evaluate(n=>n.firstChild.textContent),'Mi Salud');}if(['home','appointments','labs','records','commercial','voice'].includes(routes[i]))await page.screenshot({path:'language-screenshots/'+label+'-'+width+'-'+lang+'-'+routes[i]+'.png',fullPage:false});
   if(lang!=='es-MX'){const snippets=await page.locator('main').evaluate(n=>Array.from(n.querySelectorAll('h2,h3,p,button,summary,label,option')).filter(x=>x.getClientRects().length&&/[áéíóúñ¿¡]/i.test(x.textContent||'')&&/\b(?:tus|tu|los|las|del|para|datos|resultados|registrado|cita|consulta|simulado|medicamento|información|sin|con|desde|próxima|muestra)\b/i.test(x.textContent||'')).map(x=>x.textContent?.trim()).filter(x=>x&&x.length<230));if(snippets.length)console.log('LANGUAGE AUDIT '+lang+' '+routes[i]+': '+JSON.stringify([...new Set(snippets)].slice(0,20)));}
  }
  await go('labs');const current=page.locator('.lab-row').first();await current.click();const dialog=page.locator('dialog[open]').last();await dialog.waitFor();const text=await dialog.innerText();assert.ok(text.includes('g/dL'));const heading=await dialog.locator('h2').textContent();assert.equal(heading,lang==='fr-FR'?'Hémoglobine':lang==='en-GB'?'Haemoglobin':'Hemoglobina');const before=await page.evaluate(()=>location.hash);await page.evaluate(async l=>{const module=await import('/src/i18n.js');module.setLocale(l);},lang==='en-GB'?'fr-FR':'en-GB');assert.equal(await page.evaluate(()=>location.hash),before);assert.ok(await dialog.isVisible());await dialog.locator('button').last().click();await select(lang);
  await page.reload();await page.waitForFunction(x=>document.documentElement.lang===x,lang);assert.equal(await page.locator('.mi-language select').inputValue(),lang);
 }
 assert.equal(await page.evaluate(()=>localStorage.getItem('mi-salud-demo-v1')),storage);
 // Clinical flow in English and French, without ever changing the clinical record.
 for(const lang of ['en-GB','fr-FR']){await select(lang);await go('home');await page.locator('.dash-actions button').first().click();await page.getByRole('button',{name:lang==='en-GB'?'Use demonstration sample':"Utiliser l'échantillon de démonstration"}).click();await page.getByRole('button',{name:lang==='en-GB'?'Analyse medication':'Analyser le médicament'}).click();await page.locator('.ms-confirm input').check();await page.getByRole('button',{name:lang==='en-GB'?'Review safety':'Vérifier la sécurité'}).click();const warning=page.locator('.ms-alert[data-tone=warning]').first();await warning.waitFor();assert.match(await warning.innerText(),lang==='en-GB'?/may increase the risk of bleeding/:/peut augmenter le risque de saignement/);assert.match(await warning.locator('a').first().getAttribute('href'),/4b75bd6f-5455-4237-991c-eacc0fdcf709/);await fit(lang+' scanner');}
 assert.deepEqual(errors,[]);console.log('PASS languages '+label+' '+width+'px: Spanish default, three locales, all patient routes, preserved page/modal/storage, persistence, verified safety and no overflow.');await page.close();
}}finally{await browser.close();}
