import type {Store,LabMeasurement} from '../../contracts.js';
import {confirmedLabs,commit,prepare,initialize,initialized,details} from './service.js';
import {panelIds,panelOriginal} from './panel-fixtures.js';
import {DEMO_NOW} from '../appointments/service.js';
import {directory,disclosure,read as commercialState} from '../referrals/commercial.js';
export type RepeatTest={id:string;patientId:string;analyte:string;unit:string;due:string;reason:string;requestedBy:'clinician'|'patient';requester?:string;sourceDocumentId?:string;serviceId?:string;status:'recorded'|'completed'|'cancelled';completedAt?:string};
type LabStore=Store & {labExperienceV1?:{seeded:true;repeats:RepeatTest[]}};
export type LabStatus='low'|'high'|'within'|'unknown';
export type Filter='all'|'abnormal'|'monitored'|'repeat'|'history';
export const today=DEMO_NOW.slice(0,10);
export const categories=[
 ['Biometría hemática',['Hemoglobina','Hematocrito','Leucocitos','Neutrófilos absolutos','Neutrófilos %']],
 ['Hierro y nutrición',['Ferritina','Hierro sérico','25-OH vitamina D','Vitamina B12']],
 ['Salud hormonal',['TSH','T4 libre']],
 ['Salud metabólica',['Glucosa','Hemoglobina glucosilada']],
 ['Función renal',['Creatinina']],
 ['Salud cardiovascular',['Colesterol total','Triglicéridos']]
] as const;
const explanations:Record<string,string>={
 Hemoglobina:'Mide la proteína de los glóbulos rojos que transporta oxígeno.',Hematocrito:'Mide qué proporción de la sangre está formada por glóbulos rojos.',Leucocitos:'Cuenta las células blancas de la sangre, que participan en las defensas del organismo.','Neutrófilos absolutos':'Cuenta un tipo de glóbulo blanco que participa en las defensas.','Neutrófilos %':'Indica la proporción de neutrófilos entre los glóbulos blancos.',Ferritina:'Es una proteína relacionada con las reservas de hierro del cuerpo.','Hierro sérico':'Mide la cantidad de hierro que circula en la sangre en el momento de la toma.','25-OH vitamina D':'Mide una forma de vitamina D utilizada para valorar sus niveles.','Vitamina B12':'Mide la vitamina B12, que participa en la formación de células sanguíneas y la función nerviosa.',Glucosa:'Mide la cantidad de glucosa en la sangre en el momento de la toma.','Hemoglobina glucosilada':'Refleja la glucosa promedio de los últimos dos a tres meses.',TSH:'Mide una hormona que ayuda a regular la actividad de la tiroides.','T4 libre':'Mide una hormona tiroidea disponible en la sangre.',Creatinina:'Mide una sustancia de desecho que ayuda a valorar la función renal.','Colesterol total':'Mide el colesterol total en la sangre; no sustituye una valoración del riesgo cardiovascular.',Triglicéridos:'Mide un tipo de grasa que circula en la sangre.'
};
export function explanation(name:string){return Object.hasOwn(explanations,name)?explanations[name]:'Consulta el significado de esta medición con tu profesional de salud.';}
export function enrichDemo(data:Store){
 if(data.patient.fictional!==true||data.patient.id!=='mariana-demo')return false;
 const d=data as LabStore;if(d.labExperienceV1?.seeded)return false;
 if(!initialized(data))initialize(data,true);
 for(let i=0;i<panelIds.length;i++){if(data.documents.some(x=>x.id===panelIds[i]))continue;const draft=prepare([panelOriginal(i)]);commit(data,draft,draft.extracted,draft.suggested,panelIds[i],draft.extracted.date+'T12:00:00-06:00');}
 d.labExperienceV1={seeded:true,repeats:[
 {id:'repeat-hb',patientId:data.patient.id,analyte:'Hemoglobina',unit:'g/dL',due:'2026-12-24',reason:'Revisar cómo han cambiado los niveles desde el resultado anterior.',requestedBy:'clinician',requester:'Dra. Elena Ruiz (ficticia)',sourceDocumentId:panelIds[1],serviceId:'bh',status:'recorded'},
 {id:'repeat-ferritin',patientId:data.patient.id,analyte:'Ferritina',unit:'ng/mL',due:'2027-01-07',reason:'Revisar las reservas de hierro en el siguiente control.',requestedBy:'clinician',requester:'Dra. Elena Ruiz (ficticia)',sourceDocumentId:panelIds[1],serviceId:'ferritin',status:'recorded'}
 ]};return true;
}
export function repeats(data:Store){return ((data as LabStore).labExperienceV1?.repeats||[]).filter(r=>r.patientId===data.patient.id&&r.status==='recorded'&&(r.requestedBy==='patient'||data.documents.some(d=>d.id===r.sourceDocumentId&&d.patientId===data.patient.id&&d.classification==='confirmed'&&!!details(d)))).sort((a,b)=>a.due.localeCompare(b.due));}
export function daysUntil(due:string,from=today){return Math.round((Date.parse(due+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000);}
export function repeatLabel(r:RepeatTest,from=today){const n=daysUntil(r.due,from);return n<0?'Vencido hace '+(-n)+' días':n===0?'Para hoy':n===1?'Mañana':'En '+n+' días';}
export function status(l:LabMeasurement):LabStatus{const r=l.referenceRange;return !r||!Number.isFinite(r.low)||!Number.isFinite(r.high)||r.low>r.high||!Number.isFinite(l.value)?'unknown':l.value<r.low?'low':l.value>r.high?'high':'within';}
export const statusLabel=(s:LabStatus)=>({low:'Bajo',high:'Alto',within:'Dentro del intervalo',unknown:'Sin intervalo registrado'}[s]);
export type LabGroup={key:string;name:string;category:string;rows:LabMeasurement[];latest:LabMeasurement;status:LabStatus;direction:'up'|'down'|'flat'|'unknown';repeat?:RepeatTest};
export function groups(data:Store):LabGroup[]{
 const map=new Map<string,LabMeasurement[]>();for(const row of confirmedLabs(data)){const key=row.analyte+'|'+row.unit;map.set(key,[...(map.get(key)||[]),row]);}
 const scheduled=repeats(data);
 return [...map].map(([key,rows])=>{rows.sort((a,b)=>a.measuredAt.localeCompare(b.measuredAt));const latest=rows[rows.length-1],prev=rows[rows.length-2];const direction:LabGroup['direction']=!prev?'unknown':latest.value>prev.value?'up':latest.value<prev.value?'down':'flat';return {key,name:latest.analyte,category:categories.find(c=>(c[1] as readonly string[]).includes(latest.analyte))?.[0]||'Otros resultados',rows,latest,status:status(latest),direction,repeat:scheduled.find(r=>r.analyte===latest.analyte&&r.unit===latest.unit)};});
}
export function filtered(items:LabGroup[],filter:Filter){return items.filter(g=>filter==='all'||filter==='abnormal'&&(g.status==='low'||g.status==='high')||(filter==='monitored'||filter==='repeat')&&!!g.repeat||filter==='history'&&g.rows.length>1);}
export function priorityLabs(data:Store){return groups(data).filter(g=>g.status==='low'||g.status==='high'||g.repeat).sort((a,b)=>Number(!!b.repeat)-Number(!!a.repeat)||Number(b.status!=='within')-Number(a.status!=='within'));}
export type BookingOption={partnerId:string;serviceId:string;provider:string;service:string;priceMXN?:number;bookingUrl?:string;paymentUrl?:string;commercial:boolean;disclosure:string;simulated:boolean};
export function bookingOptions(data:Store,r:RepeatTest):BookingOption[]{
 if(!commercialState(data).enabled||!r.serviceId)return [];
 return directory('lab').flatMap(p=>p.services.filter(s=>s.id===r.serviceId).map(s=>({partnerId:p.id,serviceId:s.id,provider:p.name,service:s.label,priceMXN:s.price,commercial:p.commercial,disclosure:p.commercial?disclosure:'Proveedor ficticio sin comisión de ejemplo.',simulated:true})));
}
export function markRepeat(data:Store,id:string){const r=(data as LabStore).labExperienceV1?.repeats.find(r=>r.id===id&&r.patientId===data.patient.id);if(!data.patient.fictional||!r||!repeats(data).some(x=>x.id===id))return;r.status='completed';r.completedAt=today;}
