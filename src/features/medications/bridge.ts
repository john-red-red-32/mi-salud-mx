import type {Store,Medication} from '../../contracts.js';
import type {FeatureView} from '../shared.js';
import {el,button,alert} from '../../ui.js';
import {mountMedicationScanner,type ScannerRecord} from '../../../features/medication-scanner/ui.mjs';
import {safetyEngine,type Finding} from '../../../features/medication-safety/core.mjs';
import {createSafetyHandoff} from '../../../features/medication-safety/handoff.mjs';
import {createVoiceView} from '../voice/index.js';
import {integratedVoiceServices} from '../voice/runtime.js';
import {updateInventory,DEMO_NOW,state as agendaState,persist as persistAgenda,refill,type Unit} from '../appointments/service.js';
import {scannerRecords,treatmentStatus,metadata,type Extended} from './model.js';
import {safetyHistory} from '../safety/history.js';
import {medicationSafety,rememberSafety,renderSafetyAlerts,renderHistoricalAlerts} from '../safety/persistent.js';
export {scannerRecords,treatmentStatus,historicalSafetyContext} from './model.js';
let startScanner=false;
export function requestScanner(){startScanner=true;}
export function applyScannerRecords(data:Store,records:ScannerRecord[]){
 if(data.patient.fictional!==true||data.patient.id!=='mariana-demo')throw Error('Solo datos ficticios.');
 rememberSafety(data);
 const previous=metadata(data);const priorMedications=data.medications.filter(m=>m.patientId===data.patient.id);const oldStatus=new Map(scannerRecords(data).map(m=>[m.id,treatmentStatus(m)]));const agenda=agendaState(data);const meds:Medication[]=records.filter(m=>m.confirmed&&m.ingredients.length&&m.ingredients.every(i=>i.name&&Number.isFinite(Number(i.strength))&&Number(i.strength)>0&&i.unit)).map(m=>({id:m.id,patientId:data.patient.id,name:m.brand||m.generic||m.ingredients[0].name,ingredients:m.ingredients.map(i=>({name:i.name,strength:Number(i.strength),unit:i.unit,confirmedAt:m.confirmedAt})),status:treatmentStatus(m)==='taking'?'active':'inactive',schedule:m.schedule||undefined}));
 data.medications=[...data.medications.filter(m=>m.patientId!==data.patient.id),...meds,...priorMedications.filter(m=>!meds.some(x=>x.id===m.id))];(data as Extended).scannerV1=structuredClone(records);
 for(const m of records){if(treatmentStatus(m)==='taking'||oldStatus.get(m.id)===treatmentStatus(m))continue;for(const e of agenda.events){if(e.targetId===m.id&&(e.kind==='medication'||e.kind==='refill')&&['pending','read'].includes(e.status))e.status='cancelled';}}
 persistAgenda(data,agenda);
 rememberSafety(data);
 for(const m of records){if(treatmentStatus(m)!=='taking'||m.remaining===''||m.remaining===previous.find(x=>x.id===m.id)?.remaining)continue;const unit=m.form.toLowerCase().includes('tableta')?'tabletas':m.form.toLowerCase().includes('cápsula')?'cápsulas':undefined;const quantity=Number(m.remaining.replace(',','.'));if(unit&&Number.isFinite(quantity)&&quantity>=0){try{updateInventory(data,m.id,quantity,unit,DEMO_NOW,'correction');}catch{/* agenda remains authoritative if units differ */}}}
}
export function medicationRefill(data:Store,id:string){return refill(data,id,DEMO_NOW);}
export const view:FeatureView=ctx=>{
 const root=el('div','ms-feature');const records=scannerRecords(ctx.data);
 let serialized=JSON.stringify(records);
 const storage={getItem:()=>serialized,setItem:(_key:string,value:string)=>{serialized=value;}};
 const handoff=createSafetyHandoff(safetyEngine,{patientId:ctx.data.patient.id,fictional:ctx.data.patient.fictional,history:()=>safetyHistory(ctx.data),baseServices:integratedVoiceServices(ctx.data)});
 const openVoice=(report:ReturnType<typeof medicationSafety>)=>{handoff.accept(report);const result=handoff.openReview();if(!result)return;mount.destroy();root.replaceChildren(button('Volver a mis medicamentos',()=>{ctx.go('medications');void ctx.update(()=>{});},'button secondary'),createVoiceView(result)(ctx));};
 const mount=mountMedicationScanner(root,{patientId:ctx.data.patient.id,storage,embedded:true,refillFor:id=>medicationRefill(ctx.data,id),inventoryFor:id=>agendaState(ctx.data).inventory.find(i=>i.medicationId===id),onInventory:(id,quantity,unit,reason)=>ctx.update(d=>updateInventory(d,id,quantity,unit as Unit,DEMO_NOW,reason)),onPharmacy:()=>ctx.go('commercial'),renderAlerts:target=>target.append(renderSafetyAlerts(medicationSafety(ctx.data),openVoice)),renderHistoryAlerts:(target,id)=>target.append(renderHistoricalAlerts(ctx.data,id)),previewOnly:location.hostname.endsWith('.workers.dev')||location.hostname.endsWith('.pages.dev'),
 safetyAdapter:request=>handoff.scannerAdapter({candidate:request.candidate,medications:request.medications,historicalMedications:request.historicalMedications}),
 onExplain:raw=>{const result=handoff.open(raw as Finding);if(!result){root.prepend(alert('No hay una alerta verificada para explicar.'));return;}mount.destroy();root.replaceChildren(button('Volver a mis medicamentos',()=>{ctx.go('medications');void ctx.update(()=>{});},'button secondary'),createVoiceView(result)(ctx));},
 onChange:next=>{void ctx.update(d=>applyScannerRecords(d,next)).catch(()=>root.prepend(alert('No pudimos guardar los cambios.')));}
 });
 if(startScanner){startScanner=false;mount.openScanner();}
 let seen=false;const observer=new MutationObserver(()=>{if(root.isConnected)seen=true;else if(seen){observer.disconnect();mount.destroy();handoff.clear();}});observer.observe(document.body,{childList:true,subtree:true});
 return root;
};
