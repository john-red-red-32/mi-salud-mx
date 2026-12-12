import type {Store,LabMeasurement,Appointment,HealthcareContact} from '../../contracts.js';
import {groups,status,repeats,today,type LabGroup} from './lab-experience.js';
import {provenance} from './service.js';
import {localizedLab} from './lab-names.js';
import {displayName} from '../profile/model.js';
import {primaryCareContact} from '../profile/integration.js';
import {observations} from '../diary.js';
import {diary} from '../wearable/metrics.js';
import {state,DEMO_NOW} from '../appointments/service.js';
import type {Locale} from '../../i18n.js';

export const local=(l:Locale,es:string,en:string,fr:string)=>l==='fr-FR'?fr:l==='en-GB'?en:es;
const n=(v:number,l:Locale)=>new Intl.NumberFormat(l,{maximumFractionDigits:6,useGrouping:false}).format(v);
const day=(v:string,l:Locale)=>new Intl.DateTimeFormat(l,{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(v.slice(0,10)+'T12:00:00Z'));
const list=(names:string[],l:Locale)=>new Intl.ListFormat(l,{style:'long',type:'conjunction'}).format(names);
const label=(g:LabGroup,l:Locale)=>localizedLab(g.name,l);
const outside=(s:string)=>s==='low'||s==='high';
// No inferred fasting state or specimen equivalence. Restrict narrative comparisons to
// known measurements not ordinarily dependent on fasting and the same recorded laboratory.
// The existing full measurement grid remains unchanged.
const trendEligible=new Set(['Hemoglobina','Hematocrito','Leucocitos','Neutrófilos absolutos','Neutrófilos %','Ferritina','25-OH vitamina D','Vitamina B12','Hemoglobina glucosilada','TSH','T4 libre','Creatinina']);
const lab=(r:LabMeasurement)=>provenance(r)?.original.lab.trim().toLocaleLowerCase('es-MX')||'';
export function comparableHistory(g:LabGroup){
 const latest=g.latest,source=lab(latest);
 if(!source||!trendEligible.has(g.name))return [latest];
 const rows=g.rows.filter(r=>r.analyte===latest.analyte&&r.unit===latest.unit&&lab(r)===source&&Number.isFinite(r.value)&&r.measuredAt<=latest.measuredAt);
 // Multiple samples on the same day have ambiguous ordering; omit that date, including latest if ambiguous.
 const counts=new Map<string,number>();for(const r of rows)counts.set(r.measuredAt.slice(0,10),(counts.get(r.measuredAt.slice(0,10))||0)+1);
 if(counts.get(latest.measuredAt.slice(0,10))!==1)return [latest];
 return rows.filter(r=>counts.get(r.measuredAt.slice(0,10))===1).sort((a,b)=>a.measuredAt.localeCompare(b.measuredAt));
}
export type ReviewItem={group:LabGroup;history:LabMeasurement[];change:'returned'|'left'|'stable'|'up'|'down'|'unknown';score:number};
export function reviewItem(g:LabGroup):ReviewItem{
 const history=comparableHistory(g),prev=history.at(-2),last=g.latest;const a=prev?.referenceRange,b=last.referenceRange;
 const sameRange=!!a&&!!b&&a.low===b.low&&a.high===b.high&&status(prev!)!=='unknown'&&status(last)!=='unknown';
 let change:ReviewItem['change']='unknown';
 if(prev){change=sameRange&&outside(status(prev))&&status(last)==='within'?'returned':sameRange&&status(prev)==='within'&&outside(status(last))?'left':prev.value===last.value?'stable':last.value>prev.value?'up':'down';}
 return {group:g,history,change,score:(outside(g.status)?20:0)+(g.repeat?.requestedBy==='clinician'?10:g.repeat?4:0)+(change==='left'?4:0)+(change==='returned'?3:0)};
}
export function clinician(data:Store):HealthcareContact|undefined{return data.patient.fictional?primaryCareContact(data):undefined;}
export function upcomingCare(data:Store,contact?:HealthcareContact,now=DEMO_NOW):Appointment|undefined{
 const agenda=state(data);if(!contact)return undefined;
 const norm=(s:string)=>s.trim().toLowerCase();
 return data.appointments.filter(a=>{const d=agenda.details[a.id];return a.patientId===data.patient.id&&Date.parse(a.startsAt)>=Date.parse(now)&&(!d||d.status==='scheduled')&&!!d&&(!!d.professional&&norm(d.professional)===norm(contact.name)||!!contact.clinic&&!!d.clinic&&norm(d.clinic)===norm(contact.clinic));}).sort((a,b)=>a.startsAt.localeCompare(b.startsAt))[0];
}
export type LabReview={name:string;items:ReviewItem[];priorities:ReviewItem[];paragraph:string;focus:string[];fatigueIds:string[];followupIds:string[];appointmentId?:string};
export function buildLabReview(data:Store,l:Locale='es-MX',asOf=today):LabReview{
 const t=(es:string,en:string,fr:string)=>local(l,es,en,fr),name=displayName(data.patient);
 const items=data.patient.fictional?groups(data).map(reviewItem):[];
 const priorities=items.filter(i=>i.score>0).sort((a,b)=>{
 const ab=Number(outside(b.group.status))-Number(outside(a.group.status));if(ab)return ab;
 const ad=a.group.repeat?.requestedBy==='clinician'?a.group.repeat.due:'9999-12-31',bd=b.group.repeat?.requestedBy==='clinician'?b.group.repeat.due:'9999-12-31';
 return ad.localeCompare(bd)||b.score-a.score||a.group.name.localeCompare(b.group.name,'es-MX');
 }).slice(0,4);
 const focus=[...new Set((priorities.length?priorities:items.slice(0,4)).map(i=>i.group.name))];
 const since=new Date(Date.parse(asOf+'T12:00:00Z')-90*86400000).toISOString().slice(0,10);
 const fatigueIds=[...observations(data,{topic:'fatigue',from:since,to:asOf}).filter(x=>x.topic==='fatigue').map(x=>x.id),...diary(data).filter(x=>x.note==='tired'&&x.date>=since&&x.date<=asOf).map(x=>x.id)];
 const followups=repeats(data).filter(r=>r.requestedBy==='clinician');
 const appt=upcomingCare(data,clinician(data),asOf+'T00:00:00-06:00');
 const result=(paragraph:string):LabReview=>({name,items,priorities,paragraph,focus,fatigueIds,followupIds:followups.map(r=>r.id),appointmentId:appt?.id});
 if(!items.length)return result(t('Todavía no encuentro análisis confirmados en tu expediente. Cuando agregues y confirmes un informe, podremos revisar tus resultados y sus cambios. Si tienes preguntas, podemos prepararlas para tu próxima consulta.','I have not found confirmed blood tests in your record yet. Once you add and confirm a report, we can review your results and their changes. We can also prepare questions for your next consultation.','Je ne trouve pas encore d’analyses confirmées dans votre dossier. Une fois un compte rendu ajouté et confirmé, nous pourrons examiner vos résultats et leur évolution. Nous pouvons aussi préparer vos questions pour la prochaine consultation.'));
 const parts:string[]=[t('Revisé tus últimos análisis confirmados.','I checked your latest confirmed blood tests.','J’ai consulté vos dernières analyses confirmées.')];
 const returned=items.filter(i=>i.change==='returned'),within=items.filter(i=>i.group.status==='within'&&i.change!=='returned').sort((a,b)=>Number(b.history.length>1&&b.history.every(r=>status(r)==='within'))-Number(a.history.length>1&&a.history.every(r=>status(r)==='within'))),concerns=priorities.filter(i=>outside(i.group.status));
 if(returned.length){const x=list(returned.slice(0,2).map(i=>label(i.group,l)),l);parts.push(t('Una buena noticia: los últimos resultados de '+x+' volvieron al intervalo registrado.','Good news: '+x+' returned to the recorded reference interval.','Bonne nouvelle : les derniers résultats de '+x+' sont revenus dans l’intervalle de référence enregistré.'));}
 if(within.length){const stable=within.filter(i=>i.history.length>1&&i.history.every(r=>status(r)==='within')),chosen=(stable.length?stable:within).slice(0,2),x=list(chosen.map(i=>label(i.group,l)),l);parts.push(stable.length?t('Los resultados de '+x+' se mantienen dentro de sus intervalos registrados.','Results for '+x+' have stayed within their recorded ranges.','Les résultats de '+x+' restent dans leurs intervalles de référence.'):t('Los últimos resultados de '+x+' están dentro de sus intervalos registrados.','Latest results for '+x+' are within their recorded ranges.','Les derniers résultats de '+x+' sont dans leurs intervalles de référence.'));}
 if(concerns.length){const i=concerns[0],g=i.group,first=i.history[0],last=g.latest,x=label(g,l),s=g.status==='low'?t('por debajo','below','sous'):t('por encima','above','au-dessus');
 const moved=i.history.length>1&&first.value!==last.value?t(' pasó de '+n(first.value,l)+' a '+n(last.value,l)+' '+last.unit+' y está',' changed from '+n(first.value,l)+' to '+n(last.value,l)+' '+last.unit+' and is',' est passé de '+n(first.value,l)+' à '+n(last.value,l)+' '+last.unit+' et se situe'):t(' está',' is',' se situe');
 parts.push(t(x+moved+' '+s+' del intervalo de su informe.',x+moved+' '+s+' its report’s reference interval.',x+moved+' '+s+' de l’intervalle de son compte rendu.'));
 if(concerns.length>1&&!returned.length)parts.push(t('También conviene revisar '+label(concerns[1].group,l)+'.','Also worth reviewing: '+label(concerns[1].group,l)+'.','À examiner aussi : '+label(concerns[1].group,l)+'.'));
 }else if(!returned.length){const i=items.find(i=>i.change==='up'||i.change==='down'||i.change==='stable');if(i){const prev=i.history.at(-2)!,last=i.group.latest;parts.push(t(label(i.group,l)+' '+(prev.value===last.value?'se mantuvo en '+n(last.value,l):'cambió de '+n(prev.value,l)+' a '+n(last.value,l))+' '+last.unit+'.',label(i.group,l)+' '+(prev.value===last.value?'remained at '+n(last.value,l):'changed from '+n(prev.value,l)+' to '+n(last.value,l))+' '+last.unit+'.',label(i.group,l)+' '+(prev.value===last.value?'est resté à '+n(last.value,l):'est passé de '+n(prev.value,l)+' à '+n(last.value,l))+' '+last.unit+'.'));}}
 const unknown=items.filter(i=>i.group.status==='unknown').length;
 if(unknown)parts.push(t('Hay resultados sin intervalo registrado; no puedo clasificarlos.','Some results have no recorded reference interval; I cannot classify them.','Certains résultats n’ont pas d’intervalle enregistré ; je ne peux pas les classer.'));
 if(items.every(i=>i.history.length<2))parts.push(t('Aún no hay mediciones previas comparables.','There are no comparable earlier measurements yet.','Il n’y a pas encore de mesures antérieures comparables.'));
 if(fatigueIds.length&&items.some(i=>i.group.name==='Hemoglobina'&&outside(i.group.status)))parts.push(t('También anotaste cansancio; coméntalo con tu médico, sin asumir una causa.','You also recorded fatigue; discuss both with your doctor without assuming a cause.','Vous avez aussi noté de la fatigue ; parlez-en à votre médecin sans supposer de cause.'));
 if(followups.length){const r=followups[0];parts.push(t('Seguimiento registrado de '+localizedLab(r.analyte,l)+' para el '+day(r.due,l)+'.','Follow-up for '+localizedLab(r.analyte,l)+' is recorded for '+day(r.due,l)+'.','Suivi de '+localizedLab(r.analyte,l)+' est enregistré pour le '+day(r.due,l)+'.'));}
 if(!concerns.length&&!returned.length&&!within.length&&!unknown)parts.push(t('Podemos revisar lo que tienes registrado.','We can review what is recorded.','Nous pouvons examiner les données enregistrées.'));
 parts.push(t('Los análisis no definen por sí solos tu salud.','Blood tests alone do not define your health.','Les analyses ne définissent pas à elles seules votre santé.'));
 return result(parts.join(' '));
}
export function shortResult(i:ReviewItem,l:Locale){const t=(es:string,en:string,fr:string)=>local(l,es,en,fr),g=i.group;
 const note=g.status==='low'?t('Por debajo de la referencia del informe.','Below the report’s reference range.','Sous l’intervalle du compte rendu.'):g.status==='high'?t('Por encima de la referencia del informe.','Above the report’s reference range.','Au-dessus de l’intervalle du compte rendu.'):i.change==='returned'?t('Volvió al intervalo registrado.','Returned to the recorded range.','Retour dans l’intervalle enregistré.'):g.status==='within'?t('Dentro del intervalo del informe.','Within the report’s range.','Dans l’intervalle du compte rendu.'):t('Sin referencia registrada.','No recorded reference range.','Aucun intervalle enregistré.');
 return note+(g.repeat?' '+t('Seguimiento: ','Follow-up: ','Suivi : ')+day(g.repeat.due,l)+'.':'');
}
