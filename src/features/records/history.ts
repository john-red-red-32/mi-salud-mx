import type {Store,MedicalDocument,LabMeasurement} from '../../contracts.js';
import {details,confirmedLabs,provenance,trend,summary} from './service.js';

export type Category='labs'|'consults'|'prescriptions'|'imaging'|'history'|'other';
export const categories:{id:Category;label:string;en:string;icon:string;bg:string;ink:string}[]=[
{id:'labs',label:'Análisis',en:'Lab reports',icon:'flask',bg:'#e4ede3',ink:'#315b48'},
{id:'consults',label:'Consultas médicas',en:'Consultations',icon:'stethoscope',bg:'#e7edf2',ink:'#405e76'},
{id:'prescriptions',label:'Recetas',en:'Prescriptions',icon:'pill',bg:'#f4ecdc',ink:'#765621'},
{id:'imaging',label:'Estudios de imagen',en:'Imaging',icon:'scan',bg:'#ede8f2',ink:'#65557a'},
{id:'history',label:'Historial médico',en:'Medical history',icon:'heart',bg:'#eee9e1',ink:'#6c5946'},
{id:'other',label:'Otros documentos',en:'Other documents',icon:'file',bg:'#ebede8',ink:'#4e6258'}];
export const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function category(d:MedicalDocument):Category{const f=details(d)?.confirmed;const t=fold(f?.type||'');if(t==='laboratorio'||(f?.readings.length||0)>0)return 'labs';if(t==='receta')return 'prescriptions';if(t==='imagen'||details(d)?.folders.includes('Estudios de imagen'))return 'imaging';if(t==='carta medica'||t==='consulta medica'||t==='consulta')return 'consults';if(t==='informe medico'||t==='historial medico'||!!f?.conditions.trim())return 'history';return 'other';}
const specialtyNames:Record<string,string>={general:'Medicina general',hematologia:'Hematología',gastroenterologia:'Gastroenterología',endocrinologia:'Endocrinología',cardiologia:'Cardiología',otra:'Sin clasificar'};
export function specialties(d:MedicalDocument){return details(d)?.folders||[specialtyNames[d.specialty]||'Sin clasificar'];}
export function dateLabel(date:string,locale='es-MX',month=false){const dt=new Date(date.slice(0,10)+'T12:00:00Z');return Number.isFinite(+dt)?new Intl.DateTimeFormat(locale,{timeZone:'UTC',month:'long',year:'numeric',...(month?{}:{day:'numeric'})}).format(dt):'—';}
export type Filters={query?:string;category?:Category;specialty?:string;type?:string;provider?:string;from?:string;to?:string;archived?:boolean};
export function recordsFor(data:Store,f:Filters={}){return data.documents.filter(d=>d.patientId===data.patient.id&&Boolean(details(d)?.archived)===Boolean(f.archived)).filter(d=>{const r=details(d)?.confirmed;const c=categories.find(x=>x.id===category(d))!;const hay=fold([d.title,d.date,dateLabel(d.date),dateLabel(d.date,'en-US'),c.label,c.en,...specialties(d),r?.provider,r?.professional,r?.type,r?.text,r?.notes,r?.conditions,r?.medications,r?.followup,...(r?.readings.map(x=>x.name+' '+x.value+' '+x.unit)||[])].filter(Boolean).join(' '));return (!f.query||fold(f.query).split(/\s+/).every(q=>hay.includes(q)))&&(!f.category||category(d)===f.category)&&(!f.specialty||specialties(d).includes(f.specialty))&&(!f.type||r?.type===f.type)&&(!f.provider||fold(r?.provider||'').includes(fold(f.provider)))&&(!f.from||d.date>=f.from)&&(!f.to||d.date<=f.to);}).sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'es-MX'));}
export function grouped(rows:MedicalDocument[],daily=false){const groups=new Map<string,MedicalDocument[]>();for(const d of rows){const key=d.date.slice(0,daily?10:7);groups.set(key,[...(groups.get(key)||[]),d]);}return [...groups].sort((a,b)=>b[0].localeCompare(a[0]));}
export function labStatus(l:LabMeasurement){const r=l.referenceRange;return !r||!Number.isFinite(r.low)||!Number.isFinite(r.high)||r.low>r.high||!Number.isFinite(l.value)?'unknown':l.value<r.low?'low':l.value>r.high?'high':'within';}
export function recordLabs(data:Store,id:string){return confirmedLabs(data).filter(l=>l.documentId===id);}
export function abnormal(data:Store,id:string){return recordLabs(data,id).filter(l=>['low','high'].includes(labStatus(l))).length;}
export type ContactKind='doctor'|'specialist'|'pharmacy'|'laboratory';
export type HealthcareContact={id:string;patientId:string;kind:ContactKind;name:string;organisation:string;specialty:string;phone:string;website:string;notes:string;fictional:true};
type ContactStore=Store & {healthcareContactsV1?:HealthcareContact[]};
export function contacts(data:Store){return ((data as ContactStore).healthcareContactsV1||[]).filter(c=>c.patientId===data.patient.id&&c.fictional===true);}
export function telephoneNumber(s:string){const p=s.replace(/[ ()-]/g,'');return /^\+?[0-9]{7,15}$/.test(p)?p:null;}
export function saveContact(data:Store,c:HealthcareContact){if(!data.patient.fictional||c.patientId!==data.patient.id||!c.fictional||!c.name.trim()||!['doctor','specialist','pharmacy','laboratory'].includes(c.kind))throw Error('Completa el contacto ficticio.');if(c.phone&&!telephoneNumber(c.phone))throw Error('Número de teléfono no válido.');if(c.website&&!/^https:\/\//.test(c.website))throw Error('Usa una dirección https://.');const ext=data as ContactStore;ext.healthcareContactsV1=[...(ext.healthcareContactsV1||[]).filter(x=>x.id!==c.id),structuredClone(c)];}
// All stored contacts in the current fictional-only application are simulated, never dialled.
export function contactAction(c:HealthcareContact){return c.fictional?'simulated':'unavailable';}
export function recordVoiceData(data:Store,id:string){const doc=data.documents.find(d=>d.id===id&&d.patientId===data.patient.id&&d.classification==='confirmed'&&!!details(d));if(!doc)return null;const info=details(doc)!;const labs=recordLabs(data,id);return {id:doc.id,title:doc.title,date:doc.date,provider:info.confirmed.provider,confirmation:'patient-confirmed',labs:labs.map(l=>({id:l.id,analyte:l.analyte,value:l.value,unit:l.unit,sourceDocumentId:id,date:l.measuredAt,referenceRange:l.referenceRange,original:provenance(l)?.original,status:labStatus(l),history:trend(data,l.analyte,l.unit,'',l.measuredAt).measurements.map(x=>({date:x.measuredAt,value:x.value,unit:x.unit,sourceDocumentId:x.documentId}))})),limitations:['Datos ficticios confirmados por la paciente.','Los intervalos pertenecen al informe; un resultado fuera del intervalo no es un diagnóstico.']};}
export function recordVoiceSummary(data:Store,id:string){return recordVoiceData(data,id)?summary(data,[id],'','¿Qué significado tienen estos resultados en mi contexto? ¿Necesito algún seguimiento?'):null;}
