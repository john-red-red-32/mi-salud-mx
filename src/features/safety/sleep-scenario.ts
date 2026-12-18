import type {Store,LabMeasurement,MedicalDocument,WearableObservation,HealthObservation} from '../../contracts.js';
import {blank,prepare,commit,confirmedLabs,details} from '../records/service.js';
import {selectedNights} from '../wearable/metrics.js';
type Slice={labs:LabMeasurement[];documents:MedicalDocument[];wearable:WearableObservation[];symptoms:HealthObservation[]};
type State={active:'original'|'sleep';originalWearable:WearableObservation[];sleep?:Slice};
type Extended=Store & {sleepSafetyScenario?:State};
const docId='sleep-safety-cbc',prefix='sleep-safety-',date='2026-12-09';
const relevant=(n:WearableObservation)=>n.patientId==='mariana-demo'&&n.source==='mock'&&n.date>='2026-12-01'&&n.date<='2026-12-07';
export function scenarioActive(data:Store){return (data as Extended).sleepSafetyScenario?.active==='sleep';}
export function setSleepScenario(data:Store,enabled:boolean){
 if(!data.patient.fictional||data.patient.id!=='mariana-demo'||scenarioActive(data)===enabled)return;
 const d=data as Extended;
 if(enabled){
  const saved=d.sleepSafetyScenario?.sleep;
  const originalWearable=data.wearable.filter(relevant);
  d.sleepSafetyScenario={active:'sleep',originalWearable:structuredClone(originalWearable),sleep:saved};
  data.wearable=data.wearable.filter(n=>!relevant(n));
  if(saved){data.documents.push(...saved.documents);data.labs.push(...saved.labs);data.wearable.push(...saved.wearable);data.healthObservations=[...(data.healthObservations||[]),...saved.symptoms];return;}
  const lab='Laboratorio Muestra Mi Salud',fields={...blank(),title:'Biometría hemática · escenario ficticio de sueño',date,provider:lab,type:'Laboratorio',notes:'Muestra ficticia independiente del escenario de cansancio.',readings:[{name:'Hematocrito',value:'55',unit:'%',low:'36',high:'46'},{name:'Hemoglobina',value:'18.3',unit:'g/dL',low:'12',high:'16'},{name:'Eritrocitos',value:'6.1',unit:'10^6/µL',low:'4.0',high:'5.2'},{name:'VCM',value:'90.2',unit:'fL',low:'80',high:'100'}].map(x=>({...x,collected:date,reported:date,lab,kind:'numeric' as const}))};
  commit(data,prepare([]),fields,['Laboratorio','Hematología'],docId,date+'T12:00:00-06:00');
  const recorded=[400,380,420,390,410,400,0],below=[120,114,126,117,123,120,0];
  for(let i=0;i<7;i++)data.wearable.push({id:prefix+'night-'+i,patientId:data.patient.id,date:'2026-12-0'+(i+1),source:'mock',sleepMinutes:450,snoringObserved:i!==6,snoringMinutes:i===6?0:45,oxygen:recorded[i]?{threshold:90,recordedMinutes:recorded[i],belowMinutes:below[i]}:null});
  data.healthObservations=[...(data.healthObservations||[]),{id:prefix+'symptom',patientId:data.patient.id,date,topic:'sleep',comment:'Me despierto varias veces durante la noche. (Relato ficticio)',source:'patient-reported',fictional:true}];
 }else{
  const state=d.sleepSafetyScenario!;
  state.sleep={labs:data.labs.filter(l=>l.documentId===docId),documents:data.documents.filter(x=>x.id===docId),wearable:data.wearable.filter(relevant),symptoms:(data.healthObservations||[]).filter(x=>x.id.startsWith(prefix))};
  data.labs=data.labs.filter(l=>l.documentId!==docId);data.documents=data.documents.filter(x=>x.id!==docId);data.wearable=[...data.wearable.filter(n=>!relevant(n)),...state.originalWearable];data.healthObservations=(data.healthObservations||[]).filter(x=>!x.id.startsWith(prefix));state.active='original';
 }
}
export function contextFromStore(data:Store){
 const labs=confirmedLabs(data).filter(l=>data.documents.some(d=>d.id===l.documentId&&!details(d)?.archived)).map(l=>({...l,confirmed:true}));
 return {labs,nights:selectedNights(data,7),symptoms:(data.healthObservations||[]).filter(x=>x.patientId===data.patient.id&&x.fictional&&x.source==='patient-reported'&&x.topic==='sleep')};
}
