import { medicationCore as C } from './core.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='secondary')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
const labels={interaction:'Interacción documentada',contraindication:'Contraindicación',precaution:'Precaución',insufficient:'Información insuficiente'};
export function mountMedicationScanner(root,{storage=localStorage,patientId='mariana-demo',conditions=[],recognitionAdapter=C.demoAdapter,safetyAdapter,onExplain,onChange,refillFor,inventoryFor,onInventory,onPharmacy,embedded=false,previewOnly=false}={}){
 const store=C.store(storage,patientId);
 let view='list',draft=C.empty(),checked=false,result=null,photo=null,photoURL='',demo=false,controller,stream,epoch=0,error='',original=null,historyCorrection=false,busy=false,disposed=false;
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
 function openRecord(d,mode){reset();original=JSON.parse(JSON.stringify(d));draft=JSON.parse(JSON.stringify(d));checked=d.confirmed===true;historyCorrection=mode==='correction';view=mode==='history'||mode==='detail'?'history':'edit';render()}
 function addEpisode(d){reset();draft=C.newEpisode(d);view='edit';render()}
 function dateRow(parent,label,value){if(value){const row=el('div',undefined,'ms-date-row');row.append(el('span',label),el('span',value));parent.append(row)}}
 const iconPaths={scan:['M4 9V5a1 1 0 0 1 1-1h4','M15 4h4a1 1 0 0 1 1 1v4','M20 15v4a1 1 0 0 1-1 1h-4','M9 20H5a1 1 0 0 1-1-1v-4','M7 12h10'],add:['M12 5v14','M5 12h14'],pill:['M8 20a5 5 0 0 1-4-8l8-8a5 5 0 0 1 7 7l-8 8a5 5 0 0 1-3 1Z','m8 8 8 8'],edit:['m14 5 5 5','M4 20l4-1 12-12-4-4L4 15z'],list:['M9 5h10M9 12h10M9 19h10','M4 5h.01M4 12h.01M4 19h.01'],arrow:['m9 6 6 6-6 6'],clock:['M12 7v5l3 2','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18']};
 function icon(name){if(!document.createElementNS){const n=el('span','');n.setAttribute('aria-hidden','true');return n;}const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','ms-icon');for(const d of iconPaths[name]){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);svg.append(p)}return svg}
 function groupOf(d){return C.status(d)==='unknown'&&d.archived&&d.confirmed?'past':!d.confirmed||C.status(d)==='unknown'?'clarify':C.status(d)==='taking'?'current':C.status(d)==='paused'?'paused':'past'}
 function ordered(rows){return [...rows].sort((a,b)=>(b.changeDate||b.startDate||'').localeCompare(a.changeDate||a.startDate||''))}
 function strength(d){return d.confirmed?d.ingredients.map(x=>x.name+' '+x.strength+' '+x.unit).join(' + '):'Concentración pendiente de confirmar'}
 function nameOf(d){return d.brand||d.generic||d.ingredients[0]?.name||'Medicamento'}
 function refillLabel(d){if(groupOf(d)!=='current'||!refillFor)return '';const f=refillFor(d.id);if(f?.status!=='estimated'||!Number.isInteger(f.days)||f.days<0)return '';return f.days===0?'Reposición estimada para hoy':f.days===1?'Reposición estimada en 1 día':'Reposición estimada en '+f.days+' días'}
 function medicationRow(d,group){
  const card=el('article',undefined,'ms-treatment');card.dataset.status=C.status(d);card.dataset.group=group;
  const open=button('',()=>openRecord(d,group==='current'?'detail':'history'),'ms-row-open');open.setAttribute('aria-label','Ver tratamiento');const pill=el('span',undefined,'ms-pill');pill.append(icon('pill'));
  const info=el('span',undefined,'ms-med-info');info.append(el('strong',nameOf(d),'ms-med-name'),el('span',strength(d),'ms-strength'));
  if(group!=='current')info.append(el('span',d.confirmed?C.statuses[C.status(d)]:'Prescripción pendiente de aclarar','ms-status'));
  if(group==='current'){
   const instructions=d.prescribedInstructions||[d.dose,d.frequency].filter(Boolean).join(' · ')||d.schedule;
   if(instructions)info.append(el('span',instructions,'ms-instructions'));
   const label=refillLabel(d);if(label){const notice=el('span',undefined,'ms-refill');notice.append(icon('clock'),el('span',label));info.append(notice);}
  }else{if(d.startDate)dateRow(info,'Inicio del tratamiento',d.startDate);if(d.changeDate)dateRow(info,'Fecha del cambio',d.changeDate);else info.append(el('span','Fecha sin registrar','ms-muted'));}
  open.append(pill,info);card.append(open);
  if(group==='current'){const edit=button('',()=>openRecord(d,'edit'),'ms-pencil');edit.setAttribute('aria-label','Editar medicamento');edit.setAttribute('title','Editar medicamento');edit.append(icon('edit'));card.append(edit)}else{const arrow=el('span',undefined,'ms-row-arrow');arrow.append(icon('arrow'));card.append(arrow)}
  return card;
 }
 function list(){
  if(!embedded)shell.append(el('h1','Mis medicamentos'));
  const actions=el('div',undefined,'ms-add-grid');
  for(const [label,glyph,kind,target] of [['Escanear medicamento','scan','scan','scan'],['Agregar manualmente','add','manual','edit']]){const b=button('',()=>go(target),'ms-add-card ms-add-'+kind);b.setAttribute('aria-label',label);b.append(icon(glyph),el('span',label));actions.append(b)}
  shell.append(actions);
  const summary=button('',()=>{reset();view='summary';render()},'ms-list-link');summary.setAttribute('aria-label','Mostrar mi lista de medicamentos');summary.append(icon('list'),el('span','Mostrar mi lista de medicamentos'),icon('arrow'));shell.append(summary);
  const groups=el('div',undefined,'ms-groups');const rows=store.load();
  for(const [group,label] of [['current','Actualmente tomo'],['paused','Tratamientos temporalmente suspendidos'],['clarify','Prescripciones pendientes de aclarar'],['past','Tratamientos anteriores']]){
   const items=ordered(rows.filter(d=>groupOf(d)===group));if(!items.length&&group!=='current'&&group!=='past')continue;
   const section=el('section',undefined,'ms-group');section.append(el('h2',label,'ms-section-title'));
   if(!items.length)section.append(el('p',group==='current'?'No hay medicamentos actuales.':'Aún no hay tratamientos en tu historial.','ms-empty'));
   else{const list=el('div',undefined,'ms-rows');for(const d of items)list.append(medicationRow(d,group));section.append(list)}
   groups.append(section)
  }
  shell.append(groups);
 }
 function summary(parent){
  parent.append(el('h2','Mi lista de medicamentos'),el('p','Información registrada por la paciente · Datos ficticios','ms-muted'));
  const rows=store.load();
  for(const [group,label] of [['current','Actualmente tomo'],['paused','Tratamientos temporalmente suspendidos'],['clarify','Prescripciones pendientes de aclarar'],['past','Tratamientos anteriores']]){
   const items=ordered(rows.filter(d=>groupOf(d)===group));if(group!=='current'&&!items.length)continue;
   const section=el('section',undefined,'ms-summary-group');section.append(el('h3',label));
   if(!items.length)section.append(el('p','No hay medicamentos actuales.','ms-muted'));
   for(const d of items){const row=el('div',undefined,'ms-summary-row');row.append(el('strong',nameOf(d)),el('p',strength(d),'ms-strength'));if(group!=='current')row.append(el('p',C.statuses[C.status(d)],'ms-muted'));if(d.confirmed){dateRow(row,'Dosis registrada',d.dose||'Sin registrar');dateRow(row,'Frecuencia',d.frequency||'Sin registrar');if(d.prescribedInstructions)dateRow(row,'Indicaciones de receta (transcripción)',d.prescribedInstructions);if(d.schedule)dateRow(row,'Horario registrado por ti',d.schedule)}if(group!=='current'){dateRow(row,'Inicio del tratamiento',d.startDate);dateRow(row,'Fecha del cambio',d.changeDate||'Fecha sin registrar')}section.append(row)}parent.append(section);
  }
  parent.append(el('p','Lista informativa, no es una receta médica.','ms-note'));
 }
 function history(parent){const d=draft;parent.append(el('h2',d.brand||d.generic||'Medicamento'),el('span',C.statuses[C.status(d)],'ms-status'),el('p',d.ingredients.map(x=>x.name+' '+x.strength+' '+x.unit).join(' + '),'ms-strength'));
  for(const [label,k] of [['Dosis registrada','dose'],['Frecuencia','frequency'],['Inicio del tratamiento','startDate'],['Finalización prevista','expectedEndDate'],['Fecha del cambio','changeDate'],['Motivo (opcional)','changeReason'],['Notas del cambio','changeNotes'],['Fecha de receta','prescriptionDate'],['Profesional que recetó','prescriber'],['Indicaciones de receta (transcripción)','prescribedInstructions'],['Horario registrado por ti','schedule'],['Notas personales','notes'],['Forma farmacéutica','form'],['Fabricante','manufacturer'],['Cantidad del envase','quantity'],['Caducidad (si aparece)','expiry'],['Cantidad restante','remaining'],['Unidades que usas al día (si lo sabes)','dailyUse']])dateRow(parent,label,d[k]);
  if(groupOf(d)!=='current'&&!d.changeDate)parent.append(el('p','Fecha sin registrar','ms-muted'));if(groupOf(d)!=='current')dateRow(parent,'Quién indicó el cambio',({patient:'La paciente (por decisión propia)',professional:'Profesional de salud (según la paciente)',unknown:'Sin especificar'})[d.changeSource]||'Sin especificar');
  if(d.previousEpisodeId)parent.append(el('p','Este registro corresponde a un nuevo episodio de tratamiento.','ms-note'));
  if(d.revisions?.length){const details=el('details');details.append(el('summary','Cambios anteriores'));for(const rev of [...d.revisions].reverse()){const row=el('div',undefined,'ms-revision');const old=rev.snapshot;row.append(el('p',rev.at.slice(0,10)),el('p',C.statuses[C.status(old)]),el('p',old.ingredients.map(i=>i.name+' '+i.strength+' '+i.unit).join(' + ')));for(const [label,k] of [['Nombre comercial','brand'],['Dosis registrada','dose'],['Frecuencia','frequency'],['Inicio del tratamiento','startDate'],['Finalización prevista','expectedEndDate'],['Fecha del cambio','changeDate'],['Fecha de receta','prescriptionDate'],['Profesional que recetó','prescriber'],['Horario registrado por ti','schedule'],['Indicaciones de receta (transcripción)','prescribedInstructions'],['Notas personales','notes'],['Motivo (opcional)','changeReason'],['Notas del cambio','changeNotes']])dateRow(row,label,old[k]);details.append(row)}parent.append(details)}
  if(groupOf(d)==='current'){const label=refillLabel(d);if(label)parent.append(el('p',label,'ms-note'));if(refillFor?.(d.id)?.synthetic)parent.append(el('p','Ejemplo de inventario ficticio con consumo sintético; no representa una pauta de warfarina.','ms-muted'));const inv=inventoryFor?.(d.id);if(inv)dateRow(parent,'Existencias registradas',inv.quantity===null?'Sin registrar':String(inv.quantity)+' '+inv.unit);if(onInventory)parent.append(button('Gestionar existencias',()=>onInventory(d.id)));if(onPharmacy)parent.append(button('Mi farmacia preferida',onPharmacy));parent.append(button('Editar medicamento',()=>openRecord(d,'edit'),'primary'));}else if(C.status(d)==='taking'){parent.append(button('Editar medicamento',()=>openRecord(d,'edit'),'primary'));}else{parent.append(button('Editar historial',()=>openRecord(d,'correction')),button('Registrar nuevo tratamiento',()=>addEpisode(d),'primary'));}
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
 function render(){if(disposed)return;shell.replaceChildren();const putError=parent=>{if(error){const msg=el('p',error,'ms-error');msg.setAttribute('role','alert');parent.append(msg)}};if(view==='list'){putError(shell);list()}else if(view==='scan'){putError(shell);scan()}else if(original||view==='summary'){list();const dialog=el('dialog',undefined,'ms-sheet');dialog.setAttribute('aria-label',view==='summary'?'Mi lista de medicamentos':view==='history'?'Ver tratamiento':historyCorrection?'Editar historial':'Editar medicamento');const body=el('div',undefined,'ms-sheet-body');body.append(button('Cerrar',()=>go('list'),'ms-close'));putError(body);if(view==='summary')summary(body);else if(view==='history')history(body);else edit(body);dialog.append(body);shell.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();go('list')});dialog.showModal?.()}else{putError(shell);edit()}}
 render();return {getMedications:()=>store.load(),openScanner:()=>go('scan'),destroy(){disposed=true;stop();revoke();shell.remove()}};
}
