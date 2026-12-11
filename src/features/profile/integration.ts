import type {Store} from '../../contracts.js';
import * as agenda from '../appointments/service.js';
import * as radar from '../research/service.js';
import * as commerce from '../referrals/commercial.js';
import {profile,saveProfile,confirmedDelivery} from './model.js';
export type ReminderPreferences={medication:boolean;refill:boolean;appointment:boolean;repeat:boolean;research:boolean;marketing:boolean};
export function reminderPreferences(d:Store):ReminderPreferences{const a=agenda.state(d),r=radar.state(d),c=commerce.read(d);return {medication:a.preferences.medication,refill:a.preferences.refill,appointment:a.preferences.appointment,repeat:profile(d.patient).repeatReminders,research:r.frequency!=='off'&&a.preferences.research,marketing:commerce.allowed(c,'marketing')};}
export function saveReminderPreferences(d:Store,p:ReminderPreferences){
 const a=agenda.state(d);for(const k of ['medication','refill','appointment','research'] as const)agenda.setPreference(a,k,p[k]);agenda.persist(d,a);
 radar.mutateState(d,s=>{if(!p.research)s.frequency='off';else if(s.frequency==='off')s.frequency='weekly';});
 const c=commerce.read(d);if(commerce.allowed(c,'marketing')!==p.marketing&&(!p.marketing||c.enabled)){commerce.grant(c,'marketing',p.marketing);commerce.save(d,c);}
 const n=profile(d.patient);n.repeatReminders=p.repeat;saveProfile(d,n);
}
export function primaryCareContact(d:Store){return profile(d.patient).healthcare.find(c=>c.kind==='primary');}
export function pharmacyContact(d:Store){const c=commerce.read(d);return c.preference?commerce.partners.find(p=>p.id===c.preference&&p.kind==='pharmacy')?.name||'':c.custom;}
export function appointmentContacts(d:Store){const a=agenda.state(d);const seen=new Set<string>();return [...d.appointments,...a.history].filter(x=>x.patientId===d.patient.id).flatMap(x=>{const v=a.details[x.id];if(!v?.professional&&!v?.clinic)return [];const key=[v.professional,v.clinic,v.contact].join('|').toLowerCase();if(seen.has(key))return [];seen.add(key);return [{id:x.id,professional:v.professional,clinic:v.clinic,contact:v.contact,specialty:x.specialty}];});}
// Local access only, explicitly requested for a simulated delivery. Never augment availability payloads.
export function deliveryForPharmacy(d:Store,explicitConsent:boolean){return explicitConsent===true?confirmedDelivery(d):undefined;}
