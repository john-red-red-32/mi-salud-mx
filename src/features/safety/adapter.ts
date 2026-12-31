import type { Medication as CoreMedication } from '../../contracts.js';
import type { History, Medication, SafetyProvider, SafetyResult } from '../../../features/medication-safety/core.mjs';

export type MedicationContext = Readonly<Record<string,{route?:string;form?:string}>>;
export interface CoreSafetyRequest {
  medications: readonly CoreMedication[];
  medicationContext?: MedicationContext;
  history?: History;
}

// Explicit route/form and diagnosis metadata are supplemental until core contracts support them.
// Never assume missing route, diagnosis, allergy or dose information.
export function toSafetyInput(request:CoreSafetyRequest):{medications:Medication[];history?:History} {
  return {
    medications: request.medications.map(m=>({
      id:m.id, brand:m.name, archived:m.status==='inactive',
      confirmed:m.ingredients.length>0 && m.ingredients.every(i=>typeof i.confirmedAt==='string' && i.confirmedAt.trim().length>0 && Number.isFinite(Date.parse(i.confirmedAt))),
      ingredients:m.ingredients.map(i=>({name:i.name,strength:i.strength,unit:i.unit})),
      route:request.medicationContext?.[m.id]?.route,
      form:request.medicationContext?.[m.id]?.form
    })),
    history:request.history
  };
}

// Keep full finding categories and not-graded severity, rather than misrepresent them
// in the current narrower core SafetyFinding contract.
export function makeCoreSafetyAdapter(provider:SafetyProvider) {
  return {
    async evaluateDetailed(request:CoreSafetyRequest):Promise<SafetyResult> {
      try { return await provider.evaluate(toSafetyInput(request)); }
      catch { return {status:'unavailable',findings:[],version:'unavailable',complete:false,
        limitation:'Biblioteca de demostración limitada. No sustituye una revisión completa de tus medicamentos.',
        message:'No pudimos revisar tus medicamentos en este momento.'}; }
    }
  };
}
