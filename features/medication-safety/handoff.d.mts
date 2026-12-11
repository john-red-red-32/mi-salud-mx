import type { History, ScannerResult, Finding, SafetyResult, safetyEngine } from "./core.mjs";
type VoiceCard={title:string;body:string;url?:string;source?:string};
type VoiceResult={status:"ok";text:string;card?:VoiceCard;data?:unknown}|{status:"missing"|"unsupported"|"unavailable";text:string};
type VoiceTool="getPatientProfile"|"getCurrentMedications"|"getMedicationDetails"|"getMedicationSafetyFinding"|"getLaboratoryResults"|"getLaboratoryTrend"|"getMedicalRecords"|"getWearableSummary"|"getContextualInsight"|"getUpcomingAppointments"|"getResearchInterests"|"getRefillEstimate"|"preparePharmacistQuestion"|"prepareConsultationSummary";
type VoiceServices={read:(tool:VoiceTool,id?:string)=>VoiceResult};
type Request=Parameters<typeof safetyEngine.scannerAdapter>[0];
export declare function createSafetyHandoff(engine:typeof safetyEngine,options:{patientId:string;fictional:boolean;history?:History|(()=>History|undefined);baseServices?:VoiceServices}):{
  scannerAdapter:(request:Request)=>ScannerResult|SafetyResult;
  open:(finding:Finding & {clinicalType?:string})=>{entry:{kind:"safety";id:string};services:VoiceServices}|null;
  openReview:()=>{entry:{kind:"safety";id:string};services:VoiceServices}|null;
  accept:(result:SafetyResult)=>void;
  clear:()=>void;
};
