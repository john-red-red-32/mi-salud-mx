import type {SafetyResult, ScannerResult, VoicePayload} from "./core.mjs";
export declare function renderSafety(result:SafetyResult|ScannerResult,options?:{document?:Document;voiceFinding?:(result:SafetyResult,id:string)=>VoicePayload;onExplain?:(payload:Extract<VoicePayload,{available:true}>)=>void}):HTMLElement;
