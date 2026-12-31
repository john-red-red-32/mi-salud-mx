import {photoFor,displayName,profile} from './features/profile/model.js';
import {openConsultation} from './features/consultation/view.js';
import {lineIcon,type IconName} from './design.js';
import type {FeatureContext} from './features/shared.js';
import {el,button} from './ui.js';
import {currentLocale,formatDay,formatMoney,translate} from './i18n.js';
import {priorityLabs,repeats,repeatLabel,daysUntil} from './features/records/lab-experience.js';
import {repeatDetails} from './features/records/lab-view.js';
import {confirmed,refill,state,medicationSchedule,DEMO_NOW} from './features/appointments/service.js';
import {requestSafetyReview} from './features/medications/index.js';
import {patientSafety} from './features/voice/patient-tools.js';
import {refillGate} from './features/referrals/refill-policy.js';
import {read as pharmacyState} from './features/referrals/commercial.js';
import {repeatPurchaseProducts,productPresentation,type CatalogueProduct} from './features/referrals/catalogue.js';
import {metricSummary} from './features/wearable/metrics.js';
import {measurementSummary} from './features/wearable/daily-health.js';

const t=(es:string,en:string,fr:string)=>currentLocale()==='fr-FR'?fr:currentLocale()==='en-GB'?en:es;
const num=(n:number,dec=0)=>new Intl.NumberFormat(currentLocale(),{maximumFractionDigits:dec}).format(n);
const day=(s:string)=>formatDay(s,currentLocale());
const icon=(glyph:IconName)=>el('span','home-icon',lineIcon(glyph));
const heading=(title:string,glyph:IconName)=>el('div','home-card-heading',icon(glyph),el('h2','',title));
const card=(tone:string,...children:(Node|null)[])=>el('section','home-card home-'+tone,...children);
const link=(label:string,fn:()=>void)=>{const b=button(label,fn,'home-link');b.append(lineIcon('arrow'));return b;};
const medList=(ctx:FeatureContext)=>ctx.data.medications.filter(m=>m.patientId===ctx.data.patient.id&&confirmed(m));

function attention(ctx:FeatureContext){
 const d=ctx.data,alerts=patientSafety(d).findings.filter(x=>x.finding.reference?.verifiedAt&&['interaction','contraindication','precaution','duplicate','contextual'].includes(x.finding.type));
 const groups=priorityLabs(d).filter(g=>g.status==='low'||g.status==='high');
 const repeat=profile(d.patient).repeatReminders?repeats(d).find(r=>daysUntil(r.due)<=30):undefined;
 const rows=el('div','home-notice-list'),safetyRows=el('div','home-notice-list');
 if(alerts.length){const b=button('',()=>{requestSafetyReview();ctx.go('medications');},'home-notice home-safety');b.append(icon('warning'),el('div','home-notice-copy',el('strong','',t('Revisa tus alertas de medicamentos','Review your medication alerts','Vérifiez vos alertes de médicaments')),el('span','',t('Hay información de seguridad por revisar.','There is safety information to review.','Des informations de sécurité sont à vérifier.'))),lineIcon('arrow'));safetyRows.append(b);}
 if(groups.length){const b=button('',()=>ctx.go('labs'),'home-notice home-lab-notice');const count=groups.length;b.append(icon('labs'),el('div','home-notice-copy',el('strong','',t('Resultados fuera del intervalo de referencia','Results outside the reference range','Résultats hors de l’intervalle de référence')),el('span','',num(count)+' '+t(count===1?'resultado para revisar':'resultados para revisar',count===1?'result to review':'results to review',count===1?'résultat à vérifier':'résultats à vérifier'))),lineIcon('arrow'));rows.append(b);}
 if(repeat){const b=button('',()=>repeatDetails(ctx,repeat),'home-notice home-lab-notice');b.append(icon('appointments'),el('div','home-notice-copy',el('strong','',t('Seguimiento de análisis','Test follow-up','Suivi des analyses')),el('span','',translate(repeat.analyte)+' · '+translate(repeatLabel(repeat)))),lineIcon('arrow'));rows.append(b);}
 const title=t('Por revisar','Needs attention','À vérifier');
 return {safety:alerts.length?el('section','home-attention home-safety-attention',el('h2','home-section-title',title),safetyRows):null,labs:groups.length||repeat?el('section','home-attention home-lab-attention',el('h2','home-section-title',alerts.length?t('Mis análisis','My blood tests','Mes analyses'):title),rows):null};
}
function refillCard(ctx:FeatureContext){
 const d=ctx.data,ph=pharmacyState(d),upcoming=medList(ctx).map(m=>({m,f:refill(d,m.id,DEMO_NOW)})).filter(x=>x.f.status==='estimated'&&x.f.days!==undefined&&x.f.days<=7).sort((a,b)=>(a.f.days??0)-(b.f.days??0));
 if(!upcoming.length)return card('amber',heading(t('Próximas reposiciones','Upcoming refills','Prochains renouvellements'),'medications'),el('p','home-muted',t('No hay reposiciones próximas estimadas.','No upcoming refills estimated.','Aucun renouvellement proche estimé.')),link(t('Ver mis medicamentos','View my medications','Voir mes médicaments'),()=>ctx.go('medications','current-medications')));
 const inventory=state(d).inventory;
 const rows=upcoming.slice(0,2).map(({m,f})=>{
  const days=f.days??0,sc=medicationSchedule(d,m.id),inv=inventory.find(i=>i.medicationId===m.id&&i.enabled);
  const strength=m.ingredients.map(i=>(m.ingredients.length>1?i.name+' ':'')+num(i.strength,3)+' '+i.unit).join(' / ');
  const schedule=sc&&!sc.synthetic&&sc.mode==='fixed'&&sc.times.length?[sc.quantity&&sc.unit?num(sc.quantity,3)+' '+translate(sc.unit)+' '+t('por toma','per dose','par prise'):'',sc.times.join(', ')].filter(Boolean).join(' · '):'';
  const stock=inv?.packageQuantity&&inv.packageQuantity>0?t('Envase: ','Pack: ','Boîte : ')+num(inv.packageQuantity,3)+' '+translate(inv.unit):inv?.quantity!=null?num(inv.quantity,3)+' '+translate(inv.unit)+' '+t('registradas','recorded','enregistrées'):'';
  return el('div','home-refill-row',el('div','',el('strong','',m.name),el('p','home-muted home-refill-strength',strength),schedule||stock?el('p','home-muted home-refill-detail',schedule||stock):null),el('div','home-refill-value',el('strong','',num(days)),el('span','',t(days===1?'día estimado':'días estimados',days===1?'day estimated':'days estimated',days===1?'jour estimé':'jours estimés'))));
 });
 const blocked=upcoming.some(({m})=>refillGate(d,m.id)!=='allowed');
 return card('amber',heading(t('Próximas reposiciones','Upcoming refills','Prochains renouvellements'),'medications'),...rows,upcoming.length>2?el('p','home-muted',t('Hay más medicamentos en tu lista.','More medications are in your list.','D’autres médicaments figurent dans votre liste.')):null,blocked?el('p','home-muted',t('Revisa tu tratamiento antes de solicitar una reposición.','Review your treatment before requesting a refill.','Vérifiez votre traitement avant de demander un renouvellement.')):null,button(ph.enabled?t('Consultar reposiciones','Check refills','Consulter les renouvellements'):t('Ver mis medicamentos','View my medications','Voir mes médicaments'),()=>ph.enabled?ctx.go('commercial','pharmacy-refills'):ctx.go('medications','current-medications'),'button home-primary'));
}
function dailyCard(ctx:FeatureContext){
 const m=metricSummary(ctx.data,7),steps=m.steps.points.filter(p=>p.value!==null).at(-1),sleep=m.sleep.points.filter(p=>p.value!==null).at(-1),weight=measurementSummary(ctx.data).weight;
 const noDate=t('Sin registro','Not recorded','Non renseigné'),duration=(n:number)=>Math.floor(Math.round(n)/60)+' h '+String(Math.round(n)%60).padStart(2,'0')+' m';
 const tile=(tone:string,label:string,value:string,subtitle:string)=>{const b=button('',()=>ctx.go('wearable'),'home-metric home-metric-'+tone);b.append(el('span','home-metric-label',label),el('strong','home-metric-value',value),el('span','home-metric-date',subtitle));return b;};
 return card('daily',heading(t('Mi salud diaria','My daily health','Ma santé au quotidien'),'wearable'),el('div','home-metrics',
 tile('green',t('Pasos','Steps','Pas'),steps?.value==null?'—':num(steps.value),steps?day(steps.date):noDate),
 tile('purple',t('Sueño','Sleep','Sommeil'),sleep?.value==null?'—':duration(sleep.value),sleep?day(sleep.date):noDate),
 tile('blue',t('Peso','Weight','Poids'),weight?.weightKg==null?'—':num(weight.weightKg,1)+' kg',weight?day(weight.date):noDate)),el('p','home-muted',t('Últimos registros · actividad y sueño simulados','Latest records · simulated activity and sleep','Derniers relevés · activité et sommeil simulés')),link(t('Ver mi salud diaria','View my daily health','Voir ma santé au quotidien'),()=>ctx.go('wearable')));
}
function appointmentCard(ctx:FeatureContext){
 const d=ctx.data,agenda=state(d),a=d.appointments.filter(a=>a.patientId===d.patient.id&&Date.parse(a.startsAt)>=Date.parse(DEMO_NOW)&&(!agenda.details[a.id]||agenda.details[a.id].status==='scheduled')).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))[0];
 return card('blue',heading(t('Tu próxima cita','Your next appointment','Votre prochain rendez-vous'),'appointments'),a?el('div','home-appointment-copy',el('strong','',translate(a.title)),el('p','home-muted',new Intl.DateTimeFormat(currentLocale(),{dateStyle:'medium',timeStyle:'short',timeZone:'America/Mexico_City'}).format(new Date(a.startsAt)))):el('p','home-muted',t('No tienes citas próximas registradas.','No upcoming appointments recorded.','Aucun rendez-vous à venir enregistré.')),a?button(t('Preparar mi consulta','Prepare my consultation','Préparer ma consultation'),()=>openConsultation(ctx,true),'button home-primary'):null,link(t('Mis citas','My appointments','Mes rendez-vous'),()=>ctx.go('appointments')));
}
function productTile(ctx:FeatureContext,p:CatalogueProduct){
 const presentation=productPresentation(p.name),art=el('div','home-product-art',lineIcon('commercial'));
 if(p.photo){const image=el('img');image.src=p.photo;image.alt=p.name;image.width=160;image.height=160;image.loading='lazy';image.decoding='async';image.addEventListener('error',()=>art.replaceChildren(lineIcon('commercial')),{once:true});art.replaceChildren(image);}
 const b=button('',()=>ctx.go('commercial','repeat-'+p.id),'home-product');
 b.append(art,el('span','home-product-title',presentation.title),...(presentation.size?[el('small','home-product-size',presentation.size)]:[]),el('strong','home-product-price',formatMoney(p.price)),el('span','home-product-stock',p.local?t('En tu sucursal','At your branch','Dans votre agence'):t('En sucursal cercana','At a nearby branch','Dans une agence proche')));
 b.dataset.nearby=String(!p.local);return b;
}
function pharmacyCard(ctx:FeatureContext){
 const ph=pharmacyState(ctx.data),examples=ph.enabled&&ph.preference?repeatPurchaseProducts().filter(p=>['skin','sun'].includes(p.category)).slice(0,2):[];
 return card('pharmacy',heading(t('Mi farmacia','My pharmacy','Ma pharmacie'),'commercial'),examples.length?el('div','home-repeat-heading',el('h3','',t('¿Volver a comprar?','Buy again?','Racheter ?')),el('p','home-muted',t('Compras anteriores de ejemplo','Example previous purchases','Exemples d’achats précédents'))):null,examples.length?el('div','home-products',...examples.map(p=>productTile(ctx,p))):null,examples.length?el('p','home-muted',t('Precios de referencia · existencias de demostración','Reference prices · demo stock','Prix indicatifs · stocks fictifs')):el('p','home-muted',t('Consulta productos y organiza tus reposiciones.','Browse products and organise your refills.','Consultez les produits et organisez vos renouvellements.')),button(t('Ir a mi farmacia','Go to my pharmacy','Aller à ma pharmacie'),()=>ctx.go('commercial'),'button home-primary'));
}
function assistantCard(ctx:FeatureContext){
 return card('green',heading(t('Habla con Mimo','Talk to Mimo','Parler à Mimo'),'voice'),el('p','home-muted',t('¿Tienes dudas sobre tus medicamentos o registros de salud?','Questions about your medications or health records?','Des questions sur vos médicaments ou données de santé ?')),button(t('Hablar con Mimo','Talk to Mimo','Parler à Mimo'),()=>ctx.go('voice'),'button home-primary'));
}
function shortcuts(ctx:FeatureContext){
 return card('neutral',heading(t('Mis registros','My records','Mes dossiers'),'records'),el('div','home-shortcuts',link(t('Mis medicamentos','My medications','Mes médicaments'),()=>ctx.go('medications','current-medications')),link(t('Mis análisis','My blood tests','Mes analyses'),()=>ctx.go('labs')),link(t('Mi expediente','My medical file','Mon dossier médical'),()=>ctx.go('records'))));
}
export function dashboard(ctx:FeatureContext){
 const d=ctx.data,root=el('div','dash-root home-dashboard');root.dataset.i18nOriginal='true';
 const portrait=el('img','home-portrait');portrait.width=60;portrait.height=60;portrait.src=photoFor(d.patient);portrait.alt='';
 const intro=el('section','home-intro',el('div','home-greeting',portrait,el('div','',el('h1','',t('Hola, ','Hello, ','Bonjour, ')+displayName(d.patient)+'.'),el('p','home-muted',t('Lo más importante de tu salud, en un solo lugar.','What matters most about your health, in one place.','L’essentiel de votre santé, au même endroit.')))),button(t('Escanear medicamento','Scan medication','Scanner un médicament'),ctx.scan,'button home-scan'));
 const notices=attention(ctx);
 root.append(intro);if(notices.safety)root.append(notices.safety);
 root.append(el('div','home-columns',el('div','home-column',refillCard(ctx),dailyCard(ctx),appointmentCard(ctx)),el('div','home-column',pharmacyCard(ctx),assistantCard(ctx),shortcuts(ctx))));
 if(notices.labs)root.append(el('div','home-attention-footer',notices.labs));return root;
}
