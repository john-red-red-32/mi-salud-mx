export declare function safetyText(key:string,params?:Record<string,unknown>,language?:string):string;export declare function field(f:{id:string},k:string,language?:string):string;export declare function localizeSafety(root?:Document|HTMLElement):void;
import type {Finding,Evidence} from './core.mjs';
export declare function localizedFinding(f:Finding,language?:string):{title:string;body:string;question:string;references:Evidence[]};
export declare function evidenceLines(f:Finding,language?:string):string[];
