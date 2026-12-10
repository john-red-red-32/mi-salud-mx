import { medicationCore as C } from './core.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='secondary')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
const labels={interaction:'Interacción documentada',contraindication:'Contraindicación',precaution:'Precaución',insufficient:'Información insuficiente'};
export function mountMedicationScanner(root,{storage=localStorage,patientId='mariana-demo',conditions=[],recognitionAdapter=C.demoAdapter,safetyAdapter,onExplain,onChange,previewOnly=false}={}){
 const store=C.store(storage,patientId);
 let view='list',draft=C.empty(),checked=false,result=null,photo=null,photoURL='',demo=false,controller,stream,epoch=0,error='',filter='active',search='',busy=false,disposed=false;
 const shell=el('section',undefined,'ms-shell');root.append(shell);
 const revoke=()=>{if(photoURL&&!demo)URL.revokeObjectURL(photoURL);photoURL='';photo=null;demo=false};
 const stop=()=>{controller?.abort();stream?.getTracks().forEach(t=>t.stop());stream=null;epoch++;busy=false};
 const reset=()=>{stop();revoke();draft=C.empty();checked=false;result=null;error=''};
 function go(v){reset();view=v;render()}
 const notify=()=>{try{onChange?.(store.load())}catch{}};
 function fail(e){error=e?.message||'Ocurrió un error.';render()}
 function field(parent,label,k,type='text'){
  const wrap=el('label',undefined,'ms-field');wrap.append(el('span',label));
  const input=el(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=draft[k]??'';
  if(['quantity','remaining','dailyUse'].includes(k))input.inputMode='decimal';
  input.addEventListener('input',()=>{draft[k]=input.value;invalidate(false)});wrap.append(input);parent.append(wrap);return input;
 }
 function invalidate(ingredient=true){result=null;epoch++;busy=false;const panel=shell.querySelector('.ms-result');if(panel)panel.replaceChildren();if(ingredient){checked=false;const cb=shell.querySelector('#ms-confirm');if(cb)cb.checked=false;}const sb=shell.querySelector('#ms-save');if(sb)sb.disabled=true;const check=shell.querySelector('#ms-check');if(check){check.disabled=!checked;check.textContent='Revisar seguridad'}}
 function list(){
  shell.append(el('p','TU SALUD, EN UN SOLO LUGAR.','ms-kicker'),el('h1','Mis medicamentos'),el('p','Organiza tus medicamentos y consulta tu información cuando la necesites.','ms-muted'));
  const actions=el('div',undefined,'ms-actions');actions.append(button('＋ Escanear medicamento',()=>go('scan'),'primary'),button('Agregar manualmente',()=>go('edit')));shell.append(actions);
  const searchEl=el('input');searchEl.type='search';searchEl.placeholder='Buscar medicamento';searchEl.setAttribute('aria-label','Buscar medicamento');searchEl.value=search;
  const filters=el('div',undefined,'ms-actions');for(const [id,label] of [['active','Actuales'],['archive','Historial'],['all','Todos']]){const b=button(label,()=>{filter=id;render()},filter===id?'selected':'secondary');b.setAttribute('aria-pressed',String(filter===id));filters.append(b)}
  const cards=el('div',undefined,'ms-cards');function draw(){cards.replaceChildren();let items=store.load().filter(x=>(filter==='all'||(filter==='archive'?x.archived:!x.archived))&&[x.brand,x.generic,...x.ingredients.map(i=>i.name)].join(' ').toLowerCase().includes(search.toLowerCase()));if(!items.length)cards.append(el('p','No hay medicamentos en esta vista.','ms-muted'));for(const d of items){const card=el('article',undefined,'ms-card');card.append(el('p',d.archived?'HISTÓRICO':'CONFIRMADO POR TI','ms-kicker'),el('h2',d.brand||d.generic||d.ingredients[0].name),el('p',d.ingredients.map(x=>x.name+' '+x.strength+' '+x.unit).join(' + ')));if(d.schedule)card.append(el('p','Horario registrado por ti: '+d.schedule,'ms-muted'));const date=C.refill(d);if(date)card.append(el('p','Reposición estimada: '+date,'ms-muted'));const a=el('div',undefined,'ms-actions');a.append(button('Editar',()=>{reset();draft=JSON.parse(JSON.stringify(d));view='edit';render()}));if(!d.archived)a.append(button('Archivar',()=>{try{store.archive(d.id);notify();render()}catch(e){fail(e)}}));card.append(a);cards.append(card)}}
  searchEl.addEventListener('input',()=>{search=searchEl.value;draw()});shell.append(searchEl,filters,cards);draw();
 }
 function setFile(f){if(!f)return;stop();revoke();const e=C.imageError(f);if(e){fail(Error(e));return}photo=f;photoURL=URL.createObjectURL(f);error='';render()}
 async function camera(){stop();const token=epoch;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('not supported');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(token!==epoch||disposed){s.getTracks().forEach(t=>t.stop());return}stream=s;render()}catch{if(token===epoch)fail(Error('No pudimos abrir la cámara. Revisa el permiso o sube una foto.'))}}
 function scan(){
  shell.append(el('p','PASO 1 DE 3 · CAPTURA','ms-kicker'),el('h1','Escanea tu medicamento'),el('p','Toma una foto clara donde se lean el nombre y la concentración.','ms-muted'));
  const preview=el('div',undefined,'ms-preview');shell.append(preview);
  if(stream){const v=el('video');v.autoplay=true;v.playsInline=true;v.muted=true;v.srcObject=stream;preview.append(v);preview.append(button('Tomar foto',()=>{if(!v.videoWidth)return fail(Error('La cámara aún no está lista.'));const cv=el('canvas');cv.width=v.videoWidth;cv.height=v.videoHeight;cv.getContext('2d').drawImage(v,0,0);const token=epoch;cv.toBlob(f=>{if(token===epoch&&f)setFile(f)},'image/jpeg',.9)},'primary'))}
  else if(photoURL){const img=el('img');img.src=photoURL;img.alt=demo?'Caja ficticia de ibuprofeno 400 mg':'Foto seleccionada';preview.append(img)}
  else{preview.append(el('span','▣','ms-camera-icon'),el('p','Coloca el empaque dentro del encuadre'))}
  const file=el('input');file.type='file';file.accept='image/*';file.setAttribute('aria-label','Subir una foto');file.addEventListener('change',()=>setFile(file.files?.[0]));
  const a=el('div',undefined,'ms-actions');if(!previewOnly)a.append(button(photoURL?'Retomar foto':'Abrir cámara',camera),button(photoURL?'Reemplazar foto':'Subir foto',()=>file.click()));a.append(button('Usar muestra de demostración',()=>{stop();revoke();demo=true;photoURL=new URL('./ibuprofeno-demo.svg',import.meta.url).href;error='';render()}));file.hidden=true;shell.append(file,a);
  if(previewOnly)shell.append(el('p','Esta vista pública usa únicamente el empaque ficticio incluido. No subas información real.','ms-note'));if(demo)shell.append(el('p','Modo demostración · Imagen ficticia. Reconocimiento simulado, sin IA en vivo.','ms-note'));
  if(busy){const scanning=el('div','Analizando empaque…','ms-scanning');scanning.setAttribute('role','status');shell.append(scanning)}
  else if(photoURL)shell.append(button('Analizar medicamento',async()=>{stop();controller=new AbortController();const token=epoch;busy=true;error='';render();try{const [data]=await Promise.all([C.recognize({file:photo,demo,signal:controller.signal},demo?C.demoAdapter:recognitionAdapter),new Promise(resolve=>setTimeout(resolve,650))]);if(token!==epoch)return;draft=data;busy=false;view='edit';render()}catch(e){if(token===epoch){busy=false;fail(e)}}},'primary'));
  shell.append(button('Capturar datos manualmente',()=>go('edit')),button('Cancelar',()=>go('list')));
 }
 function ingredientRows(parent){
  draft.ingredients.forEach((x,i)=>{const row=el('fieldset',undefined,'ms-ingredient');row.append(el('legend','Principio activo '+(i+1)));
   for(const [k,label] of [['name','Nombre'],['strength','Concentración'],['unit','Unidad']]){const w=el('label',undefined,'ms-field');w.append(el('span',label));let inp=el(k==='unit'?'select':'input');if(k==='unit'){for(const u of ['',...C.units]){const op=el('option',u||'Selecciona unidad');op.value=u;inp.append(op)}}else if(k==='strength')inp.inputMode='decimal';inp.value=x[k];inp.addEventListener('input',()=>{x[k]=inp.value;invalidate()});w.append(inp);row.append(w)}
   if(draft.ingredients.length>1)row.append(button('Quitar principio activo',()=>{draft.ingredients.splice(i,1);invalidate();render()}));parent.append(row)
  });if(draft.ingredients.length<12)parent.append(button('＋ Otro principio activo',()=>{draft.ingredients.push({name:'',strength:'',unit:''});invalidate();render()}))
 }
 function safetyPanel(panel){
  panel.replaceChildren();if(!result)return;panel.append(el('h2','Revisión de seguridad'));
  if(result.status!=='findings'){const messages={unavailable:'El servicio de seguridad no está disponible. No se realizó una revisión clínica.',insufficient:'No hay información suficiente para evaluar este medicamento.', 'no-match':'No se encontraron alertas en las referencias disponibles. Esto no confirma que el medicamento sea seguro.'};panel.append(el('p',messages[result.status]));return}
  for(const f of [...result.findings].sort((a,b)=>Number(a.type==='insufficient')-Number(b.type==='insufficient'))){const a=el('article',undefined,'ms-alert');a.dataset.tone=['insufficient','unsupported'].includes(f.type)?'info':'warning';a.append(el('p',labels[f.type],'ms-kicker'),el('h3',f.combination),el('p',f.explanation),el('p','Pregunta para tu farmacéutico: '+f.question));if(f.reference){const link=el('a',f.reference.title);if(/^https:\/\//.test(f.reference.url||'')){link.href=f.reference.url;link.target='_blank';link.rel='noopener noreferrer'}a.append(link)}const explain=button('Explícame esta alerta',()=>{if(onExplain)onExplain(f);else{error='El asistente de voz aún no está conectado.';render()}});if(f.type!=='insufficient'&&f.reference?.url)a.append(explain);panel.append(a)}
 }
 function edit(){
  shell.append(el('p','PASO 2 DE 3 · CONFIRMACIÓN','ms-kicker'),el('h1',draft.id?'Editar medicamento':'Confirma tu medicamento'));
  shell.append(el('p',draft.source==='demo'?'Datos simulados de demostración, todavía sin confirmar.':draft.source==='extracted'?'Datos extraídos automáticamente, todavía sin confirmar.':'Datos capturados por ti.','ms-note'));
  const form=el('div',undefined,'ms-form');field(form,'Nombre comercial','brand');field(form,'Nombre genérico','generic');ingredientRows(form);field(form,'Forma farmacéutica','form');field(form,'Fabricante','manufacturer');field(form,'Cantidad del envase','quantity');field(form,'Caducidad (si aparece)','expiry','month');shell.append(form);
  const other=el('details');other.open=!!draft.id;other.append(el('summary','Receta, horarios y existencias'));const fields=el('div',undefined,'ms-form');field(fields,'Indicaciones de receta (transcripción)','prescribedInstructions','textarea');field(fields,'Horario registrado por ti','schedule');field(fields,'Fecha de receta','prescriptionDate','date');field(fields,'Profesional que recetó','prescriber');field(fields,'Cantidad restante','remaining');field(fields,'Unidades que usas al día (si lo sabes)','dailyUse');field(fields,'Notas personales','notes','textarea');other.append(fields);shell.append(other);
  const wrap=el('label',undefined,'ms-confirm');const cb=el('input');cb.type='checkbox';cb.id='ms-confirm';cb.checked=checked;cb.addEventListener('change',()=>{checked=cb.checked;invalidate(false)});wrap.append(cb,el('span','Confirmo que revisé cada principio activo, concentración y unidad en el empaque o receta.'));shell.append(wrap);
  const check=button(busy?'Consultando…':'Revisar seguridad',async()=>{const errs=C.errors(draft);if(errs.length)return fail(Error(errs.join(' ')));const token=++epoch;busy=true;error='';render();try{const value=await C.safety(draft,checked,store.load(),conditions,safetyAdapter);if(token===epoch){result=value;busy=false;render()}}catch(e){if(token===epoch){busy=false;fail(e)}}},'primary');check.id='ms-check';check.disabled=!checked||busy;shell.append(check);
  const panel=el('div',undefined,'ms-result');safetyPanel(panel);shell.append(panel);
  const save=button('Guardar medicamento',()=>{try{if(!result)throw Error('Primero revisa la seguridad.');C.save(store,draft,checked,draft.id);notify();go('list')}catch(e){fail(e)}},'primary');save.id='ms-save';save.disabled=!checked||!result;shell.append(save,button('Cancelar',()=>go('list')));
 }
 function render(){if(disposed)return;shell.replaceChildren();if(error){const msg=el('p',error,'ms-error');msg.setAttribute('role','alert');shell.append(msg)}if(view==='list')list();else if(view==='scan')scan();else edit()}
 render();return {getMedications:()=>store.load(),openScanner:()=>go('scan'),destroy(){disposed=true;stop();revoke();shell.remove()}};
}
