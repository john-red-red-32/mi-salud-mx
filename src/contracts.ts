export type ProfileLocale='es-MX'|'en-GB'|'fr-FR';
export type ContactChannel='app'|'email'|'phone'|'whatsapp'|'sms';
export interface PostalAddress {recipient:string;street:string;exterior:string;interior:string;colony:string;postalCode:string;municipality:string;city:string;region:string;country:string;directions:string;confirmedAt?:ISODate}
export interface FiscalDetails {legalName:string;rfc:string;postalCode:string;regime:string;cfdiUse:string}
export interface EmergencyContact {id:ID;name:string;relationship:string;mobile:string;alternative:string;email:string;primary:boolean}
export interface HealthcareContact {id:ID;kind:'primary'|'specialist'|'lab'|'insurance';name:string;clinic:string;phone:string;membership:string}
export interface PersonalProfile {
 version:1; firstNames:string;surnames:string;preferredName:string;birthDate:string;photo?:string;genderIdentity:string;pronouns:string;
 mobile:string;landline:string;email:string;contactMethod:ContactChannel;whatsapp:boolean;
 delivery?:PostalAddress;billing:{useDelivery:boolean;address?:PostalAddress;fiscal?:FiscalDetails};
 emergency:EmergencyContact[];healthcare:HealthcareContact[];communicationChannel:ContactChannel;repeatReminders:boolean;
}
export type ID = string;
export type ISODate = string;
export type Specialty = 'general'|'hematologia'|'gastroenterologia'|'endocrinologia'|'cardiologia'|'otra';
export interface CareContact {name:string;phone?:string;clinic?:string;fictional:true;source:'demo-fixture'|'patient-record'}
export interface Patient {id:ID; name:string; locale:ProfileLocale; fictional:true; researchInterestIds:ID[]; profile?:PersonalProfile;careTeam?:{doctor?:CareContact}}
export interface Ingredient {name:string; strength:number; unit:string; confirmedAt:ISODate}
export interface Medication {id:ID; patientId:ID; name:string; ingredients:Ingredient[]; status:'active'|'inactive'; schedule?:string}
export interface MedicationScan {id:ID; candidates:{name:string; strength?:number; unit?:string}[]; status:'needs-confirmation'|'confirmed'}
export interface ClinicalReference {id:ID; title:string; publisher:string; url:string; checkedAt:ISODate}
export interface SafetyFinding {id:ID; medicationIds:ID[]; kind:'interaction'|'contraindication'|'precaution'|'insufficient-information'; severity:'info'|'moderate'|'high'; explanation:string; references:ClinicalReference[]}
export interface LabMeasurement {id:ID; patientId:ID; analyte:string; value:number; unit:string; measuredAt:ISODate; documentId?:ID; referenceRange?:{low:number;high:number}}
export interface MedicalDocument {id:ID; patientId:ID; title:string; date:ISODate; specialty:Specialty; classification:'suggested'|'confirmed'; storageKey?:string}
export interface Appointment {id:ID; patientId:ID; title:string; specialty:Specialty; startsAt:ISODate; location?:string}
export interface Reminder {id:ID; patientId:ID; targetId:ID; kind:'appointment'|'medication'; dueAt:ISODate; completed:boolean}
export interface WearableObservation {id:ID; patientId:ID; date:ISODate; source:'mock'|'samsung'; sleepMinutes:number; snoringObserved:boolean|null;steps?:number|null;snoringMinutes?:number|null;oxygen?:{threshold:number;recordedMinutes:number;belowMinutes:number}|null;restingHeartRate?:number|null}
export interface HealthInsight {id:ID; patientId:ID; summary:string; evidenceIds:ID[]; limitations:string; kind:'contextual'}
export interface VoiceConversation {id:ID; patientId:ID; status:'idle'|'connecting'|'active'|'ended'|'error'; startedAt?:ISODate; adapter:'mock'|'elevenlabs'}
export interface ResearchInterest {id:ID; patientId:ID; topic:string}
export interface Publication {id:ID; interestId:ID; title:string; url:string; publishedAt:ISODate; source:string; summary?:string}
export interface Referral {id:ID; label:string; partner:string; commercialDisclosure:string; optional:true; url?:string}
export interface HealthObservation {id:ID;patientId:ID;date:ISODate;comment:string;topic?:string;severity?:number;medicationId?:ID;appointmentId?:ID;source:'patient-reported';fictional:true}
export interface DailyMeasurement {id:ID;patientId:ID;date:string;time?:string;fasted?:boolean;weightKg?:number;heightCm?:number;waistCm?:number;source:'demo-fixture'|'patient-reported';fictional:true}
export interface DailyCheckIn {id:ID;patientId:ID;date:string;mood?:'good'|'okay'|'low';energy?:'good'|'okay'|'low';note?:string;source:'patient-reported';fictional:true}
export interface Store {patient:Patient; medications:Medication[]; labs:LabMeasurement[]; documents:MedicalDocument[]; appointments:Appointment[]; reminders:Reminder[]; wearable:WearableObservation[]; interests:ResearchInterest[];healthObservations?:HealthObservation[];dailyMeasurements?:DailyMeasurement[];dailyCheckIns?:DailyCheckIn[]}
export interface Repository {mode:'mock'|'live'; read():Promise<Store>; save(data:Store):Promise<void>; reset():Promise<Store>}
export interface MedicationService {scan(file:Blob):Promise<MedicationScan>; confirm(scan:MedicationScan, ingredients:Ingredient[]):Promise<Medication>}
export interface SafetyService {evaluate(medications:readonly Medication[]):Promise<SafetyFinding[]>}
export interface RecordsService {classify(file:Blob):Promise<MedicalDocument>; measurements(documentId:ID):Promise<LabMeasurement[]>}
export interface WearableService {observations(patientId:ID):Promise<WearableObservation[]>; insights(data:Store):Promise<HealthInsight[]>}
export interface VoiceService {start(patientId:ID):Promise<VoiceConversation>; end(id:ID):Promise<VoiceConversation>}
export interface ResearchService {publications(interest:ResearchInterest):Promise<Publication[]>}
export interface AppointmentService {list(patientId:ID):Promise<Appointment[]>; save(appointment:Appointment):Promise<void>; reminders(patientId:ID):Promise<Reminder[]>}
export interface ReferralService {list():Promise<Referral[]>}
