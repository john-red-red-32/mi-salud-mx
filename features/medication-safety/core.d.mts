export type Ingredient = {name:string; strength:string|number; unit:string; confirmed?:boolean};
export type Medication = {id:string; confirmed:boolean; ingredients:Ingredient[]; brand?:string; form?:string; route?:string; archived?:boolean; treatmentStatus?:string};
export type Condition = {code:string; source:"clinician"|"patient"|"wearable"|string; confirmed:boolean; present?:boolean;confirmedAt?:string;documentId?:string};
export type UlcerEpisode={episodeId:string;documentId:string;code:"peptic-ulcer";source:"clinician";confirmed:boolean;status:"resolved";occurredAt:string;confirmedAt:string};
export type Allergy = {ingredient:string; source:"clinician"|"patient"|string; confirmed:boolean; present?:boolean};
export type ContextEvidence={relevant:boolean;recordedMinutes:number;belowMinutes:number;percentBelow:number|null;validNights:number;expectedNights:number;snoringNights:number;snoringObservedNights:number;nightIds:string[];dates:string[];hematocrit:{id:string;documentId:string;value:number;measuredAt:string;referenceRange:{low:number;high:number}}|null;hematocritHigh:boolean;simulated:true;symptoms:unknown[]};
export type ClinicalContext={nights:unknown[];labs:unknown[];symptoms:unknown[]};
export type History = {context?:ClinicalContext;conditionsReviewed?:boolean; medicationsReviewed?:boolean; reviewedAt?:string; episodes?:UlcerEpisode[]; allergiesReviewed?:boolean; conditions?:Condition[]; allergies?:Allergy[]};
export type SafetyInput = {medications:Medication[]; history?:History};
export type Evidence = {title:string; url:string; section:string; date:string; organisation:string; jurisdiction:string; verifiedAt:string; applicability:string};
export type FindingType = "interaction"|"contraindication"|"precaution"|"duplicate"|"contextual"|"insufficient"|"unsupported";
export type Strength = {value:number;unit:string;normalizedValue:number;normalizedUnit:string};
export type ConfirmedMedication = {id:string;brand:string;route:string;form?:string;ingredients:{ingredient:string;originalName:string;strength:Strength}[]};
export type Finding = {id:string;type:FindingType;combination:string;explanation:string;rationale:string;question:string;reference:Evidence|null;limitations:string;severity:"not-graded";medications:ConfirmedMedication[];conditionEvidence?:UlcerEpisode[];contextEvidence?:ContextEvidence;additionalReferences?:Evidence[]};
export type Rule = Omit<Finding,"medications"|"reference"> & {reference:Evidence;ingredients:string[];condition:string|null;allergy:string|null;criteria:{route:"oral";confirmedIngredients:true;distinctRecords:boolean;conditionSource:string|null;minimumDistinctEpisodes?:number;episodeCode?:string;strengthMg?:number;form?:string}};
export type SafetyResult = {status:"findings"|"insufficient"|"no-match"|"unavailable";findings:Finding[];version:string;limitation:string;message:string;complete:false};
export type HistoricalMedication = {id:string;treatmentStatus:'completed'|'stopped'|'paused'|'unknown'|'taking';startDate:string|null;changeDate:string|null};
export type ScannerResult = SafetyResult & {historicalContext?:HistoricalMedication[];allFindings?:Finding[];findings:(Finding & {clinicalType?:FindingType})[]};
export type VoicePayload = {available:true;finding:Finding;limitation:string;policy:string}|{available:false;message:string;limitation:string};
export interface SafetyProvider {evaluate(input:SafetyInput):SafetyResult|Promise<SafetyResult>;}
export declare const safetyEngine: {
  version:string;coverage:string;limitation:string;rules:readonly Readonly<Rule>[];
  normalize(name:string):string|null;
  strength(value:string|number,unit:string):Strength|null;
  suggestBrand(brand:string):{ingredient:string;reference:string;requiresConfirmation:true;jurisdiction:string}|null;
  evaluate(input:SafetyInput,library?:readonly Rule[]):SafetyResult;
  scannerAdapter(input:{candidate:Omit<Medication,"id">&{id?:string};medications:Medication[];conditions?:Condition[];history?:History;historicalMedications?:readonly HistoricalMedication[]}):ScannerResult;
  voiceFinding(result:SafetyResult,id:string):VoicePayload;
};
