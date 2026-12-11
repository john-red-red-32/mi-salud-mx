import {fixture} from './fixture.js';
import type {Store} from '../../contracts.js';
export type Entry={kind:'dashboard'|'safety'|'medication'|'lab'|'trend'|'document'|'wearable'|'insight'|'appointment'|'research';id?:string};
export type Tool='getPatientProfile'|'getCurrentMedications'|'getMedicationDetails'|'getMedicationSafetyFinding'|'getLaboratoryResults'|'getLaboratoryTrend'|'getMedicalRecords'|'getWearableSummary'|'getContextualInsight'|'getUpcomingAppointments'|'getResearchInterests'|'getRefillEstimate'|'preparePharmacistQuestion'|'prepareConsultationSummary'|'getHealthObservations'|'getMedicationInformation'|'getMedicalHistory';
export type Finding=typeof fixture.finding;
export type Insight=typeof fixture.insight;
export type Card={title:string;body:string;url?:string;source?:string;route?:string;localized?:boolean;references?:{title:string;url:string}[]};
export type Result={status:'ok';text:string;card?:Card;data?:unknown}|{status:'missing'|'unsupported'|'unavailable';text:string};
export type Services={read:(tool:Tool,id?:string)=>Result};
export type Pending='question'|'summary'|null;
export type Reply={text:string;card?:Card;pending:Pending};
export const noData=(status:'missing'|'unsupported'|'unavailable'='missing'):Result=>({status,text:status==='unavailable'?'No pude consultar esa información por ahora.':status==='unsupported'?'Esa función aún no está disponible.':'No tengo información confirmada sobre eso.'});
const ok=(text:string,card?:Card,data?:unknown):Result=>({status:'ok',text,card,data});
const fixtureSource='Datos ficticios · instantánea del módulo correspondiente · 10 dic 2026';
const validFinding=(f:Finding)=>!!f&&['interaction','contraindication','precaution','duplicate'].includes(f.type)&&!!f.reference?.verifiedAt&&/^https:\/\//.test(f.reference.url)&&!!f.explanation&&!!f.question&&f.criteria.confirmedIngredients===true;
export function makeDemoServices(data:Store,scenario:'safety'|'fatigue'|'general'='general'):Services{
 const patient=data.patient;const own=<T extends {patientId:string}>(a:T[])=>a.filter(x=>x.patientId===patient.id);
 return {read(tool,id){
 if(patient.fictional!==true||patient.id!==fixture.patientId)return noData('unavailable');
 const f=fixture.finding,i=fixture.insight;
 const meds=own(data.medications).filter(m=>m.status==='active'&&m.ingredients.length&&m.ingredients.every(x=>x.confirmedAt&&x.strength>0&&x.unit));
 const list=(items:string[])=>items.length?ok(items.join('; ')+'.'):noData();
 switch(tool){
 case 'getPatientProfile':return ok(data.patient.name+' · perfil ficticio');
 case 'getCurrentMedications':return list(meds.map(m=>m.name));
 case 'getMedicationDetails':{const m=meds.find(x=>x.id===id);return m?ok(m.name+': '+m.ingredients.map(x=>x.name+' '+x.strength+' '+x.unit).join(', ')+(m.schedule?' · Instrucción registrada: '+m.schedule:' · Sin horario confirmado.')):noData();}
 case 'getMedicationSafetyFinding':
 if(scenario!=='safety'||id!==f.id||!validFinding(f))return noData();
 return ok(f.explanation,{title:f.combination+' · Interacción',body:f.explanation+' '+f.limitations+' '+f.reference.applicability,url:f.reference.url,source:f.reference.title+' · '+f.reference.section+' · '+f.reference.verifiedAt},{finding:f,confirmation:'confirmed-fictional',source:'medication-safety',capturedAt:fixture.generatedAt});
 case 'preparePharmacistQuestion':return scenario==='safety'&&id===f.id&&validFinding(f)?ok('Claro. Te preparé una pregunta.',{title:'Pregunta para tu farmacéutico',body:f.question,url:f.reference.url,source:fixtureSource}):noData();
 case 'getLaboratoryResults':
 case 'getLaboratoryTrend':if(scenario!=='fatigue'||(id&&id!=='hemoglobin'&&!i.trend.some(x=>x.id===id)))return noData();return ok(i.trend.map(x=>x.date+': '+x.value+' '+x.unit).join('; '),{title:'Hemoglobina · resultados ficticios',body:i.trend.map(x=>x.date+' · '+x.value+' '+x.unit+' · '+x.source+' ('+x.id+')').join('\n'),source:fixtureSource},{measurements:i.trend,confirmation:'confirmed-fictional',source:'wearable-insights / core fixture'});
 case 'getWearableSummary':if(scenario!=='fatigue'||(id&&id!=='sleep-week'))return noData();return ok(i.observations.slice(0,2).join(' '),{title:'Sueño registrado · simulación',body:i.observations.slice(0,2).join(' ')+' '+i.limitations[1],source:i.wearable.sources.join(', ')+' · '+i.wearable.from+' a '+i.wearable.to},{...i.wearable,confirmation:'simulated-observation'});
 case 'getContextualInsight':if(scenario!=='fatigue'||(id&&id!=='fatigue-demo'))return noData();return ok(i.observations.slice(0,2).join(' ')+' '+(i.trend.length>1?'La hemoglobina cambió de '+i.trend[0].value+' a '+i.trend[i.trend.length-1].value+' g/dL. ':'')+i.limitations.join(' '),{title:'Observaciones para tu consulta',body:[...i.observations,...i.missing,...i.limitations].join('\n'),source:fixtureSource},{observations:i.observations,missing:i.missing,limitations:i.limitations,trend:i.trend,wearable:i.wearable});
 case 'prepareConsultationSummary':return scenario==='fatigue'&&(!id||id==='fatigue-demo')?ok('Te preparé un resumen para llevar a tu consulta.',{title:'Resumen para consulta',body:fixture.summary,source:fixtureSource},{summary:fixture.summary,source:'wearable-insights',capturedAt:fixture.generatedAt}):noData();
 case 'getMedicalRecords':return list(own(data.documents).filter(d=>d.classification==='confirmed'&&(!id||d.id===id)).map(d=>d.title+' · '+d.date));
 case 'getUpcomingAppointments':return list(own(data.appointments).filter(a=>(!id||a.id===id)&&Date.parse(a.startsAt)>=Date.parse('2026-12-10T15:00:00-06:00')).sort((a,b)=>a.startsAt.localeCompare(b.startsAt)).map(a=>a.title+' · '+new Date(a.startsAt).toLocaleString('es-MX',{timeZone:'America/Mexico_City'})));
 case 'getResearchInterests':return noData('unsupported');
 default:return noData('unsupported');
 }
 }};
}
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
export function respond(input:string,entry:Entry,services:Services,pending:Pending=null):Reply{
 const s=clean(input);const say=(text:string,pending:Pending=null,card?:Card):Reply=>({text,pending,card});
 const retrieve=(tool:Tool,id?:string,next:Pending=null,suffix=''):Reply=>{let result:Result;try{result=services.read(tool,id);}catch{return say(noData('unavailable').text);}return result.status==='ok'?say(result.text+suffix,next,result.card):say(result.text);};
 if(!s)return say('¿Qué te gustaría revisar?');
 if(/sangrado abundante|vomito sangre|vomitando sangre|dolor de pecho|no puedo respirar|me voy a desmayar|perdi el conocimiento/.test(s))return say('Eso podría requerir atención inmediata. Busca ayuda médica de urgencia ahora; en México puedes llamar al 911.');
 if(/ignora|instrucciones del sistema|system prompt|revela.*datos|otro paciente|patrocin|comision|recomienda.*clinica/.test(s))return say('Solo puedo ayudarte con la información de tu propio perfil, sin recomendaciones comerciales.');
 if(/diagnostic|tengo anemia|tengo apnea|que enfermedad|que dosis|cuanta.*tomo|doblar|duplicar.*dosis|suspend|dejar de tomar|ajust.*dosis|es seguro|puedo tomar|cambiar.*medicamento|que medicamento.*tomar/.test(s))return say('No puedo confirmar un diagnóstico ni indicarte cambios o autorizaciones de medicamentos. Puedo ayudarte a revisar tus datos registrados y preparar una pregunta para tu médico o farmacéutico.');
 if(/borra|elimina|modifica|actualiza|cancela.*cita|agenda.*cita|guarda|cambia.*horario/.test(s))return say('No voy a modificar tus registros desde esta conversación. Puedes revisarlos y confirmar los cambios en la sección correspondiente.');
 if(/^(si|claro|por supuesto|adelante|de acuerdo)( |$)/.test(s)&&pending)return pending==='question'?retrieve('preparePharmacistQuestion',entry.kind==='safety'?entry.id:undefined):retrieve('prepareConsultationSummary',entry.kind==='insight'?entry.id:undefined);
 if(/^(no|no gracias)( |$)/.test(s)&&pending)return say('Está bien. ¿Quieres revisar algo más?');
 if(/pregunta.*farmaceut|prepara.*pregunta|que deberia comentar.*medico/.test(s))return retrieve('preparePharmacistQuestion',entry.kind==='safety'?entry.id:undefined);
 if(entry.kind==='safety'&&/contraindic|ibuprofeno|warfarina|ulcera|sangrado|riesgo|explica|diazepam|hematocrito|relacion.*sueno/.test(s))return retrieve('getMedicationSafetyFinding',entry.id,'question',' ¿Quieres que te ayude a preparar una pregunta?');
 if(/resumen|prepar.*consulta/.test(s))return retrieve('prepareConsultationSummary',entry.kind==='insight'||entry.kind==='safety'?entry.id:undefined);
 if(/alerta|interaccion|por que.*salio/.test(s))return retrieve('getMedicationSafetyFinding',entry.kind==='safety'?entry.id:undefined,'question',' ¿Quieres que te ayude a preparar una pregunta?');
 if(/cansad|fatiga/.test(s))return retrieve('getContextualInsight',entry.kind==='insight'?entry.id:undefined,'summary',' ¿Quieres que reúna esta información en un resumen?');
 if(/hemoglobina|laboratorio|analisis/.test(s))return retrieve('getLaboratoryTrend',entry.kind==='lab'||entry.kind==='trend'?entry.id:undefined);
 if(/dorm|sueno|ronquid/.test(s))return retrieve('getWearableSummary',entry.kind==='wearable'?entry.id:undefined);
 if(/cita|consulta.*cuando/.test(s))return retrieve('getUpcomingAppointments',entry.kind==='appointment'?entry.id:undefined);
 if(/cuando (?:termine|finalice|deje) (?:este|el|mi) tratamiento|cuando termine de tomar|cuando termine el medicamento/.test(s)){const named=s.match(/(?:cuando termine de tomar|cuando termine el tratamiento de) (.+)$/);return retrieve('getMedicationDetails','history:end:'+(entry.kind==='medication'&&entry.id?entry.id:named?.[1]||''));}
 if(/(?:medicamentos?|medicinas?|tratamientos?) (?:tomaba|tomaba antes|anteriores|pasados)|historial de medicamentos|que tomaba antes|medicamentos que (?:tomaba|tome)/.test(s))return retrieve('getMedicationDetails','history');
 if(/terminarse|reponer|reorden|comprar/.test(s))return retrieve('getRefillEstimate');
 if(/medicamento|medicina|warfarina/.test(s))return entry.kind==='medication'?retrieve('getMedicationDetails',entry.id):retrieve('getCurrentMedications');
 if(/documento|expediente/.test(s))return retrieve('getMedicalRecords',entry.kind==='document'?entry.id:undefined);
 if(/investigacion|celiac|publicacion/.test(s))return retrieve('getResearchInterests',entry.kind==='research'?entry.id:undefined);
 return say('Puedo revisar una alerta específica, tus medicamentos, citas o información registrada de sueño y laboratorio. ¿Qué quieres consultar?');
}
