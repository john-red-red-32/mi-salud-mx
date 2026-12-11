import {medicationSafety,clinicalFindings} from '../safety/persistent.js';
import type {Store} from '../../contracts.js';
import {makeDemoServices,noData,type Result,type Services,type Tool} from './engine.js';
import {wearableContext,consultationText,voiceAnswer} from '../wearable/service.js';
import {confirmedLabs} from '../records/service.js';
import {researchRead} from '../research/integration.js';
import {refill,DEMO_NOW} from '../appointments/service.js';
import {readTreatmentHistory} from '../medications/history.js';
// The integrated view reads the shared Store and real feature services. No fallback to a cached clinical finding.
export function integratedVoiceServices(data:Store):Services{
 const base=makeDemoServices(data);
 const source='Expediente confirmado y Samsung Health simulado · datos ficticios';
 return {read(tool:Tool,id?:string):Result{
  if(!data.patient.fictional||data.patient.id!=='mariana-demo')return noData('unavailable');
  if(tool==='getMedicationDetails'&&id?.startsWith('history'))return readTreatmentHistory(data,id);
  if(tool==='getMedicationSafetyFinding'||tool==='preparePharmacistQuestion'){const report=medicationSafety(data);const findings=clinicalFindings(report).filter(f=>!id||id==='medication-safety-review'||id===f.id);if(!findings.length)return noData();const body=findings.map(f=>f.combination+': '+f.explanation+' '+f.limitations+' '+f.reference?.url).join('\n');return {status:'ok',text:tool==='preparePharmacistQuestion'?'Claro. Te preparé una pregunta.':body,card:{title:tool==='preparePharmacistQuestion'?'Pregunta para tu farmacéutico':'Alertas de seguridad',body:tool==='preparePharmacistQuestion'?findings.map(f=>f.question).join('\n'):body,url:findings[0].reference?.url},data:{findings}};}
  if(tool==='getResearchInterests')return researchRead(data,id?'getResearchPublication':tool,id);
  if(tool==='getRefillEstimate'){
   const rows=data.medications.filter(m=>m.patientId===data.patient.id&&m.status==='active').map(m=>({name:m.name,forecast:refill(data,m.id,DEMO_NOW)})).filter(x=>x.forecast.status==='estimated');
   return rows.length?{status:'ok',text:rows.map(x=>x.name+' · reposición estimada: '+x.forecast.depletion+' (no es una indicación de dosis).').join(' '),data:rows}:noData();
  }
  if(tool==='getLaboratoryResults'||tool==='getLaboratoryTrend'||tool==='getWearableSummary'||tool==='getContextualInsight'||tool==='prepareConsultationSummary'){
   const i=wearableContext(data),w=i.wearables;
   if(tool==='getContextualInsight'){if(id&&id!=='fatigue-demo')return noData();return {status:'ok',text:voiceAnswer(i,'fatigue').answer,card:{title:'Observaciones para tu consulta',body:[...i.observations,...i.missing,...i.limitations].join('\n'),source},data:i};}
   if(tool==='prepareConsultationSummary'){if(id&&id!=='fatigue-demo')return noData();return {status:'ok',text:'Te preparé un resumen para llevar a tu consulta.',card:{title:'Resumen para consulta',body:consultationText(i),source},data:i};}
   if(tool==='getWearableSummary'){if(id&&id!=='sleep-week'||w.averageSleepMinutes===null)return noData();const body=voiceAnswer(i,'sleep').answer+' '+voiceAnswer(i,'snoring').answer;return {status:'ok',text:body,card:{title:'Sueño registrado · simulación',body:body+' '+i.limitations[1],source},data:w};}
   const rows=i.trend.records.filter(l=>!id||id==='hemoglobin'||id===l.id);if(!rows.length)return noData();const body=rows.map(l=>l.date+' · '+l.value+' '+l.unit+' · '+l.source).join('\n');return {status:'ok',text:body,card:{title:'Hemoglobina · resultados confirmados',body,source},data:rows};
  }
  if(tool==='getMedicalRecords'){const result=base.read(tool,id);if(result.status!=='ok')return result;return {...result,data:confirmedLabs(data).filter(l=>!id||l.documentId===id)};}
  return base.read(tool,id);
 }};
}
