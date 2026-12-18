import type {Store} from '../../contracts.js';
import {selectedNights,metricSummary,metricLines,diary,diaryText,connected} from './metrics.js';
import {confirmedLabs,provenance} from '../records/service.js';
import {wearableEngine as e} from '../../../features/wearable-insights/core.mjs';
export function wearableContext(data:Store,concern=e.concern,range=7){
 const nights=selectedNights(data,range);
 const rows=nights.filter(n=>Number.isFinite(n.sleepMinutes)&&n.sleepMinutes>0&&n.sleepMinutes<=1440).flatMap(n=>{
 const end=new Date(Date.parse(n.date+'T12:00:00-06:00')).toISOString(),start=new Date(Date.parse(end)-(n.sleepMinutes+20)*60000).toISOString();
 const common={start,end,syncedAt:e.DEMO_NOW,source:'Samsung Health (simulado)',device:'Galaxy Watch ficticio',simulated:true,quality:'estimated',provenance:n.id};
 return [{...common,id:n.id+':sleep',type:'sleep',value:n.sleepMinutes,unit:'min'},...(n.snoringObserved===null?[]:[{...common,id:n.id+':snore',type:'snoring',value:n.snoringObserved?1:0,unit:'night'}])];
 });
 const wearables=e.summarize({status:connected(data)?'demo':'disconnected',records:e.ingest(rows).records},{from:nights[0]?.date||'2026-12-01',to:nights.at(-1)?.date||'2026-12-10'});
 const labs=confirmedLabs(data).filter(l=>l.analyte==='Hemoglobina').map(l=>({id:l.id,date:l.measuredAt,analyte:'hemoglobin',confirmed:true,value:l.value,unit:l.unit,source:(provenance(l)?.original.lab||'Expediente')+' · '+l.documentId,referenceInterval:l.referenceRange?{...l.referenceRange,unit:l.unit}:null}));
 const insight=e.contextualInsight({reportedConcern:concern,wearables,labs,medications:data.medications.filter(m=>m.status==='active'&&m.ingredients.length&&m.ingredients.every(i=>!!i.confirmedAt)).map(m=>({id:m.id,confirmed:true,name:m.name}))});
 const metrics=metricSummary(data,range),notes=diary(data);
 return {...insight,wearables:{...insight.wearables,metrics},diary:notes,observations:[...insight.observations,...metricLines(metrics),...notes.map(n=>'Relato de la paciente · '+n.date+' · '+diaryText(n.note))],limitations:[...insight.limitations,'El umbral de SpO₂ del 90% se usa solo para resumir los minutos registrados; no es un criterio diagnóstico.']};
}
export const consultationText=e.consultation;
export const voiceAnswer=e.voice;
