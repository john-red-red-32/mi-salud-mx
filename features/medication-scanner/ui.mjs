import { medicationCore as C } from './core.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='secondary')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
const labels={interaction:'Interacción documentada',contraindication:'Contraindicación',precaution:'Precaución',insufficient:'Información insuficiente'};
export function mountMedicationScanner(root,{storage=localStorage,patientId='mariana-demo',conditions=[],recognitionAdapter=C.demoAdapter,safetyAdapter,onExplain,onChange,previewOnly=false}={}){
 const store=C.store(storage,patientId);
 let view='list',draft=C.empty(),checked=false,result=null,photo=null,photoURL='',demo=false,controller,stream,epoch=0,error='',search='',original=null,historyCorrection=false,busy=false,disposed=false;
 const shell=el('section',undefined,'ms-shell');root.append(shell);
 const revoke=()=>{if(photoURL&&!demo)URL.revokeObjectURL(photoURL);photoURL='';photo=null;demo=false};
 const stop=()=>{controller?.abort();stream?.getTracks().forEach(t=>t.stop());stream=null;epoch++;busy=false};
 const reset=()=>{stop();revoke();draft=C.empty();original=null;historyCorrection=false;checked=false;result=null;error=''};
 function go(v){reset();view=v;render()}
 const notify=()=>{try{onChange?.(store.load())}catch{}};
 function fail(e){error=e?.message||'Ocurrió un error.';render()}
 function field(parent,label,k,type='text'){
  const wrap=el('label',undefined,'ms-field');wrap.append(el('span',label));
  const input=el(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=draft[k]??'';
  if(['quantity','remaining','dailyUse'].includes(k))input.inputMode='decimal';
  input.addEventListener('input',()=>{draft[k]=input.value;invalidate(['brand','generic','form'].includes(k))});wrap.append(input);parent.append(wrap);return input;
 }
 function reviewRequired(){return C.status(draft)==='taking'&&(!original||!C.sameIdentity(original,draft))}
 function canSave(){return checked&&!busy&&(!reviewRequired()||!!result)}
 function syncButtons(){const sb=shell.querySelector('#ms-save');if(sb)sb.disabled=!canSave();const check=shell.querySelector('#ms-check');if(check){check.disabled=!checked||busy;check.textContent='Revisar seguridad'}}
 function invalidate(ingredient=true){result=null;epoch++;busy=false;const panel=shell.querySelector('.ms-result');if(panel)panel.replaceChildren();if(ingredient){checked=false;const cb=shell.querySelector('#ms-confirm');if(cb)cb.checked=false;}syncButtons()}
 function openRecord(d,mode){reset();original=JSON.parse(JSON.stringify(d));draft=JSON.parse(JSON.stringify(d));checked=d.confirmed===true;historyCorrection=mode==='correction';view=mode==='history'?'history':'edit';render()}
 function addEpisode(d){reset();draft=C.newEpisode(d);view='edit';render()}
 function dateRow(parent,label,value){if(value){const row=el('div',undefined,'ms-date-row');row.append(el('span',label),el('span',value));parent.append(row)}}
 function list(){
  shell.append(el('p','TU SALUD, EN UN SOLO LUGAR.','ms-kicker'),el('h1','Mis medicamentos'),el('p','Organiza tus tratamientos actuales y conserva tu historial.','ms-muted'));
  const actions=el('div',undefined,'ms-actions');actions.append(button('＋ Escanear medicamento',()=>go('scan'),'primary'),button('Agregar manualmente',()=>go('edit')));shell.append(actions);
  const searchEl=el('input');searchEl.type='search';searchEl.placeholder='Buscar medicamento';searchEl.setAttribute('aria-label','Buscar medicamento');searchEl.value=search;
  const cards=el('div',undefined,'ms-cards');function draw(){cards.replaceChildren();const items=store.load().filter(x=>[x.brand,x.generic,...x.ingredients.map(i=>i.name)].join(' ').toLowerCase().includes(search.toLowerCase()));
   for(const [current,label] of [[true,'Mis medicamentos actuales'],[false,'Historial de medicamentos']]){
    const group=el('section',undefined,'ms-group');group.append(el('h2',label,'ms-section-title'));
    const rows=items.filter(x=>(C.status(x)==='taking')===current).sort((a,b)=>(b.changeDate||b.startDate||'').localeCompare(a.changeDate||a.startDate||''));
    if(!rows.length)group.append(el('p',current?'No hay medicamentos actuales.':'Aún no hay tratamientos en tu historial.','ms-muted'));
    for(const d of rows){const st=C.status(d);const card=el('article',undefined,'ms-card ms-treatment');card.dataset.status=st;
     const main=el('div',undefined,'ms-med-main');const pill=el('span','✚','ms-pill');pill.setAttribute('aria-hidden','true');const info=el('div',undefined,'ms-med-info');
     info.append(el('h3',d.brand||d.generic||d.ingredients[0]?.name||'Medicamento'),el('p',d.ingredients.map(x=>x.name+' '+x.strength+' '+x.unit).join(' + '),'ms-strength'),el('span',C.statuses[st],'ms-status'));
     if(current){if(d.dose)dateRow(info,'Dosis registrada',d.dose);if(d.frequency)dateRow(info,'Frecuencia',d.frequency);else if(d.schedule)dateRow(info,'Horario registrado por ti',d.schedule);const date=C.refill(d);if(date)dateRow(info,'Reposición estimada',date)}
     else{dateRow(info,'Inicio del tratamiento',d.startDate);dateRow(info,'Fecha del cambio',d.changeDate);if(!d.changeDate)info.append(el('p','Fecha sin registrar','ms-muted'))}
     const action=button(current?'Editar medicamento':'Ver tratamiento',()=>openRecord(d,current?'edit':'history'),'ms-discreet');main.append(pill,info,action);card.append(main);group.append(card)
    }cards.append(group)
   }
  }
  searchEl.addEventListener('input',()=>{search=searchEl.value;draw()});shell.append(searchEl,cards);draw();
 }
 function history(parent){const d=draft;parent.append(el('h2',d.brand||d.generic||'Medicamento'),el('span',C.statuses[C.status(d)],'ms-status'),el('p',d.ingredients.map(x=>x.name+' '+x.strength+' '+x.unit).join(' + '),'ms-strength'));
  for(const [label,k] of [['Dosis registrada','dose'],['Frecuencia','frequency'],['Inicio del tratamiento','startDate'],['Finalización prevista','expectedEndDate'],['Fecha del cambio','changeDate'],['Motivo (opcional)','changeReason'],['Notas del cambio','changeNotes'],['Fecha de receta','prescriptionDate'],['Profesional que recetó','prescriber'],['Indicaciones de receta (transcripción)','prescribedInstructions'],['Horario registrado por ti','schedule'],['Notas personales','notes'],['Forma farmacéutica','form'],['Fabricante','manufacturer'],['Cantidad del envase','quantity'],['Caducidad (si aparece)','expiry'],['Cantidad restante','remaining'],['Unidades que usas al día (si lo sabes)','dailyUse']])dateRow(parent,label,d[k]);
  if(!d.changeDate)parent.append(el('p','Fecha sin registrar','ms-muted'));dateRow(parent,'Quién indicó el cambio',({patient:'La paciente (por decisión propia)',professional:'Profesional de salud (según la paciente)',unknown:'Sin especificar'})[d.changeSource]||'Sin especificar');
  if(d.previousEpisodeId)parent.append(el('p','Este registro corresponde a un nuevo episodio de tratamiento.','ms-note'));
  if(d.revisions?.length){const details=el('details');details.append(el('summary','Cambios anteriores'));for(const rev of [...d.revisions].reverse()){const row=el('div',undefined,'ms-revision');const old=rev.snapshot;row.append(el('p',rev.at.slice(0,10)),el('p',C.statuses[C.status(old)]),el('p',old.ingredients.map(i=>i.name+' '+i.strength+' '+i.unit).join(' + ')));for(const [label,k] of [['Nombre comercial','brand'],['Dosis registrada','dose'],['Frecuencia','frequency'],['Inicio del tratamiento','startDate'],['Finalización prevista','expectedEndDate'],['Fecha del cambio','changeDate'],['Fecha de receta','prescriptionDate'],['Profesional que recetó','prescriber'],['Horario registrado por ti','schedule'],['Indicaciones de receta (transcripción)','prescribedInstructions'],['Notas personales','notes'],['Motivo (opcional)','changeReason'],['Notas del cambio','changeNotes']])dateRow(row,label,old[k]);details.append(row)}parent.append(details)}
  parent.append(button('Editar historial',()=>openRecord(d,'correction')),button('Registrar nuevo tratamiento',()=>addEpisode(d),'primary'));
 }
 function treatmentFields(parent){
  const fields=el('div',undefined,'ms-form');field(fields,'Dosis registrada','dose');field(fields,'Frecuencia','frequency');field(fields,'Inicio del tratamiento','startDate','date');field(fields,'Finalización prevista','expectedEndDate','date');field(fields,'Profesional que recetó','prescriber');field(fields,'Notas personales','notes','textarea');
  const w=el('label',undefined,'ms-field');w.append(el('span','Estado del tratamiento'));const sel=el('select');for(const [key,label] of Object.entries(C.statuses)){if(key==='unknown'&&C.status(draft)!=='unknown')continue;if(historyCorrection&&key==='taking')continue;const o=el('option',label);o.value=key;sel.append(o)}sel.value=C.status(draft);sel.addEventListener('change',()=>{draft.treatmentStatus=sel.value;draft.archived=sel.value!=='taking';invalidate(false);render()});w.append(sel);fields.append(w);parent.append(el('p','La concentración del empaque no es la dosis que tomas. Registra solo tus indicaciones conocidas.','ms-note'),fields);
  if(C.status(draft)!=='taking'){const changes=el('div',undefined,'ms-form');const day=field(changes,'Fecha del cambio','changeDate','date');changes.append(button('Hoy',()=>{draft.changeDate=C.today();day.value=draft.changeDate;invalidate(false)}));field(changes,'Motivo (opcional)','changeReason');const lab=el('label',undefined,'ms-field');lab.append(el('span','Quién indicó el cambio'));const src=el('select');for(const [key,label] of [['unknown','Sin especificar'],['patient','La paciente (por decisión propia)'],['professional','Profesional de salud (según la paciente)']]){const o=el('option',label);o.value=key;src.append(o)}src.value=draft.changeSource||'unknown';src.addEventListener('change',()=>{draft.changeSource=src.value;invalidate(false)});lab.append(src);changes.append(lab);field(changes,'Notas del cambio','changeNotes','textarea');parent.append(el('p','Solo registra lo que ocurrió. Esto no indica que debas suspender o cambiar tu tratamiento.','ms-note'),changes)}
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
  if(result.historicalContext?.length)panel.append(el('p','Hay tratamientos anteriores o pausados. Su relevancia clínica después de la última dosis requiere revisión; esta biblioteca no determina cuándo desaparece el riesgo.','ms-note'));
  if(result.status!=='findings'){const messages={unavailable:'El servicio de seguridad no está disponible. No se realizó una revisión clínica.',insufficient:'No hay información suficiente para evaluar este medicamento.', 'no-match':'No se encontraron alertas en las referencias disponibles. Esto no confirma que el medicamento sea seguro.'};panel.append(el('p',messages[result.status]));return}
  for(const f of [...result.findings].sort((a,b)=>Number(a.type==='insufficient')-Number(b.type==='insufficient'))){const a=el('article',undefined,'ms-alert');a.dataset.tone=['insufficient','unsupported'].includes(f.type)?'info':'warning';a.append(el('p',labels[f.type],'ms-kicker'),el('h3',f.combination),el('p',f.explanation),el('p','Pregunta para tu farmacéutico: '+f.question));if(f.reference){const link=el('a',f.reference.title);if(/^https:\/\//.test(f.reference.url||'')){link.href=f.reference.url;link.target='_blank';link.rel='noopener noreferrer'}a.append(link)}const explain=button('Explícame esta alerta',()=>{if(onExplain)onExplain(f);else{error='El asistente de voz aún no está conectado.';render()}});if(f.type!=='insufficient'&&f.reference?.url)a.append(explain);panel.append(a)}
 }
 function edit(parent=shell){
  parent.append(el('h1',historyCorrection?'Editar historial':draft.id?'Editar medicamento':'Confirma tu medicamento'));
  parent.append(el('p',draft.confirmed?'Datos registrados por ti.':draft.source==='demo'?'Datos simulados de demostración, todavía sin confirmar.':draft.source==='extracted'?'Datos extraídos automáticamente, todavía sin confirmar.':'Datos capturados por ti.','ms-note'));
  const form=el('div',undefined,'ms-form');field(form,'Nombre comercial','brand');field(form,'Nombre genérico','generic');ingredientRows(form);field(form,'Forma farmacéutica','form');parent.append(form);treatmentFields(parent);
  const other=el('details');other.open=false;other.append(el('summary','Receta, horarios y existencias'));const fields=el('div',undefined,'ms-form');field(fields,'Indicaciones de receta (transcripción)','prescribedInstructions','textarea');field(fields,'Horario registrado por ti','schedule');field(fields,'Fecha de receta','prescriptionDate','date');field(fields,'Fabricante','manufacturer');field(fields,'Cantidad del envase','quantity');field(fields,'Caducidad (si aparece)','expiry','month');field(fields,'Cantidad restante','remaining');field(fields,'Unidades que usas al día (si lo sabes)','dailyUse');other.append(fields);parent.append(other);
  const wrap=el('label',undefined,'ms-confirm');const cb=el('input');cb.type='checkbox';cb.id='ms-confirm';cb.checked=checked;cb.addEventListener('change',()=>{checked=cb.checked;invalidate(false)});wrap.append(cb,el('span','Confirmo que revisé cada principio activo, concentración y unidad en el empaque o receta.'));parent.append(wrap);
  const check=button(busy?'Consultando…':'Revisar seguridad',async()=>{const errs=C.errors(draft);if(errs.length)return fail(Error(errs.join(' ')));const token=++epoch;busy=true;error='';render();try{const value=await C.safety(draft,checked,store.load(),conditions,safetyAdapter);if(token===epoch){result=value;busy=false;render()}}catch(e){if(token===epoch){busy=false;fail(e)}}},'primary');check.id='ms-check';check.disabled=!checked||busy;if(C.status(draft)==='taking')parent.append(check);
  const panel=el('div',undefined,'ms-result');safetyPanel(panel);parent.append(panel);
  const save=button('Guardar medicamento',()=>{try{if(reviewRequired()&&!result)throw Error('Primero revisa la seguridad.');C.save(store,draft,checked,draft.id,{historyCorrection});notify();go('list')}catch(e){fail(e)}},'primary');save.id='ms-save';save.disabled=!canSave();parent.append(save,button('Cancelar',()=>go('list')));
 }
 function render(){if(disposed)return;shell.replaceChildren();const putError=parent=>{if(error){const msg=el('p',error,'ms-error');msg.setAttribute('role','alert');parent.append(msg)}};if(view==='list'){putError(shell);list()}else if(view==='scan'){putError(shell);scan()}else if(original){list();const dialog=el('dialog',undefined,'ms-sheet');dialog.setAttribute('aria-label',view==='history'?'Ver tratamiento':historyCorrection?'Editar historial':'Editar medicamento');const body=el('div',undefined,'ms-sheet-body');body.append(button('Cerrar',()=>go('list'),'ms-close'));putError(body);if(view==='history')history(body);else edit(body);dialog.append(body);shell.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();go('list')});dialog.showModal?.()}else{putError(shell);edit()}}
 render();return {getMedications:()=>store.load(),openScanner:()=>go('scan'),destroy(){disposed=true;stop();revoke();shell.remove()}};
}
