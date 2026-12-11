import {groups} from './lab-experience.js';
import type {Store} from '../../contracts.js';
import type {LabFocus} from '../voice/lab-query.js';
import {buildLabReview} from './lab-review.js';
let requestedPatient:string|undefined,requestedKey:string|undefined;
export function requestLabMeasurement(data:Store,key:string){if(data.patient.fictional){requestedPatient=data.patient.id;requestedKey=key;}}
export function requestLabReview(data:Store){if(data.patient.fictional){requestedPatient=data.patient.id;requestedKey=undefined;}}
export function takeLabReview(data:Store):LabFocus|undefined{
 const patient=requestedPatient,key=requestedKey;requestedPatient=undefined;requestedKey=undefined;
 if(!patient||!data.patient.fictional||data.patient.id!==patient)return undefined;
 if(key){const g=groups(data).find(x=>x.key===key);return g?{names:[g.name],measurementKey:g.key}:undefined;}
 const focus=buildLabReview(data).focus;return {names:focus};
}
export function reviewQuestion(s:string){return /(?:este resultado|ese resultado|que significa|que mide|por que esta|por que salio|this result|that result|what does|why is it|ce resultat|que mesure|pourquoi|estos resultados|esos resultados|este resumen|esta tendencia|estas cifras|como han cambiado|que significa esto|que debo revisar|these results|those results|this summary|this trend|how have they changed|what does this mean|ces resultats|ce resume|cette tendance|comment ont-ils evolue|que signifie cela)/.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());}
