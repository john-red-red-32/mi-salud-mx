import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.AGENDA_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true});
await mkdir('agenda-screenshots',{recursive:true});
const label=process.env.AGENDA_URL?'hosted':'local';
try{
 for(const width of [390,768,1280,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'#/appointments');await page.locator('.ag-columns').waitFor();
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+width);
  await fit();
  assert.equal(await page.locator('.shared-pharmacy-header .shop-pharmacy').count(),1);
  assert.equal(await page.locator('.topbar .mi-top-title,.sidebar-wordmark .pharmacy-demo-contact,.sidebar-wordmark .pharmacy-shell-brand small').count(),0);
  assert.equal(await page.locator('.sidebar-wordmark .demo-switch').count(),1);
  const palette=await page.evaluate(()=>{const card=s=>document.querySelector('.agenda-screen '+s);const color=n=>getComputedStyle(n).backgroundColor;const bg=['.agenda-next','.agenda-calendar','.agenda-notices','.agenda-stock'].map(s=>color(card(s)));const intro=card('.agenda-intro'),columns=card('.ag-columns'),screen=document.querySelector('.agenda-screen');return {bg,intro:color(intro),calButton:color(card('.calendar-day[aria-pressed=true]')),nextButton:color(card('.agenda-next .button:not(.secondary)')),heroButton:color(intro.querySelector('.button:not(.secondary)')),introWidth:intro.getBoundingClientRect().width,columnsWidth:columns.getBoundingClientRect().width,screenWidth:screen.getBoundingClientRect().width};});
  assert.equal(new Set(palette.bg).size,4,'four distinct pastel module backgrounds');assert.equal(palette.intro,palette.bg[1]);assert.notEqual(palette.calButton,palette.nextButton);assert.equal(palette.calButton,palette.heroButton);assert.ok(Math.abs(palette.introWidth-palette.columnsWidth)<=2&&Math.abs(palette.columnsWidth-palette.screenWidth)<=2,'full width agenda alignment');
  const columns=await page.locator('.ag-columns').evaluate(n=>{const [l,r]=n.children;const a=l.getBoundingClientRect(),b=r.getBoundingClientRect();return {sideBySide:Math.abs(a.y-b.y)<2,leftGap:l.children[1].getBoundingClientRect().top-l.children[0].getBoundingClientRect().bottom,rightGap:r.children[1].getBoundingClientRect().top-r.children[0].getBoundingClientRect().bottom,layout:[...l.children,...r.children].map(c=>({name:c.className,height:Math.round(c.getBoundingClientRect().height)}))}});
  assert.equal(columns.sideBySide,width>=1280);assert.ok(columns.leftGap>=0&&columns.leftGap<=16);assert.ok(columns.rightGap>=0&&columns.rightGap<=16);
  assert.equal(await page.locator('.agenda-stock input,.agenda-stock select,.agenda-notices input').count(),0);
  assert.ok(await page.locator('.ag-notice-copy h3').first().innerText()!=='Citas');
  assert.equal(await page.locator('.ag-stock-row progress').count(),1);
  await page.screenshot({path:'agenda-screenshots/'+label+'-'+width+'-es-MX.png',fullPage:true});
  const close=async()=>{const dlg=page.locator('dialog[open]').last();const b=dlg.locator('.mi-popup-close');await b.waitFor();assert.ok(await b.isVisible());await dlg.evaluate(d=>d.scrollTop=d.scrollHeight);await page.waitForTimeout(100);const box=await b.boundingBox(),rect=await dlg.boundingBox();assert.ok(box&&rect&&box.y>=rect.y-1&&box.y+box.height<=rect.y+rect.height+1&&box.x>rect.x+rect.width/2,'sticky top right');await b.click();await dlg.waitFor({state:'detached'});};
  await page.getByRole('button',{name:'Gestionar existencias',exact:true}).click();await page.locator('dialog[open]').getByLabel('Cantidad registrada').waitFor();await page.screenshot({path:'agenda-screenshots/'+label+'-'+width+'-stock.png',fullPage:false});await close();
  await page.getByRole('button',{name:'Preferencias',exact:true}).click();await page.locator('dialog[open]').getByRole('checkbox').first().waitFor();await page.screenshot({path:'agenda-screenshots/'+label+'-'+width+'-settings.png',fullPage:false});await close();
  await page.getByRole('button',{name:'Semana',exact:true}).click();assert.equal(await page.locator('.calendar-day').count(),7);await page.getByRole('button',{name:'Mes',exact:true}).click();
  await page.getByRole('button',{name:'Preparar mi consulta',exact:true}).first().click();await page.getByRole('dialog').getByText('11.2 g/dL',{exact:false}).first().waitFor();await close();
  await page.getByRole('button',{name:'Gestionar existencias',exact:true}).click();await page.getByLabel('Avisar días antes (vacío: desactivar)').fill('6');await page.getByRole('button',{name:'Guardar aviso de reposición'}).click();await page.getByRole('dialog').waitFor({state:'detached'});await page.getByRole('heading',{name:/Reposición de Warfarina/}).waitFor();
  await page.getByRole('button',{name:'Gestionar existencias',exact:true}).click();await page.getByLabel('Cantidad registrada').fill('30');await page.getByRole('button',{name:'Registrar reposición'}).click();await page.getByText('30 días',{exact:true}).waitFor();await page.reload();await page.getByText('30 días',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Preferencias',exact:true}).click();await page.getByRole('dialog').getByLabel('Citas',{exact:true}).uncheck();await page.getByRole('button',{name:'Guardar preferencias'}).click();await page.getByRole('dialog').waitFor({state:'detached'});await page.locator('.ag-status').filter({hasText:'Desactivado'}).first().waitFor();
  for(const [locale,manage,settings,quantity,heading] of [['en-GB','Manage stock','Settings','Recorded quantity','Notification centre'],['fr-FR','Gérer le stock','Préférences','Quantité enregistrée','Centre de notifications']]){
   await page.evaluate(l=>{localStorage.setItem('mi-salud-locale-v1',l);const raw=localStorage.getItem('mi-salud-demo-v1');if(raw){const d=JSON.parse(raw);d.patient.locale=l;localStorage.setItem('mi-salud-demo-v1',JSON.stringify(d));}},locale);await page.reload();
   await page.getByRole('heading',{name:heading,exact:true}).waitFor();await fit();await page.screenshot({path:'agenda-screenshots/'+label+'-'+width+'-'+locale+'.png',fullPage:true});
   await page.getByRole('button',{name:manage,exact:true}).click();await page.getByRole('dialog').getByLabel(quantity,{exact:true}).waitFor();await close();
   await page.getByRole('button',{name:settings,exact:true}).click();await close();
  }
  // All pages reuse the storefront's brand typography at this viewport.
  const readBrand=async route=>{await page.evaluate(r=>location.hash='/'+r,route);const brand=page.locator('main[data-route="'+route+'"] .shop-brand-name');await brand.waitFor();return brand.evaluate(n=>{const s=getComputedStyle(n),r=n.closest('.shop-pharmacy').getBoundingClientRect();return {font:[s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.letterSpacing,s.color],x:r.x,y:r.y};});};
  const storeBrand=await readBrand('commercial');
  for(const route of ['home','voice','medications','appointments','labs','records','wearable','profile']){const brand=await readBrand(route);assert.deepEqual(brand.font,storeBrand.font,'shared pharmacy title typography '+route+' '+width);assert.ok(Math.abs(brand.x-storeBrand.x)<=2&&Math.abs(brand.y-storeBrand.y)<=2,'shared pharmacy header anchor '+route+' '+width+' '+JSON.stringify({brand,storeBrand}));}
  const gaps=await page.locator('.pp-grid').evaluate(n=>Array.from(n.children).map(c=>Array.from(c.children).slice(1).map((card,i)=>card.getBoundingClientRect().top-c.children[i].getBoundingClientRect().bottom)));
  assert.equal(await page.locator('.pp-grid>.pp-column>.pp-card').count(),9);
  assert.ok(gaps.every(col=>col.every(g=>g>=0&&g<=14)),'independent profile stacking '+JSON.stringify(gaps));
  await fit();await page.screenshot({path:'agenda-screenshots/'+label+'-'+width+'-profile.png',fullPage:true});
  if(width===390){
   await page.evaluate(()=>{localStorage.setItem('mi-salud-locale-v1','en-GB');const raw=JSON.parse(localStorage.getItem('mi-salud-demo-v1'));raw.patient.locale='en-GB';localStorage.setItem('mi-salud-demo-v1',JSON.stringify(raw));location.hash='/wearable';});await page.reload();
   await page.getByRole('heading',{name:'My daily health',exact:true}).waitFor();
   await page.getByRole('button',{name:'+ Record measurement',exact:true}).click();const dlg=page.locator('dialog[open]');await dlg.getByLabel('Weight (kg)',{exact:true}).fill('70.2');assert.equal(await dlg.locator('.daily-extra').evaluate(n=>n.open),false);assert.equal(await dlg.getByLabel('Height (cm, optional)',{exact:true}).isVisible(),false);assert.equal(await dlg.getByLabel('Time (optional)',{exact:true}).isVisible(),false);await dlg.getByRole('radio',{name:'No',exact:true}).check();await dlg.locator('.daily-extra summary').click();await dlg.getByLabel('Time (optional)',{exact:true}).fill('07:45');await dlg.getByRole('button',{name:'Save',exact:true}).click();await dlg.waitFor({state:'detached'});
   await page.locator('.daily-measurement .wd-value').filter({hasText:'70.2'}).waitFor();await page.reload();await page.locator('.daily-measurement .wd-value').filter({hasText:'70.2'}).waitFor();await page.getByRole('button',{name:'View history',exact:true}).click();await dlg.getByText(/07:45.*Not fasted/).waitFor();await dlg.locator('.mi-popup-close').click();
   await page.getByRole('button',{name:'+ Record measurement',exact:true}).click();await dlg.getByLabel('Weight (kg)',{exact:true}).fill('70.5');await dlg.getByRole('radio',{name:'Yes',exact:true}).check();await dlg.getByRole('button',{name:'Save',exact:true}).click();await dlg.waitFor({state:'detached'});await page.locator('.daily-measurement .wd-value').filter({hasText:'70.5'}).waitFor();assert.ok(await page.locator('.daily-measures').getByText('168 cm',{exact:true}).isVisible());
   await page.getByRole('button',{name:'+ Add check-in',exact:true}).click();await dlg.getByLabel('Mood',{exact:true}).selectOption('good');await dlg.getByLabel('Energy',{exact:true}).selectOption('okay');await dlg.getByRole('button',{name:'Save',exact:true}).click();await dlg.waitFor({state:'detached'});await page.locator('.daily-last-check').getByText(/Mood: Good.*Energy: Okay/).waitFor();await fit();
   await page.evaluate(()=>{const key='mi-salud-demo-v1',data=JSON.parse(localStorage.getItem(key));data.dailyMeasurements=[];localStorage.setItem(key,JSON.stringify(data));});await page.reload();await page.getByRole('button',{name:'+ Record measurement',exact:true}).click();const firstHeight=dlg.getByLabel('Height (cm)',{exact:true});assert.ok(await firstHeight.isVisible());assert.equal(await firstHeight.evaluate(n=>n.required),true);await firstHeight.fill('167');await dlg.getByLabel('Weight (kg)',{exact:true}).fill('68');await dlg.getByRole('button',{name:'Save',exact:true}).click();await dlg.waitFor({state:'detached'});await page.getByRole('button',{name:'+ Record measurement',exact:true}).click();assert.equal(await dlg.getByLabel('Height (cm, optional)',{exact:true}).isVisible(),false);await dlg.locator('.mi-popup-close').click();
  }
  assert.deepEqual(errors,[]);console.log('PASS '+label+' '+width+'px: '+JSON.stringify(columns));await page.close();
 }
}finally{await browser.close();}
