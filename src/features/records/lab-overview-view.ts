import type {FeatureContext} from '../shared.js';
import {el,button,modal,trend as chart,categoryChip} from '../../ui.js';
import {currentLocale,translate,formatNumber} from '../../i18n.js';
import {localizedLab} from './lab-names.js';
import {explanation,type LabGroup,type RepeatTest} from './lab-experience.js';
import {buildLabReview,clinician,upcomingCare,local,shortResult} from './lab-review.js';
import {requestLabReview} from './lab-review-handoff.js';
import {openConsultation} from '../consultation/view.js';
import {openPrimaryCareAppointment} from '../appointments/index.js';
import {read as commercialState} from '../referrals/commercial.js';

const css=`
.lab-personal-overview{display:grid;gap:12px;font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:var(--mi-ink,#294c3d);min-width:0}
.lp-surface{border:0;border-radius:18px;padding:16px;display:grid;gap:10px;min-width:0;box-shadow:none}
.lp-sage{background:var(--mi-labs,#e3ede5)}.lp-blue{background:var(--mi-appointments,#e5edf5);color:var(--mi-appointments-ink,#405d79)}.lp-lavender{background:var(--mi-research,#ede6f2);color:var(--mi-research-ink,#635174)}
.lab-personal-overview h2,.lab-personal-overview h3{font-family:inherit;font-weight:650;letter-spacing:-.025em;line-height:1.2;margin:0}
.lab-personal-overview h2{font-size:clamp(20px,3vw,25px)}.lab-personal-overview h3{font-size:15px}
.lp-header{display:flex;gap:11px;align-items:center}.lp-header>div{min-width:0;display:grid;gap:4px}.lp-kicker{font-size:11px;font-weight:600;letter-spacing:.02em}.lp-paragraph{font-size:13px;line-height:1.6;margin:0;max-width:75ch}.lp-note{font-size:11px;line-height:1.4;margin:0;color:var(--mi-muted,#50665b)}
.lp-voice{justify-self:start;display:flex;align-items:center;gap:8px;padding:10px 14px!important;min-height:44px;font-weight:650;background:var(--mi-sage,#315b48)!important;color:white!important;border:0!important;border-radius:12px!important}
.lp-section{display:grid;gap:9px}.lp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.lp-metric{display:grid;gap:6px;min-width:0;width:100%;border:0;border-radius:16px;background:var(--mi-labs,#e3ede5);color:#375b49;text-align:left;padding:13px;align-content:start;cursor:pointer;font:inherit;box-shadow:none}
.lp-metric[data-concern=true]{background:var(--mi-warning-bg,#f7eddb);color:var(--mi-warning-ink,#784813)}
.lp-metric-head{display:flex;justify-content:space-between;align-items:center;gap:6px;min-width:0}.lp-metric-head strong{font-size:13px;line-height:1.3;overflow-wrap:anywhere}.lp-metric-head .mi-icon-chip{width:29px;height:29px}.lp-number{display:flex;gap:5px;align-items:baseline;flex-wrap:wrap;line-height:1.1}.lp-number strong{font-size:clamp(22px,3vw,28px);font-weight:650;letter-spacing:-.035em}.lp-number small{font-size:11px}.lp-arrow{margin-left:auto;font-size:16px;font-weight:650}.lp-graph{height:30px;overflow:hidden}.lp-graph svg{width:100%;height:30px;display:block}.lp-desc{font-size:11px;line-height:1.4;overflow-wrap:anywhere}.lp-read{font-size:11px;font-weight:650;min-height:16px;display:flex;align-items:center;gap:4px;margin-top:auto}.lp-read svg{width:13px;height:13px}
.lp-care-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.lp-care-grid .lp-surface{align-content:start}.lp-person{font-size:15px;font-weight:650;overflow-wrap:anywhere}.lp-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.lp-actions .button{min-height:44px;padding:8px 12px;border-radius:12px;white-space:normal;max-width:100%}
.lp-links{display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-size:12px}.lp-links button{min-height:44px;text-align:left;padding:4px 0}.lp-quiet{font-size:12px}
@media(max-width:600px){.lp-surface{padding:13px;gap:8px}.lp-grid{gap:8px}.lp-metric{padding:10px;gap:5px}.lp-metric-head strong{font-size:12px}.lp-desc{font-size:11px}.lp-care-grid{grid-template-columns:1fr}.lp-paragraph{font-size:13px}.lp-number strong{font-size:22px}}
`;
export function personalOverview(ctx:FeatureContext,openDetail:(g:LabGroup)=>void,openRepeat:(r:RepeatTest)=>void){
 const l=currentLocale(),t=(es:string,en:string,fr:string)=>local(l,es,en,fr),review=buildLabReview(ctx.data,l),root=el('section','lab-personal-overview');root.dataset.i18nOriginal='true';const style=el('style');style.textContent=css;root.append(style);
 const talk=button(t('Hablar con Mi Salud','Talk to Mi Salud','Parler à Mi Salud'),()=>{requestLabReview(ctx.data);ctx.go('voice');},'button lp-voice');talk.prepend(categoryChip('voice','voice'));
 const header=el('div','lp-header',categoryChip('labs','labs'),el('div','',el('span','lp-kicker',t('Un vistazo a tu salud','A glimpse of your health','Un aperçu de votre santé')),el('h2','',t('¿Cómo vas, '+review.name+'?','How are you doing, '+review.name+'?','Comment allez-vous, '+review.name+' ?'))));
 root.append(el('section','lp-surface lp-sage',header,el('p','lp-paragraph',review.paragraph),talk));
 if(review.priorities.length){
 const grid=el('div','lp-grid');for(const item of review.priorities){const g=item.group,b=button('',()=>openDetail(g),'lp-metric');b.dataset.concern=String(g.status==='low'||g.status==='high');const prev=item.history.at(-2),last=g.latest,arrow=!prev?'—':last.value>prev.value?'↑':last.value<prev.value?'↓':'→';const desc=shortResult(item,l);const label=localizedLab(g.name,l);
 b.setAttribute('aria-label',label+' · '+formatNumber(last.value,l)+' '+last.unit+' · '+desc);
 b.append(el('div','lp-metric-head',el('strong','',label),categoryChip('labs','labs')),el('div','lp-number',el('strong','',formatNumber(last.value,l)),el('small','',last.unit),el('span','lp-arrow',arrow)),el('div','lp-graph',item.history.length>1?chart(item.history.map(r=>r.value),last.unit):el('span','lp-note',t('Sin historial comparable','No comparable history','Sans historique comparable'))),el('span','lp-desc',desc),el('span','lp-desc',translate(explanation(g.name),l)),el('span','lp-read',t('Ver detalles','View details','Voir les détails')));grid.append(b);}
 root.append(el('section','lp-section',el('h2','',t('Lo más importante para ti','What matters most to you','L’essentiel pour vous')),grid));}
 const care=clinician(ctx.data),appt=upcomingCare(ctx.data,care),careCard=el('section','lp-surface lp-blue',el('div','lp-header',categoryChip('appointments','appointments'),el('div','',el('h3','',t('Mi médico de cabecera','My primary care clinician','Mon médecin traitant')))));
 if(care){careCard.append(el('div','lp-person',care.name),el('p','lp-note',[t('Atención primaria','Primary care','Soins primaires'),care.clinic].filter(Boolean).join(' · ')));if(appt)careCard.append(el('p','lp-note',t('Cita registrada: ','Recorded appointment: ','Rendez-vous enregistré : ')+new Intl.DateTimeFormat(l,{dateStyle:'medium',timeZone:'America/Mexico_City'}).format(new Date(appt.startsAt))));
 careCard.append(el('div','lp-actions',button(t('Agendar cita','Arrange appointment','Prendre rendez-vous'),()=>openPrimaryCareAppointment(ctx,care),'button secondary'),button(t('Contactar','Contact','Contacter'),()=>{const body=el('div','stack',el('strong','',care.name),el('p','',care.clinic),el('p','',care.phone||t('Sin teléfono registrado','No phone recorded','Aucun téléphone enregistré')),el('p','muted',t('Contacto ficticio. No se realizará ninguna llamada ni se enviarán datos.','Fictional contact. No call will be made or data sent.','Contact fictif. Aucun appel ni envoi de données.')),button(t('Editar en mi perfil','Edit in my profile','Modifier dans mon profil'),()=>{body.closest('dialog')?.close();ctx.go('profile');},'button secondary'));body.dataset.i18nOriginal='true';modal(t('Contactar a mi médico','Contact my clinician','Contacter mon médecin'),body,'appointments');},'button secondary')),el('p','lp-note',t('Agenda personal · no es una reserva confirmada por el médico.','Personal agenda · not a confirmed provider booking.','Agenda personnel · aucune réservation confirmée par le médecin.')));}
 else careCard.append(el('p','lp-note',t('Aún no tienes un médico registrado.','You have not recorded a clinician yet.','Vous n’avez pas encore enregistré de médecin.')),button(t('Añadir mi médico','Add my clinician','Ajouter mon médecin'),()=>ctx.go('profile'),'button secondary'));
 const consultation=el('section','lp-surface lp-lavender',el('div','lp-header',categoryChip('records','research'),el('div','',el('h3','',t('Prepara tu próxima consulta','Prepare for your next consultation','Préparez votre prochaine consultation')))),el('p','lp-paragraph',t('Reúne tus resultados, tus notas y medicamentos para hablar con tu médico.','Bring your results, notes and medicines together for your clinician.','Réunissez vos résultats, vos notes et vos médicaments pour votre médecin.')),el('div','lp-actions',button(t('Preparar mi resumen','Prepare my summary','Préparer mon résumé'),()=>openConsultation(ctx,true),'button secondary')));
 const careGrid=el('div','lp-care-grid',careCard,consultation);root.append(careGrid);
 const links=el('div','lp-links');const repeat=review.priorities.find(i=>i.group.repeat)?.group.repeat;
 if(repeat)links.append(button(t('Consultar opciones de laboratorio','Explore laboratory options','Voir les options de laboratoire'),()=>openRepeat(repeat),'text-button'));
 links.append(button(t('Farmacias y servicios','Pharmacies and services','Pharmacies et services'),()=>ctx.go('commercial'),'text-button'));
 if(commercialState(ctx.data).plus)links.append(button('Mi Salud Plus',()=>ctx.go('commercial'),'text-button'));
 root.append(links);return root;
}
