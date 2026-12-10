import type {Store} from '../../contracts.js';
import {confirmedLabs,provenance} from '../records/service.js';
import {wearableEngine as e} from '../../../features/wearable-insights/core.mjs';
export function wearableContext(data:Store,concern=e.concern,range=7){
 const nights=data.wearable.filter(n=>n.patientId===data.patient.id&&n.source==='mock').sort((a,b)=>a.date.localeCompare(b.date)).slice(-range);
 const rows=nights.flatMap(n=>{
 const end=new Date(Date.parse(n.date+'T12:00:00-06:00')).toISOString(),start=new Date(Date.parse(end)-(n.sleepMinutes+20)*60000).toISOString();
 const common={start,end,syncedAt:e.DEMO_NOW,source:'Samsung Health (simulado)',device:'Galaxy Watch ficticio',simulated:true,quality:'estimated',provenance:n.id};
 return [{...common,id:n.id+':sleep',type:'sleep',value:n.sleepMinutes,unit:'min'},...(n.snoringObserved===null?[]:[{...common,id:n.id+':snore',type:'snoring',value:n.snoringObserved?1:0,unit:'night'}])];
 });
 const wearables=e.summarize({status:'demo',records:e.ingest(rows).records},{from:nights[0]?.date||'2026-12-01',to:nights.at(-1)?.date||'2026-12-10'});
 const labs=confirmedLabs(data).filter(l=>l.analyte==='Hemoglobina').map(l=>({id:l.id,date:l.measuredAt,analyte:'hemoglobin',confirmed:true,value:l.value,unit:l.unit,source:(provenance(l)?.original.lab||'Expediente')+' · '+l.documentId,referenceInterval:l.referenceRange?{...l.referenceRange,unit:l.unit}:null}));
 return e.contextualInsight({reportedConcern:concern,wearables,labs,medications:data.medications.filter(m=>m.status==='active'&&m.ingredients.length&&m.ingredients.every(i=>!!i.confirmedAt)).map(m=>({id:m.id,confirmed:true,name:m.name}))});
}
export const consultationText=e.consultation;
export const voiceAnswer=e.voice;
