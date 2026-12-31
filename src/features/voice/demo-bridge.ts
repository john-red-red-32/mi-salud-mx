import type {Store} from '../../contracts.js';
import type {Services} from './engine.js';
import {demoCards} from './dialogue.js';
// Structural boundary for the existing scanner and canonical clinical engine.
// The caller supplies the real createSafetyHandoff factory, not a rule implementation.
export type DemoHandoff={scannerAdapter:(request:{candidate:Record<string,unknown>;medications:Record<string,unknown>[]})=>unknown;open:(finding:Record<string,unknown>)=>{services:Services}|null};
export function canonicalDemoServices(data:Store,handoff:DemoHandoff,records:Record<string,unknown>[]):Services{
 const missing:Services={read:()=>({status:'missing',text:'No hay evidencia confirmada para esta demostración.'})};
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')return missing;
 const war=data.medications.find(m=>m.patientId===data.patient.id&&m.status==='active'&&m.ingredients.some(i=>/^(warfarina|warfarin)$/i.test(i.name)&&i.confirmedAt&&Number.isFinite(i.strength)&&i.strength>0&&i.unit));
 if(!war)return missing;
 // This is a fictional candidate explicitly confirmed for the prerecorded example; never saved.
 const candidate={id:'voice-demo-ibuprofen',brand:'Ibuprofeno Mi Salud (ficticio)',generic:'Ibuprofeno',form:'Tabletas',ingredients:[{name:'Ibuprofeno',strength:'400',unit:'mg'}],confirmed:true,confirmedAt:'2026-12-10T12:00:00-06:00',archived:false,source:'demo'};
 try{const result=handoff.scannerAdapter({candidate,medications:records}) as {findings?:Record<string,unknown>[]};const finding=result.findings?.find(f=>f.id==='MS-DDI-001');if(!finding)return missing;const session=handoff.open(finding);return session&&demoCards(data,session.services)?session.services:missing;}catch{return missing;}
}
