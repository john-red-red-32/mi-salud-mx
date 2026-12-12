import type {Store,MedicalDocument,Medication} from '../../contracts.js';
import {historyForPatient,type MarianaHistory} from '../../../features/medication-safety/mariana-history.mjs';
import {contextFromStore} from './sleep-scenario.js';
import type {History} from '../../../features/medication-safety/core.mjs';
type HistoryStore=Store & {safetyHistoryV2?:MarianaHistory};
type PendingMedication=Medication & {treatmentStatus:'pending-clarification';recordedAt:string};
type ClinicalDocument=MedicalDocument & {recordsV1:unknown;clinicalProvenance:{fictional:true;source:'clinician';confirmedAt:string;episodeId?:string}};
// Initialise once per fictional Store, preserving future edits and deletions.
export function initializeMarianaHistory(data:Store):void {
 const d=data as HistoryStore;
 if(d.safetyHistoryV2)return;
 const history=historyForPatient(data.patient.id,data.patient.fictional);
 if(!history)return;
 d.safetyHistoryV2=history;
 for(const x of history.documents){
  if(data.documents.some(doc=>doc.id===x.id))continue;
  const fields={title:x.title,date:x.date,provider:x.provider,professional:'Profesional ficticio',type:'Informe médico',text:x.conditions+' '+x.notes,conditions:x.conditions,medications:x.id===history.medicationReview.sourceDocumentId?'Warfarina 5 mg oral':'',notes:x.notes,followup:'Revisión según expediente ficticio.',readings:[]};
  const tags=[x.specialty==='gastroenterologia'?'Gastroenterología':'Medicina general'];
  const doc:ClinicalDocument={id:x.id,patientId:data.patient.id,title:x.title,date:x.date,specialty:x.specialty,classification:'confirmed',recordsV1:{originals:[],extracted:structuredClone(fields),confirmed:fields,folders:tags,suggested:tags,mode:'fixture',createdAt:x.date+'T12:00:00-06:00',confirmedAt:x.date+'T12:00:00-06:00',archived:false,revisions:[]},clinicalProvenance:{fictional:true,source:'clinician',confirmedAt:x.date,episodeId:history.episodes?.find(ep=>ep.documentId===x.id)?.episodeId}};
  data.documents.push(doc);
 }
}
// Only use reviewed flags and episode provenance actually present in the shared store.
export function safetyHistory(data:Store):History|undefined {
 const h=(data as HistoryStore).safetyHistoryV2;if(!h||data.patient.id!==h.patientId||data.patient.fictional!==true)return;
 const owned=(id:string)=>data.documents.some(d=>d.id===id&&d.patientId===data.patient.id&&d.classification==='confirmed'&&(d as Partial<ClinicalDocument>).clinicalProvenance?.source==='clinician');
 const review=owned(h.medicationReview.sourceDocumentId);
 return {...h,context:contextFromStore(data),conditionsReviewed:review&&h.conditionsReviewed===true,allergiesReviewed:review&&h.allergiesReviewed===true,medicationsReviewed:review&&h.medicationsReviewed===true,episodes:h.episodes?.filter(e=>owned(e.documentId)),conditions:h.conditions?.filter(c=>!c.documentId||owned(c.documentId))};
}
export function recordPendingMedication(data:Store,medication:Medication):PendingMedication {
 if(data.patient.fictional!==true||data.patient.id!==medication.patientId)throw Error('Solo datos ficticios.');
 if(data.medications.some(m=>m.id===medication.id&&m.status==='active'))throw Error('No se reemplaza un tratamiento activo.');
 const saved:PendingMedication={...structuredClone(medication),status:'inactive',treatmentStatus:'pending-clarification',recordedAt:new Date().toISOString()};
 data.medications=[...data.medications.filter(m=>m.id!==saved.id),saved];return saved;
}
