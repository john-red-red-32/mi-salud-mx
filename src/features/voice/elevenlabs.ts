import type {Entry,Services,Tool,Card,Result} from './engine.js';
export type State='idle'|'connecting'|'listening'|'speaking'|'thinking'|'ended'|'error';
export type Events={state:(state:State)=>void;message:(role:'user'|'agent',text:string)=>void;card:(card:Card)=>void;result?:(tool:Tool,result:Result)=>void;speechMode?:(mode:'speaking'|'listening')=>void;error:(message:string)=>void};
export type Session={end:()=>Promise<void>;mute:(muted:boolean)=>void;send:(text:string)=>void};
type SDKSession={endSession:()=>Promise<void>;setMicMuted:(muted:boolean)=>void;sendUserMessage:(text:string)=>void};
type SDKOptions={conversationToken:string;connectionType:'webrtc';dynamicVariables:Record<string,string>;clientTools:Record<string,(params:{id?:string})=>Promise<string>>;onConnect:()=>void;onDisconnect:()=>void;onError:()=>void;onModeChange:(x:{mode:string})=>void;onMessage:(x:{source:string;message:string})=>void};
export type SDK={startSession:(options:SDKOptions)=>Promise<SDKSession>};
export type Provider={start:(entry:Entry,services:Services,events:Events,consent:boolean)=>Promise<Session>};
const allowed:Tool[]=['getPatientProfile','getCurrentMedications','getMedicationDetails','getMedicationSafetyFinding','getLaboratoryResults','getLaboratoryTrend','getMedicalRecords','getWearableSummary','getContextualInsight','getUpcomingAppointments','getResearchInterests','preparePharmacistQuestion','prepareConsultationSummary'];
const scoped:Partial<Record<Tool,Entry['kind'][]>>={getMedicationSafetyFinding:['safety'],preparePharmacistQuestion:['safety'],getMedicationDetails:['medication'],getMedicalRecords:['document'],getLaboratoryTrend:['trend','lab'],getLaboratoryResults:['lab','trend'],getWearableSummary:['wearable'],getContextualInsight:['insight'],prepareConsultationSummary:['insight'],getUpcomingAppointments:['appointment']};
export function createElevenLabsProvider(sdk:SDK,token:()=>Promise<string>,permission:()=>Promise<void>=async()=>{if(!navigator.mediaDevices?.getUserMedia)throw Error('No hay micrófono disponible.');const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>t.stop());}):Provider{
 return {async start(entry,services,events,consent){
 if(!consent)throw Error('Confirma el uso del proveedor externo.');
 events.state('connecting');await permission();const conversationToken=await token();if(typeof conversationToken!=='string'||!conversationToken.trim())throw Error('No hay una conexión autorizada.');
 let closed=false;
 const clientTools:SDKOptions['clientTools']={};
 for(const tool of allowed)clientTools[tool]=async(params)=>{
 if(closed)return JSON.stringify({status:'unavailable'});
 const kinds=scoped[tool],id=kinds?.includes(entry.kind)?entry.id:undefined;
 if((params?.id&&params.id!==id)||(['getMedicationSafetyFinding','preparePharmacistQuestion','getMedicationDetails'].includes(tool)&&!id))return JSON.stringify({status:'missing'});
 events.state('thinking');
 try{const result=services.read(tool,id);if(events.result)events.result(tool,result);else if(result.status==='ok'&&result.card)events.card(result.card);return JSON.stringify(result);}catch{return JSON.stringify({status:'unavailable'});}finally{if(!closed)events.state('listening');}
 };
 let session:SDKSession;
 try{session=await sdk.startSession({conversationToken,connectionType:'webrtc',dynamicVariables:{entry_kind:entry.kind,entry_id:entry.id||''},clientTools,onConnect:()=>{if(!closed)events.state('listening');},onDisconnect:()=>{if(!closed){closed=true;events.error('Se perdió la conexión. Puedes volver a intentar o seguir por escrito.');}},onError:()=>{if(!closed)events.error('Ocurrió un problema con la llamada.');},onModeChange:({mode})=>{if(!closed&&(mode==='speaking'||mode==='listening')){events.state(mode);events.speechMode?.(mode);}},onMessage:({source,message})=>{if(!closed&&typeof message==='string'&&(source==='user'||source==='ai'||source==='agent'))events.message(source==='user'?'user':'agent',message);}});}catch(e){closed=true;throw e;}
 return {async end(){closed=true;await session.endSession();},mute(muted){if(!closed)session.setMicMuted(muted);},send(text){if(!closed)session.sendUserMessage(text);}};
 }};
}
