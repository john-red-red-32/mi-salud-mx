import {observations} from '../diary.js';
import type {Store,Medication,LabMeasurement} from '../../contracts.js';
import {confirmedLabs} from '../records/service.js';
import {status,statusLabel,repeats} from '../records/lab-experience.js';
import {confirmed,medicationSchedule,state,DEMO_NOW} from '../appointments/service.js';
import {wearableContext} from '../wearable/service.js';
import {scannerRecords} from '../medications/index.js';
import {toSafetyInput} from '../safety/adapter.js';
import {safetyEngine} from '../../../features/medication-safety/core.mjs';

export type Step={tool:string;label:string;status:'ok'|'empty'|'error';count:number;ms:number;ids:string[]};
export type SummarySection={id:string;title:string;lines:string[]};
export type ConsultationSummary={patientId:string;appointmentId?:string;sections:SummarySection[];trace:Step[];state:'success'|'empty'|'error';elapsedMs:number;generatedAt:string;mode:'local-deterministic'};
type Extended=Store & {consultationSummaryV1?:ConsultationSummary};
type Reader<T>={read:()=>T;ids:(value:T)=>string[]};
export const taskPrompt='Prepara un resumen de mis análisis recientes, mis medicamentos y mi sueño para mi próxima consulta.';
const missing='Sin información confirmada disponible.';
const date=(v:string)=>v.slice(0,10);
const fmt=(l:LabMeasurement)=>l.analyte+': '+l.value+' '+l.unit+' · '+date(l.measuredAt)+(l.referenceRange?' · Ref. '+l.referenceRange.low+'–'+l.referenceRange.high:'')+' · '+statusLabel(status(l))+' ['+(l.documentId||l.id)+']';
const rounded=(n:number)=>Math.round(n*10)/10;
export function buildConsultation(data:Store,clock:()=>number=()=>performance.now()):ConsultationSummary{
 const started=clock(),trace:Step[]=[],sections:SummarySection[]=[];
 const finish=(state:ConsultationSummary['state'],appointmentId?:string):ConsultationSummary=>({patientId:data.patient.id,appointmentId,sections,trace,state,elapsedMs:rounded(Math.max(0,clock()-started)),generatedAt:DEMO_NOW,mode:'local-deterministic'});
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')return finish('error');
 function run<T>(tool:string,label:string,reader:Reader<T>):T|undefined{const begin=clock();try{const result=reader.read(),ids=reader.ids(result);trace.push({tool,label,status:ids.length?'ok':'empty',count:ids.length,ids:[...new Set(ids)],ms:rounded(Math.max(0,clock()-begin))});return result;}catch{trace.push({tool,label,status:'error',count:0,ids:[],ms:rounded(Math.max(0,clock()-begin))});return undefined;}}
 const pid=data.patient.id;
 const a=run('getUpcomingAppointments','Consultar próximas citas',{read:()=>{const agenda=state(data);return data.appointments.filter(x=>x.patientId===pid&&Date.parse(x.startsAt)>=Date.parse(DEMO_NOW)&&(!agenda.details[x.id]||agenda.details[x.id].status==='scheduled')).sort((x,y)=>x.startsAt.localeCompare(y.startsAt)).slice(0,1);},ids:x=>x.map(v=>v.id)})?.[0];
 const lab=run('getConfirmedLaboratoryResults','Recuperar análisis confirmados',{read:()=>confirmedLabs(data).filter(x=>x.patientId===pid&&Number.isFinite(x.value)&&date(x.measuredAt)<=date(DEMO_NOW)),ids:x=>x.map(v=>v.id)})||[];
 const meds=run('getConfirmedMedications','Consultar medicamentos activos',{read:()=>data.medications.filter(x=>x.patientId===pid&&confirmed(x)),ids:x=>x.map(v=>v.id)})||[];
 const wear=run('getWearableObservations','Consultar actividad y sueño',{read:()=>wearableContext(data),ids:x=>[...x.wearables.records.map(v=>v.id),...Object.values(x.wearables.metrics).flatMap(m=>m.points.filter(p=>p.value!==null).map(p=>p.id)),...x.diary.map(n=>n.id)]});
 const clinical=run('evaluateMedicationSafety','Revisar referencias de seguridad',{read:()=>{const routes=Object.fromEntries(scannerRecords(data).map(m=>[m.id,{form:m.form}]));return safetyEngine.evaluate(toSafetyInput({medications:meds,medicationContext:routes}));},ids:x=>x.findings.map(v=>v.id)});
 const next=run('getRecordedFollowUps','Consultar seguimientos registrados',{read:()=>repeats(data),ids:x=>x.map(v=>v.id)})||[];
 const grouped=new Map<string,LabMeasurement[]>();for(const l of lab){const key=l.analyte+'|'+l.unit;grouped.set(key,[...(grouped.get(key)||[]),l]);}
 const latest=[...grouped.values()].map(rows=>rows.sort((x,y)=>x.measuredAt.localeCompare(y.measuredAt)).at(-1)!);
 const abnormal=latest.filter(x=>['low','high'].includes(status(x)));
 const hb=grouped.get('Hemoglobina|g/dL')||[];
 const diary=observations(data,{to:date(DEMO_NOW),limit:10});
 const medLine=(m:Medication)=>{const sc=medicationSchedule(data,m.id);return m.name+' · '+m.ingredients.map(i=>i.name+' '+i.strength+' '+i.unit).join(', ')+' · '+(sc?'Horario confirmado: '+sc.times.join(', '):m.schedule||'Dosis y frecuencia no registradas')+' ['+m.id+']';};
 const heading=(id:string,title:string,lines:string[])=>sections.push({id,title,lines:lines.length?lines:[missing]});
 heading('appointment','Próxima consulta',a?[a.title+' · '+a.startsAt+' · '+(a.location||'Lugar pendiente')+' ['+a.id+']']:['No hay una cita futura registrada.']);
 heading('labs','Resultados recientes',latest.map(fmt));
 heading('observations','Observaciones para tu consulta',[...diary.map(x=>'Nota de la paciente · '+x.date+': '+x.comment+' ['+x.id+']'),...abnormal.map(x=>x.analyte+': '+statusLabel(status(x))+' según la referencia del informe.'),...(hb.length>1?['Hemoglobina: '+hb[0].value+' → '+hb.at(-1)!.value+' g/dL ('+hb.map(x=>date(x.measuredAt)).join(', ')+'). El cambio no establece un diagnóstico.']:[])]);
 heading('medications','Medicamentos confirmados',meds.map(medLine));
 heading('wearable','Actividad y sueño',wear?[...wear.observations.filter(x=>!x.startsWith('Hemoglobina:')&&!x.startsWith('Cambio registrado:')),...wear.missing.filter(x=>!x.includes('hemoglobina')),'Samsung Health · datos simulados',...wear.limitations]:[]);
 const findings=clinical?.findings.filter(x=>x.reference?.verifiedAt&&['interaction','contraindication','precaution','duplicate'].includes(x.type))||[];
 heading('safety','Revisión de seguridad',[...(findings.length?findings.flatMap(f=>[f.combination+' · '+f.explanation,f.reference!.title+' · '+f.reference!.url,f.limitations]):[clinical?.message||'El servicio de seguridad no está disponible. No se realizó una revisión clínica.']),...(clinical?.findings.filter(f=>!f.reference).map(f=>f.explanation)||[]),...(clinical?[clinical.limitation]:[])]);
 heading('followup','Seguimiento registrado',next.map(x=>x.analyte+' · '+x.due+' · '+x.reason+' ['+(x.sourceDocumentId||x.id)+']'));
 heading('questions','Preguntas para consulta',[...(diary.some(x=>x.topic==='fatigue')?['¿Cómo podemos revisar el cansancio que anoté en mi diario junto con mis análisis, sin asumir una causa?']:[]),...(hb.length>1?['¿Qué importancia podría tener el cambio en mis niveles de hemoglobina?']:[]),...(wear?.questions.filter(q=>!q.includes('hemoglobina'))||[]),...(meds.length?['¿Hay información sobre mis medicamentos que deberíamos revisar durante esta consulta?']:[])]);
 heading('limits','Alcance',['Resumen de información registrada; no establece un diagnóstico ni indica cambios de tratamiento.','Datos ficticios. Revisa el documento con tu profesional de salud. La concentración no equivale a una dosis indicada.']);
 const failed=trace.some(t=>t.status==='error');const has=!!a||lab.length>0||meds.length>0||!!wear?.wearables.records.length;
 return finish(failed?'error':has?'success':'empty',a?.id);
}
export function summaryText(s:ConsultationSummary){return ['Mi Salud — Resumen para consulta','Mariana · Perfil ficticio',...s.sections.flatMap(x=>['',x.title,...x.lines.map(v=>'• '+v)])].join('\n');}
export function saveSummary(data:Store,s:ConsultationSummary){if(!data.patient.fictional||data.patient.id!==s.patientId||s.state!=='success')throw Error('No se guardó.');(data as Extended).consultationSummaryV1=structuredClone(s);}
export function savedSummary(data:Store){const s=(data as Extended).consultationSummaryV1;return s?.patientId===data.patient.id?structuredClone(s):undefined;}
export const requiredSections=['appointment','labs','observations','medications','wearable','safety','followup','questions','limits'] as const;
