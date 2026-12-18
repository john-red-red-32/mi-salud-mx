import type {History} from './core.mjs';
export type MarianaHistory=History & {patientId:string;fictional:true;reviewedAt:string;reviewSource:string;allergyStatement:string;medicationReview:{medicationId:string;ingredient:string;strength:number;unit:string;route:string;confirmedAt:string;sourceDocumentId:string};documents:{id:string;date:string;title:string;specialty:"general"|"gastroenterologia";provider:string;conditions:string;notes:string}[]};
export declare const marianaHistory:Readonly<MarianaHistory>;
export declare function historyForPatient(patientId:string,fictional:boolean):MarianaHistory|undefined;
