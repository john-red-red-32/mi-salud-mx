import {pharmacyContext} from './pharmacy-context.js';
import type {Store,CareContact} from '../contracts.js';
import {read,partners} from './referrals/commercial.js';
export type CareRole='doctor'|'pharmacy';
export type RegisteredContact=CareContact&{role:CareRole;route:'profile'|'commercial'};
const own=(data:Store)=>data.patient.fictional===true&&data.patient.id==='mariana-demo';
export function initializeCareTeam(data:Store){if(!own(data)||data.patient.careTeam!==undefined)return false;data.patient.careTeam={doctor:{name:'Consultorio Familiar Demo',phone:'33 0000 0000',fictional:true,source:'demo-fixture'}};return true;}
export function registeredContact(data:Store,role:CareRole):RegisteredContact|null{if(!own(data))return null;if(role==='doctor'){const c=data.patient.careTeam?.doctor;if(!c?.name||c.fictional!==true)return null;return {...c,role,route:'profile'};}const active=pharmacyContext();if(active)return {name:active.name,fictional:true,source:'demo-fixture',role,route:'commercial'};const s=read(data);const p=partners.find(p=>p.id===s.preference&&p.kind==='pharmacy');if(p)return {name:p.name,fictional:true,source:'demo-fixture',role,route:'commercial'};return s.custom?{name:s.custom,fictional:true,source:'patient-record',role,route:'commercial'}:null;}
