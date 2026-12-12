import type {Store} from '../../contracts.js';
import {scannerRecords,treatmentStatus,metadata} from '../medications/records.js';
import {safetyHistory} from '../safety/history.js';
import {safetyEngine,type Medication as ClinicalMedication} from '../../../features/medication-safety/core.mjs';
import {observations,type DiaryFilter} from '../diary.js';
import {details} from '../records/service.js';
import {refill,DEMO_NOW} from '../appointments/service.js';
import {normalizeLab} from '../records/lab-names.js';
import {noData,type Result,type Tool} from './engine.js';
export const own=(d:Store)=>d.patient.fictional===true&&d.patient.id==='mariana-demo';
export type MedRow={id:string;name:string;status:string;ingredients:{name:string;strength:string;unit:string}[];dose:string;frequency:string;schedule:string;startDate:string;changeDate:string;prescriptionDate:string;confirmedAt:string;form:string;pharmacyOfPurchase?:string;refill?:ReturnType<typeof refill>};
export function medRecords(d:Store):MedRow[]{if(!own(d))return [];const pending=new Set(d.medications.filter(m=>m.patientId===d.patient.id&&(m as {treatmentStatus?:string}).treatmentStatus==='pending-clarification').map(m=>m.id));const rows=scannerRecords(d).map(m=>({id:m.id,name:m.brand||m.generic,status:pending.has(m.id)?'pending-clarification':!m.confirmed?'unconfirmed':treatmentStatus(m),ingredients:m.ingredients,dose:m.dose||'',frequency:m.frequency||'',schedule:m.schedule||'',startDate:m.startDate||'',changeDate:m.changeDate||'',prescriptionDate:m.prescriptionDate||'',confirmedAt:m.confirmedAt||'',form:m.form||'',refill:treatmentStatus(m)==='taking'?refill(d,m.id,DEMO_NOW):undefined}));for(const m of metadata(d)){if(!rows.some(x=>x.id===m.id)&&!m.confirmed)rows.push({id:m.id,name:m.brand||m.generic,status:'unconfirmed',ingredients:m.ingredients,dose:'',frequency:'',schedule:'',startDate:'',changeDate:'',prescriptionDate:m.prescriptionDate||'',confirmedAt:'',form:m.form||'',refill:undefined});}return rows;}
export function patientSafety(d:Store){const h=safetyHistory(d),rows=medRecords(d);const active=rows.filter(m=>m.status==='taking');const pending=rows.filter(m=>m.status==='pending-clarification'||m.status==='unconfirmed');const convert=(m:MedRow):ClinicalMedication=>({id:m.id,brand:m.name,form:m.form,confirmed:!!m.confirmedAt&&m.status!=='unconfirmed',ingredients:m.ingredients});
 const current=safetyEngine.evaluate({medications:active.map(convert),history:h});const prospective=pending.map(m=>({medicationId:m.id,name:m.name,report:safetyEngine.evaluate({medications:[...active.map(convert),convert(m)],history:h})}));
 const findings=[...current.findings.filter(f=>f.reference).map(f=>({finding:f,scope:'current' as const})),...prospective.flatMap(p=>p.report.findings.filter(f=>f.reference&&f.medications.some(m=>m.id===p.medicationId)).map(f=>({finding:f,scope:'pending' as const,medicationId:p.medicationId})))];return {current,prospective,findings,pending,active,limited:true as const};}
export type SafetyReview=ReturnType<typeof patientSafety>;
const refs={
 warfarin:{url:'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=b6233f92-0d92-44d0-82cb-bacccb61d970&type=display',title:'Warfarin sodium tablets, USP · adverse reactions',section:'Adverse reactions / hemorrhage',source:'DailyMed · US oral tablets',checkedAt:'2026-12-11'},
 ibuprofen:{url:'https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=aee5ffdc-0fe4-4a74-8b0a-7009d72c3506&type=display',title:'Ibuprofen tablets USP · adverse reactions',section:'Adverse reactions',source:'DailyMed · US oral tablets',checkedAt:'2026-12-11'}
};
export type Effect={medicationId:string;name:string;topic:string;kind:'possible-adverse-effect'|'bleeding-warning';frequency:string;reference:typeof refs.warfarin};
export function adverseInfo(d:Store,topic:string){const rows=medRecords(d).filter(m=>m.status==='taking'),findings:Effect[]=[],unsupported:string[]=[];for(const m of rows){for(const i of m.ingredients){const key=safetyEngine.normalize(i.name);if(!/tablet|tableta|comprimido/.test(normalizeLab(m.form))){unsupported.push(m.name);continue;}if(key==='warfarin'&&['fatigue','dizziness','weakness','bleeding'].includes(topic)){findings.push({medicationId:m.id,name:m.name,topic,kind:topic==='fatigue'?'possible-adverse-effect':'bleeding-warning',frequency:topic==='fatigue'?'reported-infrequently':'frequency-not-quantified',reference:refs.warfarin});}else if(key==='ibuprofen'&&topic==='dizziness'){findings.push({medicationId:m.id,name:m.name,topic,kind:'possible-adverse-effect',frequency:'greater-than-1-percent',reference:refs.ibuprofen});}else unsupported.push(m.name);}}return {topic,findings,unsupported:[...new Set(unsupported)],coverage:'limited',noCausation:true};}
function filterDiary(id?:string):DiaryFilter{if(!id)return {};try{const x=JSON.parse(id) as DiaryFilter;const date=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:undefined;return {topic:typeof x.topic==='string'?x.topic.slice(0,80):undefined,from:date(x.from),to:date(x.to),limit:Math.min(20,Math.max(1,Number(x.limit)||8))};}catch{return {topic:'__invalid__'};}}
export function patientRead(d:Store,tool:Tool,id?:string):Result|undefined{if(!own(d))return noData('unavailable');
 if(tool==='getCurrentMedications'||tool==='getMedicationDetails'&&!id?.startsWith('history')){let rows=medRecords(d);if(tool==='getCurrentMedications')rows=rows.filter(m=>m.status==='taking');else if(id&&id!=='all')rows=rows.filter(m=>m.id===id);if(!rows.length)return noData();return {status:'ok',text:rows.map(m=>m.name+' · '+m.ingredients.map(i=>i.name+' '+i.strength+' '+i.unit).join(', ')).join('\n'),data:rows};}
 // Ephemeral safety review for a proposed medicine. It is never written to Store.
 if(tool==='getMedicationSafetyFinding'&&id?.startsWith('proposed:')){
  const parts=id.split(':');if(parts.length!==4)return noData('unsupported');
  const [,ingredient,rawStrength,form]=parts;
  const strength=Number(rawStrength);
  if(!['ibuprofen','diazepam'].includes(ingredient)||!Number.isFinite(strength)||strength<=0||strength>1000||form!=='tablet')return noData('unsupported');
  const active=medRecords(d).filter(m=>m.status==='taking');
  const current=active.map(m=>({id:m.id,brand:m.name,form:m.form,confirmed:!!m.confirmedAt,ingredients:m.ingredients}));
  const proposed={id:'voice-proposed-'+ingredient,brand:ingredient,route:'oral',form:'tableta',treatmentStatus:'proposed',confirmed:true,ingredients:[{name:ingredient,strength:String(strength),unit:'mg',confirmed:true}]};
  const evaluated=safetyEngine.evaluate({medications:[...current,proposed],history:safetyHistory(d)});
  if(evaluated.status==='unavailable')return noData('unavailable');
  const findings=evaluated.findings.filter(x=>x.reference&&x.medications.some(m=>m.id===proposed.id)).map(finding=>({finding,scope:'proposed' as const}));
  return {status:'ok',text:evaluated.message,data:{findings,active,pending:[],proposed:{ingredient,strength,form:'tablet'},status:evaluated.status,limitation:evaluated.limitation}};
 }
 if(tool==='getMedicationSafetyFinding'||tool==='preparePharmacistQuestion'){const review=patientSafety(d);if(review.current.status==='unavailable')return noData('unavailable');if(id&&id!=='all'){const selected=review.findings.filter(x=>x.finding.id===id);if(!selected.length)return noData();return {status:'ok',text:selected.map(x=>x.finding.explanation).join(' '),data:{...review,findings:selected}};}return {status:'ok',text:review.current.message,data:review};}
 if(tool==='getMedicationInformation'){const info=adverseInfo(d,id||'fatigue');return {status:'ok',text:'Información de fichas verificadas; cobertura limitada.',data:info};}
 if(tool==='getHealthObservations'){const rows=observations(d,filterDiary(id));return rows.length?{status:'ok',text:rows.map(x=>x.date+' · '+x.comment).join('\n'),data:rows}:noData();}
 if(tool==='getMedicalHistory'){const h=safetyHistory(d);const documents=d.documents.filter(x=>x.patientId===d.patient.id&&x.classification==='confirmed'&&(!id||x.id===id)).flatMap(doc=>{const f=details(doc)?.confirmed;if(!f||f.type==='Laboratorio')return [];return [{id:doc.id,date:doc.date,title:doc.title,provider:f.provider,professional:f.professional,conditions:f.conditions,notes:f.notes,followup:f.followup,medications:f.medications}];});return h||documents.length?{status:'ok',text:documents.map(x=>x.date+' · '+x.title).join('\n'),data:{history:h,documents}}:noData();}
 return undefined;}
