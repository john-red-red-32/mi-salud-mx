export interface PharmacyContext {id:string;name:string;logoUrl?:string;address?:string;phone?:string;whatsapp?:string;email?:string;mode:'demo'|'live';contactEnabled?:boolean}
let current:PharmacyContext|undefined;
export function setPharmacyContext(p:PharmacyContext){if(p.id&&p.name&&p.mode==='demo')current=Object.freeze({...p});}
export function pharmacyContext(){return current;}
