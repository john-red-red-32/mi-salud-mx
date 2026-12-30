export interface PharmacyBranch {id:string;name:string;area?:string;address?:string;hours?:string;phone?:string;email?:string;whatsapp?:string}
export interface PharmacyContext {id:string;name:string;logoUrl?:string;compactLogoUrl?:string;address?:string;area?:string;hours?:string;phone?:string;whatsapp?:string;email?:string;branches?:PharmacyBranch[];branded?:boolean;mode:'demo'|'live';contactEnabled?:boolean}
let current:PharmacyContext|undefined;
export function setPharmacyContext(p:PharmacyContext){if(p.id&&p.name&&p.mode==='demo')current=Object.freeze({...p});}
export function pharmacyContext(){return current;}
export function pharmacyBranch(preference:string|null){if(!current||!preference)return undefined;const branch=current.branches?.find(b=>b.id===preference);if(branch)return {...current,...branch,id:current.id,name:current.name,branchName:branch.name};return preference==='p1'?{...current,branchName:current.area}:undefined;}
export function isBrandedDemo(p:Pick<PharmacyContext,'name'|'branded'>|undefined){return Boolean(p&&(p.branded===true||(!/^(farmacia demo|farmacia brisa demo|cercav[ií]a|demo)$/i.test(p.name.trim())&&p.name.trim())));}
export function demoTitle(p:Pick<PharmacyContext,'name'|'branded'>|undefined){return isBrandedDemo(p)?p!.name+' — Cercavía':'Cercavía';}
