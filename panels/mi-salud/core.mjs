import { seed, sleepSummary } from './fixture.mjs';
import { safetyEngine } from './safety.mjs';
import { manifest } from './manifest.mjs';
export const key='consultation-v1';
const fictional=true;
const now='2026-12-10T18:00:00-06:00';
const disclaimer='Datos ficticios. No establece un diagnóstico ni indica cambios de tratamiento.';
const source='Expediente ficticio de Mi Salud (datos registrados)';
const names=Object.fromEntries(manifest.agent.actions.map(a=>[a.name,a]));
export function valid(s,v){
 switch(s.type){
 case 'object':return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>Object.hasOwn(s.properties||{},k))&&(s.required||[]).every(k=>Object.hasOwn(v,k))&&Object.entries(v).every(([k,x])=>valid(s.properties[k],x));
 case 'array':return Array.isArray(v)&&v.length<=s.maxItems&&v.every(x=>valid(s.items,x));
 case 'string':return typeof v==='string'&&v.length<=s.maxLength&&(!s.enum||s.enum.includes(v));
 case 'number':return typeof v==='number'&&Number.isFinite(v);
 case 'boolean':return typeof v==='boolean';
 default:return false;
 }
}
export function medications(){return {fictional,medications:seed.medications.filter(m=>m.status==='active'&&m.ingredients.every(i=>i.confirmedAt)).flatMap(m=>m.ingredients.map(i=>({name:m.name,strength:i.strength,unit:i.unit,schedule:m.schedule||'Sin horario confirmado'})))}}
export function laboratories(){const measurements=seed.labs.filter(l=>l.analyte==='Hemoglobina').sort((a,b)=>a.measuredAt.localeCompare(b.measuredAt)).map(l=>({date:l.measuredAt,value:l.value,unit:l.unit}));return {fictional,analyte:'Hemoglobina',measurements,change:Number((measurements.at(-1).value-measurements[0].value).toFixed(2)),source}}
export function sleep(){const x=sleepSummary(seed.wearable);return {fictional,source:'Samsung Health (simulado)',averageMinutes:x.average,nights:seed.wearable.length,snoringNights:x.snoring,observedNights:x.observed,limitation:'La duración registrada no demuestra la calidad del sueño; los ronquidos no establecen un diagnóstico.'}}
export function appointments(){return {fictional,appointments:seed.appointments.filter(a=>Date.parse(a.startsAt)>=Date.parse(now)).sort((a,b)=>a.startsAt.localeCompare(b.startsAt)).map(a=>({title:a.title,startsAt:a.startsAt,location:a.location||'Sin ubicación'}))}}
export function safety(scenario){const meds=seed.medications.map(m=>({id:m.id,brand:m.name,archived:m.status!=='active',confirmed:m.ingredients.every(i=>!!i.confirmedAt),ingredients:m.ingredients}));if(scenario==='ibuprofen_warfarin'){// Explicitly confirmed oral demonstration, never a real patient scan.
 meds[0]={...meds[0],route:'oral'};meds.push({id:'candidate',confirmed:true,route:'oral',ingredients:[{name:'ibuprofeno',strength:400,unit:'mg'}]});}
 const r=safetyEngine.evaluate({medications:meds});return {fictional,scenario,status:r.status,complete:r.complete,message:r.message,limitation:r.limitation,findings:r.findings.filter(f=>f.reference).map(f=>({type:f.type,combination:f.combination,explanation:f.explanation,referenceTitle:f.reference.title,referenceUrl:f.reference.url,referenceSection:f.reference.section,verifiedAt:f.reference.verifiedAt,jurisdiction:f.reference.jurisdiction,limitations:f.limitations})),missing:r.findings.filter(f=>!f.reference).map(f=>f.explanation)}}
const date=s=>new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Mexico_City'}).format(new Date(s));
export function sections(){const l=laboratories(),s=sleep(),a=appointments().appointments[0];return [medications().medications.map(m=>m.name+' · '+m.strength+' '+m.unit+' (concentración; '+m.schedule+')').join('; '),'Hemoglobina: '+l.measurements.map(p=>p.date+' · '+p.value+' '+p.unit).join('; ')+'. Cambio registrado: '+l.change+' g/dL. Fuente: '+l.source+'.','Sueño: '+Math.floor(s.averageMinutes/60)+' h '+s.averageMinutes%60+' min en '+s.nights+' noches; ronquidos en '+s.snoringNights+' de '+s.observedNights+'. '+s.source+'. '+s.limitation,a? a.title+' · '+date(a.startsAt)+' · '+a.location:'Sin citas disponibles.']}
export function briefing(){const review=safety('current');return {fictional,patient:seed.patient.name,status:'saved',sections:[...sections(),'Revisión de medicamentos: '+review.message+' '+review.missing.join(' ')+' '+review.limitation,'Preguntas para consulta: ¿Qué importancia tiene el cambio registrado de hemoglobina? ¿Conviene revisar el sueño y los ronquidos? ¿Podemos confirmar el horario y los antecedentes de medicamentos?',disclaimer],generatedAt:new Date().toISOString()}}
const empty=()=>({fictional,patient:seed.patient.name,status:'empty',sections:[],generatedAt:''});
export async function run(action,input,storage){const a=Object.hasOwn(names,action)?names[action]:null;if(!a||!valid(a.input,input))throw Error('invalid_input');let result;
switch(action){
case 'get_patient_summary':result={fictional,patient:seed.patient.name,sections:sections()};break;
case 'get_current_medications':result=medications();break;
case 'get_laboratory_trend':result=laboratories();break;
case 'get_sleep_summary':result=sleep();break;
case 'get_upcoming_appointments':result=appointments();break;
case 'check_medication_interactions':result=safety(input.scenario);break;
case 'prepare_consultation_summary':{const next=briefing();await storage.set(key,next);return {ok:true,revision:'summary-'+Date.now()}}
case 'read_consultation_summary':{const saved=await storage.get(key);result=saved&&valid(a.output,saved)?saved:empty();break;}
}
if(!valid(a.output,result))throw Error('invalid_output:'+action);return result;}
