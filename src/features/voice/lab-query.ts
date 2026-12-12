import {educationContent} from '../records/lab-education.js';
import {reviewQuestion} from '../records/lab-review-handoff.js';
import type {Store} from '../../contracts.js';
import {groups,type LabGroup} from '../records/lab-experience.js';
import {aliasesFor,labNames,normalizeLab,localizedLab} from '../records/lab-names.js';
import {provenance,details} from '../records/service.js';
import {translator,dateLabel,numberLabel,type Language,type Lab,type MedicalCard} from './presentation.js';
import type {Services,Tool} from './engine.js';
export type LabFocus={names:string[];from?:string;recent?:string[];measurementKey?:string};
type Query={names:string[];from?:string;abnormal:boolean;previous:boolean;dateOnly:boolean;trend:boolean;general:boolean;measurementKey?:string;educational?:boolean};
const unique=(x:string[])=>[...new Set(x)];
const text=(s:string)=>normalizeLab(s).replace(/[¿?¡!]/g,' ').replace(/\s+/g,' ').trim();
const esc=(s:string)=>s.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&');
const boundaries=(s:string)=>new RegExp('(?:^|[^a-z0-9])('+esc(s)+')(?=$|[^a-z0-9])','g');
function extract(s:string,data:Store){const candidates=[...labNames.map(e=>({name:e.name,aliases:aliasesFor(e)})),...groups(data).map(g=>({name:g.name,aliases:[normalizeLab(g.name)]}))];const hits:{name:string;start:number;end:number}[]=[];for(const c of candidates)for(const a of c.aliases){if(!a)continue;for(const m of s.matchAll(boundaries(a))){const start=(m.index||0)+m[0].length-m[1].length;hits.push({name:c.name,start,end:start+m[1].length});}}
 // Prefer the longest complete analyte, never match Hb inside HbA1c or vitamin D inside calcitriol.
 const chosen:typeof hits=[];for(const h of hits.sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start)){if(!chosen.some(c=>c.start<h.end&&h.start<c.end))chosen.push(h);}return unique(chosen.sort((a,b)=>a.start-b.start).map(x=>x.name));}
const domains=[{pattern:/\b(tiroides|thyroid|thyroide)\b/,names:['TSH','T4 libre','T4 total','T3 libre','T3 total']},{pattern:/\b(funcion renal|rinones|kidney function|fonction renale)\b/,names:['Creatinina','Filtrado glomerular estimado','Urea','Nitrógeno ureico']},{pattern:/\b(funcion hepatica|higado|liver function|fonction hepatique|foie)\b/,names:['ALT','AST','GGT','Fosfatasa alcalina','Bilirrubina total','Bilirrubina directa','Albúmina']}];
const months=[['enero','january','janvier'],['febrero','february','fevrier'],['marzo','march','mars'],['abril','april','avril'],['mayo','may','mai'],['junio','june','juin'],['julio','july','juillet'],['agosto','august','aout'],['septiembre','september','septembre'],['octubre','october','octobre'],['noviembre','november','novembre'],['diciembre','december','decembre']];
function since(s:string){const m=s.match(/\b(?:desde|since|depuis)\s+(\d{4}-\d{2}-\d{2})\b/);if(m&&Number.isFinite(Date.parse(m[1])))return m[1];for(const [i,ms] of months.entries()){const m=s.match(new RegExp('\\b(?:desde|since|depuis)\\s+('+ms.join('|')+')(?:\\s+(?:de\\s+)?(20\\d{2}))?\\b'));if(m)return (m[2]||'2026')+'-'+String(i+1).padStart(2,'0')+'-01';}return undefined;}
export function labQuery(input:string,data:Store,focus?:LabFocus):Query|null{
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')return null;
 const full=text(input);
 // A contrast clause or final explicit question takes precedence over historical context.
 const contrasts=full.split(/\b(?:pero|sin embargo|but|however|mais|pourtant)\b/);let target=contrasts.length>1?contrasts.at(-1)!:full;
 const firstQuestion=input.indexOf('¿');if(contrasts.length===1&&firstQuestion>=0&&extract(text(input.slice(firstQuestion)),data).length)target=text(input.slice(firstQuestion));
 let names=extract(target,data);const all=groups(data);if(!names.some(n=>n.startsWith('Neutrófilos'))&&/\b(?:neutrofilos|neutrophils|neutrophiles)\b/.test(target)){const variants=['Neutrófilos absolutos','Neutrófilos %'];const known=variants.filter(n=>all.some(g=>g.name===n));names.push(...(known.length?known:variants));}for(const d of domains)if(d.pattern.test(target)&&!names.length){const known=d.names.filter(n=>all.some(g=>g.name===n));names.push(...(known.length?known:[d.names[0]]));}
 const abnormal=/fuera (?:de |del )?(?:rango|intervalo)|abnormal|out of range|hors (?:norme|intervalle)/.test(target);
 const general=/\b(?:analisis|resultados|laboratorio|blood tests?|blood results?|blood ?work|lab results?|analyses|resultats|bilan sanguin)\b/.test(target);
 const previous=/\b(?:cuanto tenia antes|cuanto era antes|anterior|previous|before|auparavant|precedent|avant)\b/.test(target);
 const dateOnly=/\b(?:cuando|ultima vez|fecha|when|last time|date|quand|derniere fois)\b/.test(target);
 const trend=/cambi|evoluci|mejor|empeor|compar|histor|trend|chang|improv|wors|evolu|amelior|degrad|depuis|since|desde/.test(target);
 const educational=/que significa|que mide|para que sirve|por que esta|por que salio|what does|what is|why is|why was|que mesure|que signifie|pourquoi/.test(target);
 const follow=reviewQuestion(target)||/cuanto tenia|cuanto era|ese analisis|esa medicion|los dos|ambos|ambas|esto|esos resultados|that test|those results|both|how much was|what was it|ce test|cette analyse|les deux|combien|ces resultats|tiene que ver|puede explicar|puede causar|puede contribuir|relacion.*cansancio|could that explain|could this explain|related to my fatigue|lie a ma fatigue|expliquer ma fatigue/.test(target);
 const scoped=!!focus?.measurementKey&&!abnormal&&(!names.length&&follow||names.length===1&&names[0]===focus.names[0]);
 if(!names.length&&!abnormal&&focus?.names.length&&follow){const compare=/los dos|ambos|ambas|both|les deux/.test(target);names=(compare&&focus.names.length===1&&focus.recent?.length===2?focus.recent:focus.names).slice();}
 // No generic laboratory fallback when a named test has been requested. A fatigue narrative without a laboratory request stays contextual.
 if(!names.length&&!abnormal&&!general)return null;
 if(!names.length&&general&&/cansad|fatig|tired|exhausted|epuise/.test(target)&&!/[?¿]|resultado|result|trend|cambi/.test(input))return null;
 if(!names.length)names=unique(all.filter(g=>!abnormal||g.status==='low'||g.status==='high').map(g=>g.name));
 return {names,from:since(target)||(follow?focus?.from:undefined),abnormal,previous,dateOnly,trend,general:!extract(target,data).length&&!follow,measurementKey:scoped?focus?.measurementKey:undefined,educational};
}
export function labRows(g:LabGroup):Lab[]{return g.rows.map(l=>({name:g.name,date:l.measuredAt,value:l.value,unit:l.unit,range:l.referenceRange||null,original:provenance(l)?.original,sourceDocumentId:l.documentId}));}
export function lookupLab(data:Store,name:string){return groups(data).filter(g=>g.name===name);}
export function groupCards(g:LabGroup,data:Store,from?:string):Extract<MedicalCard,{kind:'lab'}>{const rows=labRows(g).filter(x=>!from||x.date>=from),doc=data.documents.find(d=>d.id===g.latest.documentId);return {kind:'lab',name:g.name,key:g.key,rows:rows.length?rows:labRows(g),...(from?{from}:{}),report:doc?{title:doc.title,date:doc.date,followup:details(doc)?.confirmed.followup||''}:undefined,repeat:g.repeat?{due:g.repeat.due,reason:g.repeat.reason}:undefined};}
export function answerLabs(q:Query,data:Store,svc:Services,l:Language){const t=translator(l),cards:MedicalCard[]=[],parts:string[]=[],found:string[]=[];const nameLimit=q.names.length;for(const name of q.names){const label=localizedLab(name,l);const result=svc.read('getLaboratoryResults','lab:'+name);if(result.status!=='ok'||!Array.isArray(result.data)){parts.push(t('No encuentro resultados confirmados de '+label+' en tu expediente.','I cannot find confirmed '+label+' results in your record.','Je ne trouve pas de résultat confirmé pour '+label+' dans votre dossier.'));continue;}
 for(const g of result.data as LabGroup[]){if(q.measurementKey&&g.key!==q.measurementKey)continue;if(q.abnormal&&g.status!=='low'&&g.status!=='high')continue;const rows=g.rows.filter(x=>!q.from||x.measuredAt>=q.from);if(!rows.length){parts.push(t(label+': no hay resultados desde '+dateLabel(q.from!,l)+'.',label+': no results since '+dateLabel(q.from!,l)+'.',label+' : aucun résultat depuis le '+dateLabel(q.from!,l)+'.'));cards.push(groupCards(g,data));found.push(name);continue;}
 const last=rows.at(-1)!,first=rows[0],prior=rows.at(-2);const edu=q.educational?educationContent(last,l==='en'?'en-GB':l==='fr'?'fr-FR':'es-MX'):undefined;const recordedStatus=edu?.status||g.status;const classification=recordedStatus==='low'?t('por debajo del intervalo','below the reference interval','sous l’intervalle de référence'):recordedStatus==='high'?t('por encima del intervalo','above the reference interval','au-dessus de l’intervalle de référence'):recordedStatus==='within'?t('dentro del intervalo','within the reference interval','dans l’intervalle de référence'):t('sin clasificación fiable','without a reliable classification','sans classification fiable');
 const value=(r:typeof last)=>numberLabel(r.value,l)+' '+r.unit;
 const when=dateLabel(last.measuredAt,l);
 let part=t(label+': el '+when+', '+value(last)+', '+classification+'.',label+': on '+when+', '+value(last)+', '+classification+'.',label+' : le '+when+', '+value(last)+', '+classification+'.');
 if(q.previous){part=prior?t(label+': antes, el '+dateLabel(prior.measuredAt,l)+', tenías '+value(prior)+'. El último resultado fue '+value(last)+' ('+when+').',label+': the previous result on '+dateLabel(prior.measuredAt,l)+' was '+value(prior)+'. Latest: '+value(last)+' ('+when+').',label+' : le résultat précédent du '+dateLabel(prior.measuredAt,l)+' était de '+value(prior)+'. Dernier : '+value(last)+' ('+when+').'):t(label+': solo encuentro un resultado, del '+when+'.',label+': I found only one result, on '+when+'.',label+' : je ne trouve qu’un résultat, du '+when+'.');}
 else if(q.trend&&rows.length>1){
  const difference=last.value-first.value,delta=numberLabel(Math.abs(difference),l)+' '+last.unit;
  const motion=difference>0?t('subió','increased','a augmenté'):difference<0?t('bajó','decreased','a diminué'):t('se mantuvo igual','stayed unchanged','est restée stable');
  part+=t(' Del primero al último resultado, ',' From the first to the latest result, ',' Du premier au dernier résultat, ')+label+' '+motion+(difference?' '+delta:'')+' ('+value(first)+' → '+value(last)+').';
 }
 else if(q.trend)part+=' '+t('Solo hay una medición confirmada para esta comparación.','Only one confirmed measurement is available for comparison.','Une seule mesure confirmée est disponible pour cette comparaison.');
 if(q.trend&&name==='Hemoglobina')part+=' '+t('La hemoglobina transporta oxígeno en los glóbulos rojos.','Haemoglobin carries oxygen in red blood cells.','L’hémoglobine transporte l’oxygène dans les globules rouges.');
 if(q.trend&&name==='Ferritina')part+=' '+t('La ferritina ayuda a estimar las reservas de hierro.','Ferritin helps assess stored iron.','La ferritine permet d’évaluer les réserves en fer.');
 if(edu){const e=edu;part+=' '+e.definition+' '+e.meaning;cards.push({kind:'other',card:{title:e.heading,body:e.meaning,source:e.source?'MedlinePlus · '+e.checkedAt:undefined,url:e.source}});}
 if(nameLimit<=4)parts.push(part);cards.push(groupCards(g,data,q.from));found.push(name);}
 }
 const intro=q.abnormal?t('Revisé los últimos resultados confirmados.','I checked the latest confirmed results.','J’ai vérifié les derniers résultats confirmés.'):t('Claro, Mariana. Revisé tu expediente.','Of course, Mariana. I checked your records.','Bien sûr, Mariana. J’ai consulté votre dossier.');
 const bulk=nameLimit>4?t('Encontré '+cards.length+' grupos de resultados. Los detalles y fechas están en las tarjetas.','I found '+cards.length+' result groups. Dates and details are in the cards.','J’ai trouvé '+cards.length+' groupes de résultats. Les dates et détails figurent sur les cartes.'):'';
 const missing=q.abnormal&&!cards.length?t('No encontré últimos resultados clasificados fuera del intervalo registrado. Eso no significa que todos los análisis estén disponibles.','I found no latest results classified outside the recorded reference interval. That does not mean all tests are available.','Aucun dernier résultat n’est classé hors de l’intervalle enregistré. Cela ne signifie pas que tous les tests sont disponibles.'):'';
 return {text:[intro,...parts,bulk,missing].filter(Boolean).join(' '),after:q.trend?t('Un cambio numérico no demuestra por sí solo una mejoría o un empeoramiento de tu salud.','A numerical change alone does not establish improvement or deterioration.','Une variation numérique ne démontre pas à elle seule une amélioration ou une aggravation.'):'' ,cards,focus:{names:q.names,from:q.from,measurementKey:q.measurementKey} as LabFocus,found:unique(found)};}
export function labToolCount(tool:Tool,id:string|undefined,result:unknown){if(tool==='getLaboratoryResults'&&id?.startsWith('lab:')&&Array.isArray(result))return (result as LabGroup[]).reduce((n,g)=>n+g.rows.length,0);return undefined;}
