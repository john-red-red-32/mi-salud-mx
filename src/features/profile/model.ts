import type {Store,Patient,PersonalProfile,PostalAddress,EmergencyContact,HealthcareContact,FiscalDetails,ContactChannel} from '../../contracts.js';
export const defaultPhoto='./mariana.svg';
export const mexicoToday=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export const blankAddress=():PostalAddress=>({recipient:'',street:'',exterior:'',interior:'',colony:'',postalCode:'',municipality:'',city:'',region:'',country:'MX',directions:''});
export const emptyFiscal=():FiscalDetails=>({legalName:'',rfc:'',postalCode:'',regime:'',cfdiUse:''});
const clean=(s:string,max=160)=>s.trim().slice(0,max);
export const channels:ContactChannel[]=['app','email','phone','whatsapp','sms'];
export function profile(patient:Patient):PersonalProfile{
 const p=structuredClone(patient.profile??{version:1,firstNames:patient.name||'Mariana',surnames:'',preferredName:'',birthDate:'',genderIdentity:'',pronouns:'',mobile:'',landline:'',email:'',contactMethod:'app',whatsapp:false,billing:{useDelivery:true},emergency:[],healthcare:[],communicationChannel:'app',repeatReminders:true} as PersonalProfile);
 const doctor=patient.careTeam?.doctor;if(doctor?.fictional&&doctor.name&&!p.healthcare.some(c=>c.kind==='primary'))p.healthcare.push({id:'care-doctor',kind:'primary',name:doctor.name,clinic:doctor.clinic||'',phone:doctor.phone||'',membership:''});return p;
}
export function displayName(p:Patient){const v=profile(p);return v.preferredName.trim()||v.firstNames.trim()||p.name||'Mariana';}
export function fullName(p:Patient){const v=profile(p);return [v.firstNames,v.surnames].filter(Boolean).join(' ');}
export function validPhoto(v:unknown):v is string{return typeof v==='string'&&v.length<=220000&&/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);}
export function photoFor(p:Patient){return validPhoto(p.profile?.photo)?p.profile!.photo!:defaultPhoto;}
export function ageAt(birth:string,today=mexicoToday()):number|null{
 const valid=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
 if(!valid(birth)||!valid(today)||birth>today||birth.slice(0,4)<'1900')return null;
 const age=Number(today.slice(0,4))-Number(birth.slice(0,4))-Number(today.slice(5)<birth.slice(5));return age>=0&&age<=130?age:null;
}
export function phone(raw:string):string{
 const v=raw.trim();if(!v)return '';
 if(!/^\+?[\d\s().-]+$/.test(v))throw Error('Revisa el número de teléfono.');
 const digits=v.replace(/\D/g,'');const result=v.startsWith('+')?'+'+digits:'+52'+digits;
 if(!/^\+[1-9]\d{7,14}$/.test(result)||(result.startsWith('+52')&&result.length!==13)||(!v.startsWith('+')&&digits.length!==10))throw Error('Revisa el número de teléfono.');
 return result;
}
export function email(raw:string){const v=clean(raw,254);if(v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))throw Error('Revisa el correo electrónico.');return v;}
export function confirmAddress(raw:PostalAddress,now=new Date().toISOString()):PostalAddress{
 const a:PostalAddress={recipient:clean(raw.recipient),street:clean(raw.street),exterior:clean(raw.exterior,30),interior:clean(raw.interior,30),colony:clean(raw.colony),postalCode:clean(raw.postalCode,20),municipality:clean(raw.municipality),city:clean(raw.city),region:clean(raw.region),country:clean(raw.country,2).toUpperCase(),directions:clean(raw.directions,500)};
 if(!a.recipient||!a.street||!a.city||!/^([A-Z]{2})$/.test(a.country))throw Error('Completa los campos obligatorios de la dirección.');
 if(a.country==='MX'&&(!a.exterior||!a.colony||!a.municipality||!a.region||!/^\d{5}$/.test(a.postalCode)))throw Error('Completa la dirección de México con un código postal de cinco dígitos.');
 if(!Number.isFinite(Date.parse(now)))throw Error('Fecha inválida.');
 return {...a,confirmedAt:now};
}
export function validateFiscal(raw:FiscalDetails):FiscalDetails{
 const v={legalName:clean(raw.legalName),rfc:clean(raw.rfc,13).toUpperCase(),postalCode:clean(raw.postalCode,5),regime:clean(raw.regime,80),cfdiUse:clean(raw.cfdiUse,80)};
 if(v.rfc&&!/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(v.rfc))throw Error('Revisa el formato del RFC.');
 if(v.postalCode&&!/^\d{5}$/.test(v.postalCode))throw Error('Revisa el código postal fiscal.');
 return v;
}
export function saveProfile(data:Store,next:PersonalProfile){
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')throw Error('Solo datos ficticios.');
 const n=structuredClone(next);n.firstNames=clean(n.firstNames);n.surnames=clean(n.surnames);n.preferredName=clean(n.preferredName);n.genderIdentity=clean(n.genderIdentity);n.pronouns=clean(n.pronouns);
 if(!n.firstNames)throw Error('Escribe tu nombre.');
 if(n.birthDate&&ageAt(n.birthDate)===null)throw Error('Revisa la fecha de nacimiento.');
 if(n.photo&&!validPhoto(n.photo))throw Error('La foto no es válida.');
 n.mobile=phone(n.mobile);n.landline=phone(n.landline);n.email=email(n.email);
 if(!n.mobile)n.whatsapp=false;
 if(!channels.includes(n.contactMethod)||!channels.includes(n.communicationChannel))throw Error('Elige un canal válido.');
 if(n.delivery){if(!n.delivery.confirmedAt)throw Error('Confirma la dirección.');n.delivery=confirmAddress(n.delivery,n.delivery.confirmedAt);}
 if(n.billing.address){if(!n.billing.address.confirmedAt)throw Error('Confirma la dirección.');n.billing.address=confirmAddress(n.billing.address,n.billing.address.confirmedAt);}
 if(n.billing.fiscal)n.billing.fiscal=validateFiscal(n.billing.fiscal);
 const ids=new Set<string>();n.emergency=n.emergency.map(x=>{const contact=validateEmergency(x);if(ids.has(contact.id))throw Error('Contacto duplicado.');ids.add(contact.id);return contact;});
 if(n.emergency.filter(x=>x.primary).length>1)throw Error('Elige un solo contacto principal.');
 n.healthcare=n.healthcare.map(validateHealthcare);
 const primary=n.healthcare.find(c=>c.kind==='primary');const previous=data.patient.careTeam?.doctor;if(primary){data.patient.careTeam={doctor:{name:primary.name,phone:primary.phone,clinic:primary.clinic,fictional:true,source:previous?.name===primary.name&&previous?.phone===primary.phone&&previous?.clinic===primary.clinic?previous.source:'patient-record'}};}else if(data.patient.careTeam!==undefined)data.patient.careTeam={};n.healthcare=n.healthcare.filter(c=>c.kind!=='primary');data.patient.profile=n;data.patient.name=displayName(data.patient);
}
export function validateEmergency(raw:EmergencyContact):EmergencyContact{
 const v={...raw,name:clean(raw.name),relationship:clean(raw.relationship),mobile:phone(raw.mobile),alternative:phone(raw.alternative),email:email(raw.email),primary:raw.primary===true};
 if(!v.id||!v.name||!v.relationship||!v.mobile)throw Error('Completa el nombre, la relación y el teléfono móvil.');return v;
}
export function upsertEmergency(p:PersonalProfile,raw:EmergencyContact){
 const v=validateEmergency(raw);p.emergency=p.emergency.filter(x=>x.id!==v.id).map(x=>v.primary?{...x,primary:false}:x);p.emergency.push(v);
}
export function removeEmergency(p:PersonalProfile,id:string){p.emergency=p.emergency.filter(x=>x.id!==id);}
export function validateHealthcare(raw:HealthcareContact):HealthcareContact{
 const v={...raw,name:clean(raw.name),clinic:clean(raw.clinic),phone:phone(raw.phone),membership:clean(raw.membership,100)};
 if(!v.id||!v.name||!['primary','specialist','lab','insurance'].includes(v.kind))throw Error('Completa el nombre del contacto.');
 if(v.kind!=='insurance')v.membership='';return v;
}
export function upsertHealthcare(p:PersonalProfile,raw:HealthcareContact){const v=validateHealthcare(raw);p.healthcare=p.healthcare.filter(x=>x.id!==v.id&&(v.kind==='specialist'||x.kind!==v.kind));p.healthcare.push(v);}
export function confirmedDelivery(data:Store):PostalAddress|undefined{
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')return undefined;
 const a=data.patient.profile?.delivery;if(!a?.confirmedAt)return undefined;try{return confirmAddress(a,a.confirmedAt);}catch{return undefined;}
}
export function confirmedBilling(data:Store):PostalAddress|undefined{
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')return undefined;
 const b=data.patient.profile?.billing;if(!b)return undefined;
 if(b.useDelivery)return confirmedDelivery(data);if(!b.address?.confirmedAt)return undefined;try{return confirmAddress(b.address,b.address.confirmedAt);}catch{return undefined;}
}
// Export only explicit personal information. No clinical records, messages or third-party transmission.
export function exportProfile(data:Store){if(!data.patient.fictional||data.patient.id!=='mariana-demo')throw Error('Solo datos ficticios.');return {fictional:true,patientId:data.patient.id,language:data.patient.locale,profile:profile(data.patient)};}
