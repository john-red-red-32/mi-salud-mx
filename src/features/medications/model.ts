import type {Store} from '../../contracts.js';
import type {ScannerRecord,TreatmentStatus,TreatmentHistory} from '../../../features/medication-scanner/ui.mjs';
export type Extended=Store & {scannerV1?:ScannerRecord[]};
export const treatmentStatus=(m:ScannerRecord):TreatmentStatus=>m.treatmentStatus||(m.archived?'unknown':'taking');
export function historicalSafetyContext(records:ScannerRecord[]):TreatmentHistory[]{return records.filter(m=>m.confirmed&&!['taking','pending'].includes(treatmentStatus(m))).map(m=>({id:m.id,brand:m.brand,generic:m.generic,ingredients:m.ingredients,form:m.form,treatmentStatus:treatmentStatus(m),startDate:m.startDate||null,changeDate:m.changeDate||null,changeSource:m.changeSource||'unknown',confirmedAt:m.confirmedAt||null}));}

export function metadata(data:Store){return (data as Extended).scannerV1||[];}
export function scannerRecords(data:Store):ScannerRecord[]{
 return data.medications.filter(m=>m.patientId===data.patient.id).map(m=>{
  const previous=metadata(data).find(x=>x.id===m.id);
  const confirmed=m.ingredients.length>0&&m.ingredients.every(i=>i.confirmedAt&&Number.isFinite(i.strength)&&i.strength>0);
  return {...{brand:m.name,generic:m.name,form:m.id==='warfarin'?'Tabletas':'',manufacturer:'',quantity:'',expiry:'',source:'manual',prescribedInstructions:'',schedule:'',prescriptionDate:'',prescriber:'',remaining:'',dailyUse:'',notes:''},...previous,id:m.id,brand:previous?.brand||m.name,ingredients:m.ingredients.map(i=>({name:i.name,strength:String(i.strength),unit:i.unit})),schedule:m.schedule||previous?.schedule||'',confirmed,confirmedAt:m.ingredients[0]?.confirmedAt||'',treatmentStatus:m.status==='active'?'taking':previous?.treatmentStatus&&previous.treatmentStatus!=='taking'?previous.treatmentStatus:'unknown',archived:m.status==='inactive'};
 });
}
