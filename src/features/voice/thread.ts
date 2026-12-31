import type {ConversationFocus} from './conversation.js';
import type {Language} from './presentation.js';
import type {Store} from '../../contracts.js';
import type {MedicalCard} from './presentation.js';
import type {Trace} from './execution.js';
import type {LabFocus} from './lab-query.js';
import type {Pending} from './engine.js';
export const threadKey='mi-salud-thread-v1';
export type Turn={id:string;role:'user'|'agent';text:string;at:string;voice?:boolean;language?:Language;cards?:MedicalCard[];after?:string;trace?:Trace;sources?:{label:string;url:string}[];sourceIncomplete?:boolean};
export type Thread={version:1;patientId:'mariana-demo';turns:Turn[];pending:Pending;concern:string;muted:boolean;labFocus?:LabFocus;conversation?:ConversationFocus};
export const emptyThread=():Thread=>({version:1,patientId:'mariana-demo',turns:[],pending:null,concern:'',muted:false});
const own=(data:Store)=>data.patient.fictional===true&&data.patient.id==='mariana-demo';
export function readThread(storage:Storage|undefined,data:Store):Thread{if(!own(data))return emptyThread();try{const x=JSON.parse(storage?.getItem(threadKey)||'null') as Thread|null;if(x?.version!==1||x.patientId!=='mariana-demo'||!Array.isArray(x.turns))return emptyThread();x.turns=x.turns.filter(t=>typeof t.text==='string'&&typeof t.id==='string'&&['user','agent'].includes(t.role)&&typeof t.at==='string').slice(-100);if(x.labFocus&&(!Array.isArray(x.labFocus.names)||!x.labFocus.names.every(n=>typeof n==='string')))delete x.labFocus;return x;}catch{return emptyThread();}}
export function writeThread(storage:Storage|undefined,data:Store,thread:Thread){if(!own(data)||!storage)return false;try{const value=JSON.stringify({...thread,turns:thread.turns.slice(-100)});storage.setItem(threadKey,value);return storage.getItem(threadKey)===value;}catch{return false;}}
export function clearThread(storage?:Storage){try{storage?.removeItem(threadKey);}catch{/* unavailable */}}
