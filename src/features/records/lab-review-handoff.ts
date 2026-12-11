import type {Store} from '../../contracts.js';
import type {LabFocus} from '../voice/lab-query.js';
import {buildLabReview} from './lab-review.js';
let requestedPatient:string|undefined;
export function requestLabReview(data:Store){if(data.patient.fictional)requestedPatient=data.patient.id;}
export function takeLabReview(data:Store):LabFocus|undefined{
 const patient=requestedPatient;requestedPatient=undefined;
 if(!patient||!data.patient.fictional||data.patient.id!==patient)return undefined;
 const focus=buildLabReview(data).focus;return {names:focus};
}
export function reviewQuestion(s:string){return /(?:estos resultados|esos resultados|este resumen|esta tendencia|estas cifras|como han cambiado|que significa esto|que debo revisar|these results|those results|this summary|this trend|how have they changed|what does this mean|ces resultats|ce resume|cette tendance|comment ont-ils evolue|que signifie cela)/.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());}
