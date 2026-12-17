import type {Store} from '../contracts.js';
import {el,card,alert} from '../ui.js';
export interface FeatureContext {data:Store;go:(id:string,action?:string)=>void;scan:()=>void; update:(mutate:(draft:Store)=>void)=>Promise<void>}
export type FeatureView=(ctx:FeatureContext)=>HTMLElement;
export function preview(title:string,...items:(Node|string)[]){return card(alert('Vista de demostración · integración pendiente'),el('h2','',title),...items);}
