import type {Store} from '../../contracts.js';
import type {FeatureContext} from '../shared.js';
import type {ScannerRecord} from '../../../features/medication-scanner/ui.mjs';
import {scannerRecords,treatmentStatus} from './model.js';
import {medicationSafety,clinicalFindings,alertCount,renderSafetyAlerts} from '../safety/persistent.js';
import {el,button} from '../../ui.js';
import {lineIcon} from '../../design.js';
import {translate} from '../../i18n.js';
const rows=(data:Store,status:'taking'|'pending')=>scannerRecords(data).filter(m=>m.confirmed&&treatmentStatus(m)===status);
const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const strength=(m:ScannerRecord)=>m.ingredients.map(i=>(normalize(i.name)===normalize(m.brand)?'':i.name+' ')+i.strength+' '+i.unit).join(' · ');
const label=(m:ScannerRecord)=>m.brand||m.generic;
const detail=(m:ScannerRecord)=>[['Concentración confirmada',strength(m)],['Dosis registrada',m.dose||'Sin registrar'],['Frecuencia',m.frequency||'Sin registrar'],...(m.schedule?[['Horario registrado por ti',m.schedule]]:[]),...(m.prescribedInstructions?[['Indicaciones de receta (transcripción)',m.prescribedInstructions]]:[])];
export function summaryMedicationRows(data:Store,status:'taking'|'pending'){return rows(data,status).map(m=>{const row=el('article','dash-med-row',el('span','dash-icon',lineIcon('medications')),el('div','dash-med-copy',el('strong','',label(m)),...detail(m).map(([k,v])=>el('small','',el('span','',k),': ',el('span','',v))),...(status==='pending'?[el('small','muted','Inicio sin confirmar')]:[])));row.dataset.status=status;return row;});}
export function medicationListText(data:Store){const findings=clinicalFindings(medicationSafety(data));const t=(s:string)=>translate(s);return ['Mi Salud · '+data.patient.name,t('Datos ficticios'),...(['taking','pending'] as const).flatMap(status=>[t(status==='taking'?'Actualmente tomo':'Pendiente de revisión'),...rows(data,status).map(m=>[label(m),...detail(m).map(([k,v])=>t(k)+': '+t(v)),...(status==='pending'?[t('Inicio sin confirmar')]:[])].join('\n'))]),...(findings.length?[t('Alertas de seguridad'),...findings.map(f=>t(f.combination)+' · '+t(f.explanation)+'\n'+f.reference?.url)]:[]),t('Lista informativa, no es una receta médica.'),t(medicationSafety(data).limitation)].join('\n\n');}
export function showMedicationSummary(ctx:FeatureContext){const data=ctx.data,report=medicationSafety(data),findings=clinicalFindings(report);const d=el('dialog','dialog medication-summary');d.dataset.category='medications';d.setAttribute('aria-label','Mi lista de medicamentos');const close=button('×',()=>d.close(),'med-summary-close');close.setAttribute('aria-label','Cerrar');const status=el('p','muted');status.setAttribute('role','status');const body=el('div','med-summary-body',el('header','med-summary-header',el('div','',el('h2','','Mis medicamentos'),el('p','muted',data.patient.name+' · ',el('span','','Datos ficticios'))),close));
const active=summaryMedicationRows(data,'taking'),pending=summaryMedicationRows(data,'pending');body.append(el('h3','','Actualmente tomo'),...active.length?active:[el('p','muted','No hay medicamentos actuales.')]);if(pending.length)body.append(el('h3','','Pendiente de revisión'),...pending);
if(findings.length){const details=el('details','med-summary-safety',el('summary','',lineIcon('warning'),el('strong','',alertCount(findings.length))),renderSafetyAlerts(report));body.append(details);}
const fallback=()=>{const field=el('textarea');field.value=medicationListText(data);field.readOnly=true;field.setAttribute('aria-label','Copiar lista');body.append(field);field.select();status.textContent='Selecciona y copia el texto.';};
const copy=button('Copiar lista',async()=>{try{await navigator.clipboard.writeText(medicationListText(data));status.textContent='Lista copiada.';}catch{fallback();}},'button secondary');
const share=button('Compartir lista',async()=>{try{if(navigator.share){await navigator.share({title:'Mi Salud',text:medicationListText(data)});status.textContent='Lista compartida.';}else fallback();}catch(e){if(e instanceof Error&&e.name==='AbortError')return;fallback();}},'button secondary');
body.append(el('div','med-summary-actions',copy,share),button('Ver mis medicamentos',()=>{d.close();ctx.go('medications');},'button secondary'),status,el('p','muted','Lista informativa, no es una receta médica.'));
d.append(body);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
