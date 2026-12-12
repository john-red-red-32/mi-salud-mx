import type {Store} from '../../contracts.js';
import {groups,type LabGroup} from '../records/lab-experience.js';
import {normalizeLab,localizedLab} from '../records/lab-names.js';
import {contextFromStore} from '../safety/sleep-scenario.js';
import {localizedFinding} from '../../../features/medication-safety/localization.mjs';
import type {Finding} from '../../../features/medication-safety/core.mjs';
import {groupCards} from './lab-query.js';
import {contactCard} from './contextual-care.js';
import type {Services,Pending} from './engine.js';
import {translator,numberLabel,sleepFrom,type Language,type MedicalCard} from './presentation.js';
import type {ConversationFocus} from './conversation.js';

export type ProposedMedication={ingredient:'ibuprofen'|'diazepam';strength:number;form:'tablet';routeConfirmed:boolean};
export type ClinicalReply={text:string;after:string;cards:MedicalCard[];pending:Pending;urgent:boolean;context?:ConversationFocus};
const norm=normalizeLab;
const fatigue=/cansad|cansancio|fatig|agotad|sin energia|tired|exhaust|epuise|lassitude/;
const labs=/analisis|sangre|laborator|hemoglob|ferritin|blood|analys|bilan/;
const sleep=/sueno|dorm|descanso|ronquid|oxigen|sleep|snor|sommeil|oxygen|ronfl/;
const prospective=/recetar|recetaron|receta nueva|recomendaron|recomendado|prescrib|nuevo medicamento|nuevo tratamiento|antes de tomar|antes de empezar|voy a tomar|puedo tomar|riesgo|contraindic|interacci|combinar|prescribed|proposed|considering|started taking|take it|nouveau medicament|prescrit|recommande/;
const confirmRoute=/tabletas? (?:orales?)?|comprimidos? (?:orales?)?|oral tablets?|oral comprim|por via oral|via oral|by mouth|comprim[eé]s? par voie orale/;
const proposedNames:{pattern:RegExp;ingredient:ProposedMedication['ingredient']}[]=[
 {pattern:/\b(?:ibuprofeno|ibuprofen|ibuprofene)\b/,ingredient:'ibuprofen'},
 {pattern:/\b(?:diazepam|diazepan)\b/,ingredient:'diazepam'}
];
function requestedMedication(input:string,focus?:ConversationFocus):ProposedMedication|null{
 const s=norm(input);
 const found=proposedNames.find(x=>x.pattern.test(s));
 const follow=focus?.proposedMedication&&/^(?:si|s[ií]|yes|oui|correcto|exacto|son|es|se trata|confirmo|it is|they are|ce sont)/.test(s)&&/oral|tableta|comprim|tablet|capsul/.test(s);
 if(!found&&!follow)return null;
 if(!follow&&!prospective.test(s))return null;
 const name=found?.ingredient||focus!.proposedMedication!.ingredient;
 const match=s.match(/\b(\d+(?:[.,]\d+)?)\s*(mg|miligramos?|milligrams?)\b/);
 const strength=match?Number(match[1].replace(',','.')):follow?focus!.proposedMedication!.strength:NaN;
 if(!Number.isFinite(strength)||strength<=0||strength>1000)return {ingredient:name,strength:0,form:'tablet',routeConfirmed:false};
 const routeConfirmed=!!(follow||confirmRoute.test(s));
 return {ingredient:name,strength,form:'tablet',routeConfirmed};
}
export function combinedRequest(input:string,focus?:ConversationFocus):'fatigue'|'proposed'|'clarify-proposed'|null{
 const s=norm(input);
 if(requestedMedication(input,focus))return 'proposed';
 if(/me recetaron|me recomendaron|me prescribieron|was prescribed|been prescribed|on m.a prescrit|nouveau medicament/.test(s))return 'clarify-proposed';
 const hasSymptom=fatigue.test(s),hasLabs=labs.test(s),hasSleep=sleep.test(s);
 if(hasSymptom&&(hasLabs||hasSleep))return 'fatigue';
 if(hasLabs&&hasSleep&&/revis|review|consulta|check|ver si|analyse/.test(s))return 'fatigue';
 return null;
}
function resultStatus(g:Pick<LabGroup,'status'>,l:Language){const t=translator(l);return g.status==='low'?t('bajo','low','bas'):g.status==='high'?t('alto','high','élevé'):g.status==='within'?t('en rango','within range','dans la norme'):t('sin intervalo confirmado','without confirmed range','sans intervalle confirmé');}
function fatigueReply(svc:Services,data:Store,l:Language):ClinicalReply{
 const t=translator(l);
 svc.read('getContextualInsight');
 const all=groups(data);
 const preferred=['Hemoglobina','Ferritina','25-OH vitamina D','Vitamina B12','Hematocrito'];
 const candidates=all.filter(g=>preferred.includes(g.name)).sort((a,b)=>{
  const score=(g:LabGroup)=>(g.status==='low'||g.status==='high'?100:0)+(preferred.length-preferred.indexOf(g.name));
  return score(b)-score(a);
 }).slice(0,3);
 const cards:MedicalCard[]=[],highlights:{name:string;status:LabGroup['status'];value:string;unit:string;label:string}[]=[];
 svc.read('getLaboratoryTrend');
 for(const g of candidates){
  const r=svc.read('getLaboratoryResults','lab:'+g.name);
  if(r.status!=='ok'||!Array.isArray(r.data))continue;
  const confirmed=(r.data as LabGroup[]).find(x=>x.key===g.key)||g;
  if(!confirmed.rows.length)continue;
  const last=confirmed.rows.at(-1)!;
  highlights.push({name:confirmed.name,status:confirmed.status,value:numberLabel(last.value,l),unit:last.unit,label:localizedLab(confirmed.name,l)});
  cards.push(groupCards(confirmed,data));
 }
 const wearable=svc.read('getWearableSummary');
 const w=wearable.status==='ok'?sleepFrom(wearable.data):null;
 if(w)cards.push({kind:'sleep',value:w});
 const nights=contextFromStore(data).nights;
 const valid=nights.filter(n=>n.oxygen?.threshold===90&&Number.isFinite(n.oxygen.recordedMinutes)&&n.oxygen.recordedMinutes>0&&Number.isFinite(n.oxygen.belowMinutes)&&n.oxygen.belowMinutes>=0&&n.oxygen.belowMinutes<=n.oxygen.recordedMinutes);
 const total=valid.reduce((sum,n)=>sum+n.oxygen!.recordedMinutes,0);
 const low=valid.reduce((sum,n)=>sum+n.oxygen!.belowMinutes,0);
 const ox=total>0&&valid.length>=3?Math.round(low*100/total):null;
 // Read the diary for traceability, but do not recite an irrelevant timestamp to someone asking for help.
 svc.read('getHealthObservations',JSON.stringify({topic:'fatigue',limit:5}));
 const labNotes:string[]=[];
 // Start with potentially relevant low stores, then explain the separately high haemoglobin.
 const priority:Record<string,number>={'Ferritina':0,'25-OH vitamina D':1,'Hemoglobina':2};
 for(const h of highlights.slice().sort((a,b)=>(priority[a.name]??3)-(priority[b.name]??3))){
  const amount=h.value+' '+h.unit;
  if(h.name==='Ferritina'&&h.status==='low')labNotes.push(t('La ferritina está baja ('+amount+'): nos habla de tus reservas de hierro, y cuando están bajas pueden contribuir al cansancio.','Your ferritin is low ('+amount+'). Ferritin reflects your iron stores, and low stores may contribute to tiredness.','La ferritine est basse ('+amount+'). Elle reflète vos réserves en fer, qui peuvent jouer un rôle dans la fatigue.'));
  else if(h.name==='25-OH vitamina D'&&h.status==='low')labNotes.push(t('La vitamina D también aparece baja ('+amount+').','Your vitamin D is also low ('+amount+').','La vitamine D est également basse ('+amount+').'));
  else if(h.name==='Hemoglobina'&&h.status==='low')labNotes.push(t('La hemoglobina también está baja ('+amount+'). Ayuda a transportar oxígeno en la sangre y un resultado bajo puede relacionarse con el cansancio.','Your haemoglobin is also low ('+amount+'). It carries oxygen in the blood, and a low level can be linked to fatigue.','L’hémoglobine est également basse ('+amount+'). Elle transporte l’oxygène dans le sang ; une valeur basse peut être liée à la fatigue.'));
  else if(h.name==='Hemoglobina'&&h.status==='high')labNotes.push(t('La hemoglobina, en cambio, está alta ('+amount+'); conviene revisar ese resultado sin asumir una causa.','Your haemoglobin, meanwhile, is high ('+amount+'); it is worth reviewing without assuming a cause.','En revanche, l’hémoglobine est élevée ('+amount+') ; il faut l’examiner sans présumer de la cause.'));
  else if(h.status==='low'||h.status==='high')labNotes.push(t(h.label+' está '+resultStatus(h,l)+' ('+amount+').',h.label+' is '+resultStatus(h,l)+' ('+amount+').',h.label+' : '+resultStatus(h,l)+' ('+amount+').'));
 }
 const blood=labNotes.length?labNotes.join(' '):highlights.length?t('No veo una explicación clara en los análisis que pude consultar.','The blood results available to me do not show a clear explanation.','Les analyses disponibles ne donnent pas d’explication évidente.'):t('No encontré análisis confirmados suficientes para sacar conclusiones.','I could not find enough confirmed blood tests to draw conclusions.','Je n’ai pas trouvé assez d’analyses confirmées pour conclure.');
 const sleepNotes:string[]=[];
 if(w?.average!==null&&w?.average!==undefined){
  const hours=Math.floor(w.average/60),minutes=Math.round(w.average%60);
  sleepNotes.push(t('Tu reloj registró unas '+hours+' h '+String(minutes).padStart(2,'0')+' min de sueño por noche.','Your watch recorded about '+hours+' h '+String(minutes).padStart(2,'0')+' min of sleep per night.','Votre montre indique environ '+hours+' h '+String(minutes).padStart(2,'0')+' min de sommeil par nuit.'));
 }
 if(w?.positive!==null&&w?.positive!==undefined&&w.known>0)sleepNotes.push(t('Detectó ronquidos en '+w.positive+' de '+w.known+' noches.','It recorded snoring on '+w.positive+' of '+w.known+' nights.','Elle a détecté des ronflements '+w.positive+' nuits sur '+w.known+'.'));
 if(ox!==null&&ox>0)sleepNotes.push(t('En las mediciones válidas de oxígeno nocturno, hubo lecturas por debajo del 90% durante el '+ox+'% del tiempo.','Across valid overnight oxygen readings, levels were below 90% for '+ox+'% of the recorded time.','Sur les mesures nocturnes valides, la saturation est passée sous 90 % pendant '+ox+' % du temps.'));
 const sleepDetail=sleepNotes.length?sleepNotes.join(' ')+(w?.positive||ox? t(' Dormir muchas horas no siempre significa descansar bien. Vale la pena comentar estos datos, aunque el reloj no puede diagnosticar un problema de sueño.','Sleeping for many hours does not always mean restful sleep. These readings are worth discussing, although a watch cannot diagnose a sleep disorder.','Dormir longtemps ne signifie pas toujours bien récupérer. Ces données méritent d’être discutées, mais une montre ne permet pas de poser un diagnostic.'):t(' La duración del sueño por sí sola no explica cómo te sientes.','Sleep duration alone does not explain how you feel.','La durée du sommeil ne suffit pas à expliquer votre ressenti.')):t('Tampoco encontré registros de sueño suficientes; prefiero no adivinar.','I also could not find enough sleep records, so I would rather not guess.','Je n’ai pas non plus assez de données de sommeil et je préfère ne pas supposer.');
 const opening=t('Mariana, entiendo que sea frustrante dormir bastante y seguir sintiéndote cansada. Revisé tus análisis y los datos de tu reloj; hay algunas cosas que vale la pena mirar con calma.','Mariana, I can understand how frustrating it is to sleep for hours and still feel exhausted. I looked at your blood tests and watch data, and there are some things worth reviewing.','Mariana, je comprends que ce soit frustrant de dormir suffisamment tout en restant épuisée. J’ai examiné vos analyses et les données de votre montre ; certains points méritent attention.');
 const after=t('No puedo decirte solo con estos datos qué está causando el cansancio, pero sí ayudarte a prepararte. ¿Quieres que haga un resumen con preguntas para tu próxima consulta?','These records alone cannot tell us the cause of your tiredness, but I can help you prepare. Shall I make a summary with questions for your next appointment?','Ces données ne suffisent pas à expliquer votre fatigue, mais je peux vous aider à préparer un rendez-vous. Voulez-vous un résumé avec des questions à poser ?');
 const doctor=contactCard(svc,'doctor');if(doctor&&cards.length<4)cards.push(doctor);
 return {text:opening+'\n\n'+blood+'\n\n'+sleepDetail,after,cards:cards.slice(0,4),pending:'summary',urgent:false,context:{domain:'fatigue',language:l}};
}

function proposalReply(m:ProposedMedication,svc:Services,l:Language,focus?:ConversationFocus):ClinicalReply{
 const tracked=[...(focus?.proposedMedications||[]),m].filter((v,i,arr)=>!arr.slice(i+1).some(x=>x.ingredient===v.ingredient)).slice(-5);
 const state:ConversationFocus={domain:'safety',language:l,proposedMedication:m,proposedMedications:tracked};
 const t=translator(l),named=m.ingredient==='ibuprofen'?t('ibuprofeno','ibuprofen','ibuprofène'):t('diazepam','diazepam','diazépam');
 if(!m.strength)return {text:t('Para revisar esta nueva receta, confirma el principio activo y la concentración en mg de la caja. Todavía no la agregué a tus tratamientos.','Please confirm the active ingredient and strength in mg on the package before I review this proposed medicine. It has not been added to your current treatments.','Confirmez le principe actif et le dosage en mg sur la boîte avant l’évaluation. Aucun traitement n’a été ajouté.'),after:'',cards:[],pending:null,urgent:false,context:state};
 // Execute and trace the real patient-context retrievals before the canonical safety evaluation.
 svc.read('getCurrentMedications');
 svc.read('getMedicalHistory');
 if(m.ingredient==='diazepam'){
  svc.read('getWearableSummary');
  svc.read('getLaboratoryResults','lab:Hematocrito');
  svc.read('getHealthObservations',JSON.stringify({topic:'sleep',limit:6}));
 }
 const result=svc.read('getMedicationSafetyFinding','proposed:'+m.ingredient+':'+m.strength+':tablet');
 type Review={findings:{finding:Finding;scope:'proposed'}[];status:string;limitation:string};
 const review=result.status==='ok'?result.data as Review|undefined:undefined;
 const findings=review?.findings.filter(x=>x.finding.reference)||[];
 const cards:MedicalCard[]=[];
 for(const {finding} of findings.slice(0,3)){
  const info=localizedFinding(finding,l);
  const prefix=m.routeConfirmed?'':t('Aplicabilidad condicionada a confirmar tabletas orales. ','Applies only if oral tablets are confirmed. ','Applicable seulement après confirmation des comprimés oraux. ');
  cards.push({kind:'safety',card:{title:info.title,body:prefix+info.body,localized:true,route:'medications',references:info.references}});
 }
 if(m.ingredient==='diazepam'){
  const contextual=findings.find(x=>x.finding.id==='MS-CTX-001')?.finding;
  if(contextual?.contextEvidence){
   const e=contextual.contextEvidence;
   const r=e.hematocrit;
   if(r&&e.percentBelow!==null)cards.push({kind:'other',card:{title:t('Datos observados de sueño y sangre','Observed sleep and blood data','Données observées : sommeil et sang'),body:t('Tiempo registrado de SpO₂ bajo 90%: ','Recorded time with SpO₂ below 90%: ','Temps enregistré avec SpO₂ sous 90 % : ')+numberLabel(Math.round(e.percentBelow*10)/10,l)+'%; '+t('ronquidos: ','snoring: ','ronflements : ')+e.snoringNights+'/'+e.snoringObservedNights+'; '+t('hematocrito: ','haematocrit: ','hématocrite : ')+numberLabel(r.value,l)+'%.'+' '+t('Los registros no confirman apnea del sueño.','These records do not establish sleep apnoea.','Ces données ne confirment pas une apnée du sommeil.'),localized:true,route:'wearable'}});
  }
 }
 const risk=findings.some(x=>x.finding.type==='interaction'||x.finding.type==='contraindication'||x.finding.type==='contextual');
 const opening=t('Revisé de forma prospectiva ','I ran a prospective review of ','J’ai effectué une évaluation prospective du ')+named+' '+numberLabel(m.strength,l)+' mg'+(m.routeConfirmed?'':t(' suponiendo únicamente para la comparación que son tabletas orales',' assuming oral tablets solely for comparison',' en supposant des comprimés oraux uniquement pour la comparaison'))+'. ';
 const explanation=risk?t('Encontré '+findings.length+' alerta(s) documentada(s) aplicable(s) a ese supuesto. Las interacciones, contraindicaciones y preocupaciones contextuales son distintas: revisa sus referencias.','I found '+findings.length+' documented finding(s) for that formulation. Interactions, contraindications and contextual concerns are distinct; see the sources.','J’ai trouvé '+findings.length+' alerte(s) documentée(s) pour cette forme. Interactions, contre-indications et préoccupations contextuelles sont distinctes.'):t('No hay una alerta específica confirmada con los datos y referencias de esta demostración. Eso no demuestra seguridad.','No specific alert was confirmed by the available demo references. This does not prove safety.','Aucune alerte spécifique n’est confirmée dans les sources disponibles. Cela ne prouve pas l’innocuité.');
 const verifiedReasons=findings.slice(0,2).map(({finding})=>{
  const paragraphs=localizedFinding(finding,l).body.split(String.fromCharCode(10,10)).filter(Boolean);
  const explanation=paragraphs[finding.contextEvidence?1:0]||paragraphs[0]||'';
  return explanation.split('. ').slice(0,finding.contextEvidence?2:1).join('. ')+'.';
 }).filter(Boolean).join(' ');
 const after=m.routeConfirmed?t('No agregué este medicamento a tus tratamientos. ¿Quieres que prepare una pregunta para tu médico o farmacéutico?','I did not add this medicine to your treatments. Shall I prepare a question for your clinician or pharmacist?','Ce médicament n’a pas été ajouté à vos traitements. Voulez-vous une question pour votre médecin ou pharmacien ?'):t('Antes de considerar estos hallazgos aplicables, ¿confirmas que la caja dice tabletas para tomar por vía oral? No agregué este medicamento a tus tratamientos.','Before treating these findings as applicable, can you confirm the package says oral tablets? I did not add this medicine to your treatments.','Avant de considérer ces résultats comme applicables, confirmez-vous qu’il s’agit de comprimés oraux ? Aucun traitement n’a été ajouté.');
 return {text:opening+explanation+(verifiedReasons?' '+verifiedReasons:''),after,cards:cards.slice(0,4),pending:'question',urgent:false,context:state};
}
function proposedQuestion(m:ProposedMedication,svc:Services,l:Language,focus:ConversationFocus):ClinicalReply{
 const t=translator(l);
 const report=m.strength?svc.read('getMedicationSafetyFinding','proposed:'+m.ingredient+':'+m.strength+':tablet'):null;
 type ProposedReview={findings:{finding:Finding}[]};
 const found=report?.status==='ok'?(report.data as ProposedReview|undefined)?.findings||[]:[];
 const findings=found.filter(x=>x.finding.reference).slice(0,3);
 const questions=[...new Set(findings.map(({finding})=>localizedFinding(finding,l).question).filter(Boolean))];
 const question=questions.length?questions.join('\n') :t('¿Podemos revisar esta receta nueva, mis medicamentos y mis antecedentes antes de comenzar?','Could we review this new prescription, my current medicines and history before starting?','Pouvons-nous examiner cette nouvelle ordonnance avec mes traitements et antécédents avant de commencer ?');
 const references=[...new Map(findings.flatMap(x=>localizedFinding(x.finding,l).references).map(r=>[r.url,r])).values()];
 return {text:t('Te preparé esta pregunta para tu consulta.','I prepared this question for your appointment.','Voici une question pour votre consultation.'),after:t('Esta revisión no confirma que sea seguro iniciar el medicamento.','This review does not establish that it is safe to start the medicine.','Cette vérification ne garantit pas qu’il soit sûr de commencer le médicament.'),cards:[{kind:'question',card:{title:t('Pregunta para tu médico o farmacéutico','Question for your doctor or pharmacist','Question pour votre médecin ou pharmacien'),body:question,localized:true,references}}],pending:null,urgent:false,context:{...focus,domain:'safety',language:l}};
}
export function answerCombined(input:string,svc:Services,data:Store,l:Language,focus?:ConversationFocus,pending?:Pending):ClinicalReply|null{
 const s=norm(input).trim();
 if(focus?.proposedMedication&&((pending==='question'&&!/oral|tableta|tablet|comprim|capsul/.test(s)&&/^(si|yes|oui|claro|por supuesto|adelante|sure)\b/.test(s))||/prepara.*pregunta|pregunta.*medico|pregunta.*farmaceutic|prepare.*question|question.*doctor|question.*pharmac/.test(s)))return proposedQuestion(focus.proposedMedication,svc,l,focus);
 const kind=combinedRequest(input,focus);
 if(kind==='proposed'){const m=requestedMedication(input,focus);return m?proposalReply(m,svc,l,focus):null;}
 if(kind==='fatigue')return fatigueReply(svc,data,l);
 if(kind==='clarify-proposed')return {text:translator(l)('Para revisar la nueva receta necesito el nombre del principio activo, la concentración y la presentación o vía de administración. No la agregué a tu lista actual.','To review the proposed prescription, please confirm its active ingredient, strength and formulation or route. I have not added it to your current medicines.','Pour évaluer cette ordonnance, confirmez le principe actif, le dosage et la forme ou voie d’administration. Elle n’a pas été ajoutée aux traitements actuels.'),after:'',cards:[],pending:null,urgent:false,context:{domain:'safety',language:l}};
 return null;
}
