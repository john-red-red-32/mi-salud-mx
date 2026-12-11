import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.DESKATHON_URL||'http://127.0.0.1:4173/';
const label=base.includes('pages.dev')?'hosted':'local';
const routes={home:['home','#E3EDE5'],medications:['medications','#F2E9D7'],labs:['labs','#E3EDE5'],records:['records','#EEE7DE'],appointments:['appointments','#E5EDF5'],wearable:['wearable','#E2EEEE'],research:['research','#EDE6F2'],voice:['voice','#E3EDE5'],commercial:['commercial','#F2E9D7'],profile:['profile','#E3EDE5'],partnerDemo:['commercial','#F2E9D7']};
const contrast=(a,b)=>{const lum=x=>{const c=x.replace('#','').match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};const l=[lum(a),lum(b)].sort((x,y)=>y-x);return (l[0]+.05)/(l[1]+.05)};
for(const [bg,ink] of [['#E3EDE5','#375B49'],['#E5EDF5','#405D79'],['#F2E9D7','#795A2B'],['#EDE6F2','#635174'],['#E2EEEE','#365F62'],['#EEE7DE','#685744'],['#F7F5EE','#294C3D'],['#32634F','#FFFFFF'],['#FFF0D9','#784813'],['#F9E5E2','#852F2B']])assert.ok(contrast(bg,ink)>=4.5,bg+' '+ink+' contrast');
await mkdir('design-system-screenshots',{recursive:true});const browser=await chromium.launch({headless:true});
try{for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
 const go=async route=>{await page.goto(base+'#/'+route);await page.locator('main[data-route="'+route+'"]').waitFor();};
 const close=async()=>page.locator('dialog[open]').last().getByRole('button',{name:'Cerrar',exact:true}).click();
 const fit=async route=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+route+' '+width);
 for(const [route,[category,hex]] of Object.entries(routes)){
  await go(route);await fit(route);
  const t=await page.locator('main').evaluate(n=>({category:n.dataset.category,bg:getComputedStyle(n).getPropertyValue('--category-bg').trim(),ink:getComputedStyle(document.documentElement).getPropertyValue('--mi-ink').trim()}));
  assert.equal(t.category,category);assert.equal(t.bg.toUpperCase(),hex);assert.equal(t.ink.toUpperCase(),'#294C3D');
  assert.equal(await page.locator('header .mi-header-actions button').count(),3);
  assert.equal(await page.locator('header .mi-header-actions button svg').count(),3);
  if(route==='home'){
    const v=await page.locator('.consult-launch h2').evaluate(n=>({family:getComputedStyle(n).fontFamily,size:parseFloat(getComputedStyle(n).fontSize)}));assert.ok(v.family.includes('system-ui')&&v.size<=16,'compact consultation card title');
    assert.equal(await page.locator('.dash-welcome').evaluate(n=>getComputedStyle(n).borderTopWidth),'0px');
    assert.equal(await page.locator('html').getAttribute('translate'),'no');
  }
  if(route==='medications'){
    assert.equal(await page.getByRole('heading',{name:'Mis medicamentos',exact:true}).count(),1);
    assert.equal(await page.locator('.ms-shell input[type=search]').count(),0);
    assert.equal(await page.locator('.ms-shell').evaluate(n=>getComputedStyle(n).boxShadow),'none');
    assert.equal(await page.locator('.ms-add-card').count(),2);
  }
  if(route==='records'){assert.ok(await page.getByText('Más filtros',{exact:true}).isVisible());assert.ok(await page.getByText('Más opciones',{exact:true}).first().isVisible());}
  if(route==='research'){assert.ok(await page.getByText('Filtros de investigación',{exact:true}).isVisible());assert.ok(await page.getByText('Tus temas',{exact:true}).isVisible());}
  if(route==='wearable'){assert.ok(await page.getByText('Historial por noche',{exact:true}).isVisible());if(width===390)assert.equal(await page.locator('.metrics').first().evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),2);}
  if(route==='voice')assert.ok(await page.locator('.mi-voice-orb svg').isVisible());
  if(route==='profile')await page.waitForFunction(()=>document.querySelector('.mi-profile-portrait')?.naturalWidth>0);
  // Clinical values must use the shared sans data typeface, not editorial Georgia.
  for(const locator of await page.locator('.metric,.dash-value,.lab-big,.lab-statline strong,.lab-row-value').all()){
   const typography=await locator.evaluate(n=>({family:getComputedStyle(n).fontFamily,nums:getComputedStyle(n).fontVariantNumeric}));
   assert.ok(typography.family.includes('system-ui')&&!typography.family.includes('Georgia'),'clinical data typeface '+route);
   assert.ok(typography.nums.includes('tabular-nums'),'aligned clinical numerals '+route);
  }
  await page.screenshot({path:'design-system-screenshots/'+label+'-'+width+'-'+route+'.png',fullPage:false});
 }
 await go('home');await page.getByRole('button',{name:'Buscar sección',exact:true}).click();await page.getByRole('searchbox',{name:'Buscar sección'}).fill('analisis');await page.getByRole('dialog').getByRole('button',{name:'Mis análisis',exact:true}).click();await page.locator('main[data-route="labs"]').waitFor();
 await page.getByRole('button',{name:'Acciones rápidas',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Agregar un documento',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmar y guardar',exact:true}).waitFor();await close();
 await page.getByRole('button',{name:'Acciones rápidas',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Organizar una cita',exact:true}).click();await page.getByRole('dialog').waitFor();await close();
 await page.getByRole('button',{name:'Centro de avisos',exact:true}).click();await page.locator('[data-action="notifications"]').waitFor();
 await go('home');await page.getByRole('button',{name:'Acciones rápidas',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Escanear un medicamento',exact:true}).click();await page.getByRole('button',{name:'Usar muestra de demostración'}).click();await page.getByRole('button',{name:'Analizar medicamento'}).click();await page.locator('#ms-confirm').check();await page.getByRole('button',{name:'Revisar seguridad'}).click();await page.locator('.ms-alert[data-tone="warning"]').first().waitFor();await fit('scanner');assert.equal(await page.locator('.ms-result').evaluate(n=>getComputedStyle(n).borderTopWidth),'0px');assert.equal(await page.locator('.ms-alert[data-tone=warning]').first().evaluate(n=>getComputedStyle(n).borderLeftWidth),'0px');await page.screenshot({path:'design-system-screenshots/'+label+'-'+width+'-clinical-warning.png',fullPage:true});
 assert.deepEqual(errors,[]);console.log('PASS design '+label+' '+width+'px: 11 routes, exact category tokens, contrast, icons, disclosures, profile, header actions and clinical warning.');await page.close();
}}finally{await browser.close();}
