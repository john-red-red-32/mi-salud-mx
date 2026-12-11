import type {Store} from '../../contracts.js';
import {safetyEngine,type History} from '../../../features/medication-safety/core.mjs';
import {scannerRecords,historicalSafetyContext} from '../medications/bridge.js';
import {medicationSchedule,refill,DEMO_NOW} from '../appointments/service.js';
import type {Referral} from './commercial.js';
export type Gate='allowed'|'schedule'|'review'|'finding'|'missing';
export type HistoryReader=(data:Store)=>History|undefined;
let historyReader:HistoryReader=()=>undefined;
export async function loadRefillHistory(){const path='../safety/history.js';try{const module=await import(path) as {safetyHistory?:HistoryReader};historyReader=module.safetyHistory||(()=>undefined);}catch{historyReader=()=>undefined;}}
export function refillGate(data:Store,id:string,readHistory:HistoryReader=historyReader):Gate{
 const records=scannerRecords(data),candidate=records.find(m=>m.id===id&&m.confirmed&&!m.archived&&m.treatmentStatus==='taking');
 if(!candidate)return 'missing';
 try{
 const review=safetyEngine.scannerAdapter({candidate,medications:records.filter(m=>m.id!==id&&m.confirmed&&!m.archived&&m.treatmentStatus==='taking'),historicalMedications:historicalSafetyContext(records),history:readHistory(data)});
 const findings=review.allFindings||review.findings;
 if(findings.some(f=>['interaction','contraindication','precaution','duplicate','contextual'].includes(f.type)&&f.medications.some(m=>m.id===id)))return 'finding';
 const sc=medicationSchedule(data,id),estimate=refill(data,id,DEMO_NOW);
 if(!sc||sc.synthetic||sc.mode!=='fixed'||estimate.synthetic||estimate.status!=='estimated')return 'schedule';
 if(review.status!=='no-match'||findings.length)return 'review';
 return 'allowed';
 }catch{return 'review';}
}
export const gateMessage:Record<Exclude<Gate,'allowed'>,string>={schedule:'Confirma el horario de tratamiento antes de consultar disponibilidad.',review:'La revisión de seguridad está incompleta. Aclara los datos con tu profesional de salud.',finding:'Hay alertas de seguridad por revisar. Consulta a tu médico o farmacéutico antes de explorar una reposición.',missing:'El medicamento ya no está confirmado como tratamiento actual.'};
export function referralGate(data:Store,r:Referral,reader?:HistoryReader):Gate{
 if(r.kind!=='pharmacy')return 'allowed';
 const payload=r.payload.ingredients;
 if(!payload?.length)return 'missing';
 const matching=data.medications.filter(m=>m.patientId===data.patient.id&&m.status==='active'&&m.ingredients.length===payload.length&&m.ingredients.every((i,n)=>i.name===payload[n].name&&i.strength===payload[n].strength&&i.unit===payload[n].unit));
 return matching.length===1?refillGate(data,matching[0].id,reader):'missing';
}
export function requireRefill(data:Store,id:string){const gate=refillGate(data,id);if(gate!=='allowed')throw Error(gateMessage[gate]);}
export function requireReferral(data:Store,r:Referral){const gate=referralGate(data,r);if(gate!=='allowed')throw Error(gateMessage[gate]);}
