export interface PharmacyBranch {id:string;name:string;area?:string;address?:string;postalCode?:string;hours?:string;phone?:string;email?:string;whatsapp?:string}
export interface PharmacyContext {id:string;name:string;logoUrl?:string;compactLogoUrl?:string;address?:string;postalCode?:string;area?:string;hours?:string;phone?:string;whatsapp?:string;email?:string;branches?:PharmacyBranch[];branded?:boolean;mode:'demo'|'live';contactEnabled?:boolean}
let current:PharmacyContext|undefined;
export function setPharmacyContext(p:PharmacyContext){if(p.id&&p.name&&p.mode==='demo')current=Object.freeze({...p});}
export function pharmacyContext(){return current;}
export function pharmacyBranch(preference:string|null){if(!current||!preference)return undefined;const branch=current.branches?.find(b=>b.id===preference);if(branch)return {...current,...branch,address:branch.address||(branch.id==='p1'?current.address:undefined),postalCode:branch.postalCode||(!branch.address&&branch.id==='p1'?current.postalCode:undefined),id:current.id,name:current.name,branchName:branch.name};return preference==='p1'?{...current,branchName:current.area}:undefined;}
export function isBrandedDemo(p:Pick<PharmacyContext,'name'|'branded'>|undefined){return Boolean(p&&(p.branded===true||(!/^(farmacia demo|farmacia brisa demo|cercav[ií]a|demo)$/i.test(p.name.trim())&&p.name.trim())));}
export function demoTitle(p:Pick<PharmacyContext,'name'|'branded'>|undefined){return isBrandedDemo(p)?p!.name+' — Cercavía':'Cercavía';}

// Branch display uses only the selected branch's configured postal code/address, never another branch's address.
export function branchLabel(name:string,address?:string,postalCode?:string){const postcode=/^\d{5}$/.test(postalCode||'')?postalCode:address?.match(/\b\d{5}\b/)?.[0];return postcode&&!name.includes(postcode)?name+', '+postcode:name;}
export function chainBranches(context:PharmacyContext|undefined,preference:string|null):PharmacyBranch[]{
 if(!context)return [];
 const branches=context.branches??[];
 if(branches.length&&(isBrandedDemo(context)||!preference||branches.some(b=>b.id===preference)))return branches.map(b=>b.id==='p1'?{...b,address:b.address||context.address,postalCode:b.postalCode||(!b.address?context.postalCode:undefined)}:b);
 if(!branches.length&&(preference==='p1'||!preference))return [{id:'p1',name:context.area||'Sucursal principal',area:context.area,address:context.address,postalCode:context.postalCode,hours:context.hours}];
 return [];
}
