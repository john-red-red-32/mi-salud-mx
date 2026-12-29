import type {Store,Medication} from '../../contracts.js';
import type {FeatureView} from '../shared.js';
import {el,button,alert} from '../../ui.js';
import {mountMedicationScanner,type ScannerRecord,type TreatmentStatus,type TreatmentHistory} from '../../../features/medication-scanner/ui.mjs';
import {localizedFinding} from '../../../features/medication-safety/localization.mjs';
import {setSleepScenario,scenarioActive} from '../safety/sleep-scenario.js';
import {registeredContact} from '../care-team.js';
import {requestDoctorAppointment} from '../appointments/index.js';
import {safetyHistory} from '../safety/history.js';
import {safetyEngine,type Finding,type SafetyResult,type ScannerResult} from '../../../features/medication-safety/core.mjs';
import {createSafetyHandoff} from '../../../features/medication-safety/handoff.mjs';
import {createVoiceView} from '../voice/index.js';
import {integratedVoiceServices} from '../voice/runtime.js';
import {updateInventory,DEMO_NOW,state as agendaState,persist as persistAgenda,refill,type Unit} from '../appointments/service.js';
type Extended=Store & {scannerV1?:ScannerRecord[]};
export const treatmentStatus=(m:ScannerRecord):TreatmentStatus=>m.treatmentStatus||(m.archived?'unknown':'taking');
export function historicalSafetyContext(records:ScannerRecord[]):TreatmentHistory[]{return records.filter(m=>m.confirmed&&treatmentStatus(m)!=='taking'&&treatmentStatus(m)!=='pending-clarification').map(m=>({id:m.id,brand:m.brand,generic:m.generic,ingredients:m.ingredients,form:m.form,treatmentStatus:treatmentStatus(m) as TreatmentHistory['treatmentStatus'],startDate:m.startDate||null,changeDate:m.changeDate||null,changeSource:m.changeSource||'unknown',confirmedAt:m.confirmedAt||null}));}

let queuedDemo:'ibuprofen'|'diazepam'|undefined;
let startScanner=false;let startSafetyReview=false;
export function requestSafetyReview(){startSafetyReview=true;}
export function requestScanner(){startScanner=true;}
function metadata(data:Store){return (data as Extended).scannerV1||[];}
export function scannerRecords(data:Store):ScannerRecord[]{
 return data.medications.filter(m=>m.patientId===data.patient.id).map(m=>{
  const previous=metadata(data).find(x=>x.id===m.id);
  const confirmed=m.ingredients.length>0&&m.ingredients.every(i=>i.confirmedAt&&Number.isFinite(i.strength)&&i.strength>0);
  return {...{brand:m.name,generic:m.name,form:m.id==='warfarin'?'Tabletas':'',manufacturer:'',quantity:'',expiry:'',source:'manual',prescribedInstructions:'',schedule:'',prescriptionDate:'',prescriber:'',remaining:'',dailyUse:'',notes:''},...previous,id:m.id,brand:previous?.brand||m.name,ingredients:m.ingredients.map(i=>({name:i.name,strength:String(i.strength),unit:i.unit})),schedule:m.schedule||previous?.schedule||'',confirmed,confirmedAt:m.ingredients[0]?.confirmedAt||'',treatmentStatus:m.status==='active'?'taking':previous?.treatmentStatus&&previous.treatmentStatus!=='taking'?previous.treatmentStatus:(m as {treatmentStatus?:string}).treatmentStatus==='pending-clarification'?'pending-clarification':'unknown',archived:m.status==='inactive'};
 });
}
export function applyScannerRecords(data:Store,records:ScannerRecord[]){
 if(data.patient.fictional!==true||data.patient.id!=='mariana-demo')throw Error('Solo datos ficticios.');
 const previous=metadata(data);const priorMedications=data.medications.filter(m=>m.patientId===data.patient.id);const oldStatus=new Map(scannerRecords(data).map(m=>[m.id,treatmentStatus(m)]));const agenda=agendaState(data);const meds:Medication[]=records.filter(m=>m.confirmed&&m.ingredients.length&&m.ingredients.every(i=>i.name&&Number.isFinite(Number(i.strength))&&Number(i.strength)>0&&i.unit)).map(m=>({id:m.id,patientId:data.patient.id,name:m.brand||m.generic||m.ingredients[0].name,ingredients:m.ingredients.map(i=>({name:i.name,strength:Number(i.strength),unit:i.unit,confirmedAt:m.confirmedAt})),status:treatmentStatus(m)==='taking'?'active':'inactive',schedule:m.schedule||undefined,...(treatmentStatus(m)==='pending-clarification'?{treatmentStatus:'pending-clarification'}:{})}));
 data.medications=[...data.medications.filter(m=>m.patientId!==data.patient.id),...meds,...priorMedications.filter(m=>!meds.some(x=>x.id===m.id))];(data as Extended).scannerV1=structuredClone(records);
 for(const m of records){if(treatmentStatus(m)==='taking'||oldStatus.get(m.id)===treatmentStatus(m))continue;for(const e of agenda.events){if(e.targetId===m.id&&(e.kind==='medication'||e.kind==='refill')&&['pending','read'].includes(e.status))e.status='cancelled';}}
 persistAgenda(data,agenda);
 for(const m of records){if(treatmentStatus(m)!=='taking'||m.remaining===''||m.remaining===previous.find(x=>x.id===m.id)?.remaining)continue;const unit=/tableta|capleta/.test(m.form.toLowerCase())?'tabletas':m.form.toLowerCase().includes('cápsula')?'cápsulas':undefined;const quantity=Number(m.remaining.replace(',','.'));if(unit&&Number.isFinite(quantity)&&quantity>=0){try{updateInventory(data,m.id,quantity,unit,DEMO_NOW,'correction');}catch{/* agenda remains authoritative if units differ */}}}
}
export function medicationRefill(data:Store,id:string){return refill(data,id,DEMO_NOW);}
export const view:FeatureView=ctx=>{
 const root=el('div','ms-feature');const records=scannerRecords(ctx.data);
 let serialized=JSON.stringify(records);
 const storage={getItem:()=>serialized,setItem:(_key:string,value:string)=>{serialized=value;}};
 const baseServices=integratedVoiceServices(ctx.data);
 const makeHandoff=()=>createSafetyHandoff(safetyEngine,{patientId:ctx.data.patient.id,fictional:ctx.data.patient.fictional,history:()=>safetyHistory(ctx.data),baseServices});
 const handoff=makeHandoff();
 type ScopedFinding=Finding & {clinicalType?:string;reviewScope?:'current'|'pending';reviewKey?:string};
 const savedReviews=new Map<string,ReturnType<typeof makeHandoff>>();
 function reviewSaved(rows:ScannerRecord[]){
  savedReviews.clear();const active=rows.filter(m=>m.confirmed&&treatmentStatus(m)==='taking');
  const pending=rows.filter(m=>m.confirmed&&treatmentStatus(m)==='pending-clarification');
  const findings:ScopedFinding[]=[];const reports:(SafetyResult|ScannerResult)[]=[];
  const evaluate=(candidate:ScannerRecord,scope:'current'|'pending')=>{
   const key=scope==='current'?'current':candidate.id;const h=makeHandoff();savedReviews.set(key,h);
   const report=h.scannerAdapter({candidate:{...candidate,archived:false,treatmentStatus:scope==='pending'?'proposed':'taking'},medications:active.filter(m=>m.id!==candidate.id),historicalMedications:historicalSafetyContext(rows)});reports.push(report);
   for(const f of report.findings){if(!f.reference||scope==='pending'&&!f.medications.some(m=>m.id===candidate.id))continue;findings.push({...f,reviewScope:scope,reviewKey:key});}
  };
  if(active.length)evaluate(active[0],'current');for(const m of pending)evaluate(m,'pending');
  return {status:findings.length?'findings':reports.some(r=>r.status==='unavailable')?'unavailable':!reports.length||reports.some(r=>r.status==='insufficient')?'insufficient':'no-match',findings};
 }
 const mount=mountMedicationScanner(root,{patientId:ctx.data.patient.id,storage,embedded:true,refillFor:id=>medicationRefill(ctx.data,id),inventoryFor:id=>agendaState(ctx.data).inventory.find(i=>i.medicationId===id),onInventory:(id,quantity,unit,reason)=>ctx.update(d=>updateInventory(d,id,quantity,unit as Unit,DEMO_NOW,reason)),onPharmacy:()=>ctx.go('commercial','pharmacy-refills'),previewOnly:false,
 safetyAdapter:request=>handoff.scannerAdapter({candidate:request.candidate,medications:request.medications,historicalMedications:request.historicalMedications}),
 reviewSaved,scenarioActive:scenarioActive(ctx.data),onScenario:kind=>{if(kind!=='original')queuedDemo=kind;void ctx.update(d=>setSleepScenario(d,kind==='diazepam')).catch(()=>{queuedDemo=undefined;root.prepend(alert('No pudimos guardar los cambios.'));});},onDoctor:registeredContact(ctx.data,'doctor')?()=>{requestDoctorAppointment();ctx.go('appointments');}:undefined,
 onExplain:(raw,saved,all)=>{
  const requested=(all||[raw]) as ScopedFinding[];
  const verified=requested.flatMap(f=>{const h=saved?savedReviews.get(f.reviewKey||''):handoff;const result=h?.open(f);return result?[{f,result}]:[];});
  if(!verified.length||verified.length!==requested.length){root.prepend(alert('No hay una alerta verificada para explicar.'));return;}
  // Snapshot the verified reports before leaving the scanner. All links and explanations originate from canonical handoff results.
  const facts=verified.map(({f,result})=>({f,result,alert:result.services.read('getMedicationSafetyFinding',result.entry.id),question:result.services.read('preparePharmacistQuestion',result.entry.id)}));
  const entry=verified[0].result.entry;
  const scopedServices:import('../voice/engine.js').Services={read(tool,id){
   if(tool==='getMedicationSafetyFinding'||tool==='preparePharmacistQuestion'||(tool==='prepareConsultationSummary'&&facts.some(x=>x.f.type==='contextual'))){
    if(id!==entry.id&&tool!=='prepareConsultationSummary')return {status:'missing',text:'No hay una alerta verificada para explicar.'};
    const values=facts.map(x=>tool==='getMedicationSafetyFinding'?x.alert:tool==='prepareConsultationSummary'&&x.f.type==='contextual'?x.result.services.read('prepareConsultationSummary',x.result.entry.id):x.question).filter(x=>x.status==='ok');
    if(values.length!==facts.length)return {status:'unavailable',text:'No pude consultar todas las alertas.'};
    const cards=values.flatMap((x,i)=>{if(x.status!=='ok'||!x.card)return [];const f=facts[i].f,localized=localizedFinding(f);return [{...x.card,title:tool==='getMedicationSafetyFinding'?localized.title:x.card.title,body:tool==='getMedicationSafetyFinding'?localized.body:tool==='preparePharmacistQuestion'?localized.question:x.card.body,localized:true,references:localized.references}];});
    return {status:'ok',text:values.map(x=>x.text).join(' '),card:cards[0],data:{findings:facts.map(x=>x.f),cards}};
   }
   return baseServices.read(tool,id);
  }};
  mount.destroy();root.replaceChildren(button('Volver a mis medicamentos',()=>{ctx.go('medications');void ctx.update(()=>{});},'button secondary'),createVoiceView({entry,services:scopedServices})(ctx));
 },
 onChange:next=>{void ctx.update(d=>applyScannerRecords(d,next)).catch(()=>root.prepend(alert('No pudimos guardar los cambios.')));}
 });
 if(queuedDemo){const kind=queuedDemo;queuedDemo=undefined;mount.openDemo(kind);}else if(startScanner){startScanner=false;mount.openScanner();}else if(startSafetyReview){startSafetyReview=false;queueMicrotask(()=>root.querySelector<HTMLButtonElement>('.ms-saved-alerts>button')?.click());}
 let seen=false;const observer=new MutationObserver(()=>{if(root.isConnected)seen=true;else if(seen){observer.disconnect();mount.destroy();handoff.clear();savedReviews.clear();}});observer.observe(document.body,{childList:true,subtree:true});
 return root;
};
