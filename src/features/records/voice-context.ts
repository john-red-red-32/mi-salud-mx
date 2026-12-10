import type {Store} from '../../contracts.js';
import type {Services,Result,Tool} from '../voice/engine.js';
import {noData} from '../voice/engine.js';
import {recordVoiceData,recordVoiceSummary} from './history.js';

export function documentServices(data:Store,documentId:string):Services {
 return {read(tool:Tool,id?:string):Result{
  if(id&&id!==documentId)return noData();
  const record=recordVoiceData(data,documentId);
  if(!record||!data.patient.fictional)return noData();
  const source='Expediente confirmado · '+record.date+' · '+record.id;
  const status=(s:string)=>s==='low'?'Bajo':s==='high'?'Alto':s==='within'?'Dentro del intervalo':'Sin intervalo registrado';
  const rows=record.labs.map(l=>l.analyte+': '+(l.original?.value||l.value)+' '+(l.original?.unit||l.unit)+' · '+status(l.status)+(l.original?.low&&l.original?.high?' · Referencia del informe: '+l.original.low+'–'+l.original.high+' '+l.original.unit:''));
  const limitation='Estos resultados se comparan con el intervalo de su propio informe. No confirman un diagnóstico.';
  const body=[record.title+' · '+record.date,record.provider,...rows,limitation].filter(Boolean).join('\n');
  if(tool==='getMedicalRecords'||tool==='getLaboratoryResults')return {status:'ok',text:body,card:{title:record.title,body,source},data:record};
  if(tool==='getLaboratoryTrend'){
   if(!record.labs.length)return noData();
   const history=record.labs.map(l=>l.analyte+': '+l.history.map(h=>h.date+' · '+h.value+' '+h.unit+' ['+h.sourceDocumentId+']').join('; '));
   const text=[...rows,...history,limitation].join('\n');return {status:'ok',text,card:{title:'Tus resultados y su evolución',body:text,source},data:record.labs};
  }
  if(tool==='prepareConsultationSummary'){
   const text='Puedes preguntar: ¿Qué significado tienen estos resultados en mi contexto? ¿Hay algún seguimiento que deba discutir con mi médico?';
   return {status:'ok',text,card:{title:'Preguntas para tu consulta',body:recordVoiceSummary(data,documentId)||text,source}};
  }
  if(tool==='getPatientProfile')return {status:'ok',text:'Mariana · perfil ficticio'};
  return noData('unsupported');
 }};
}
