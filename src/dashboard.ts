import {openConsultation} from './features/consultation/view.js';
import {lineIcon,type IconName,type Category} from './design.js';
import type {FeatureContext} from './features/shared.js';
import type {Store} from './contracts.js';
import {el,button,trend} from './ui.js';
import {formatDate,sleepSummary} from './demo.js';
import {priorityLabs,repeats,repeatLabel,daysUntil} from './features/records/lab-experience.js';
import {labDetail,repeatDetails,directionSymbol,statusHeadline} from './features/records/lab-view.js';
import {confirmed,refill,state,DEMO_NOW} from './features/appointments/service.js';
import {feed,usable} from './features/research/service.js';
import {publications} from './features/research/fixtures.js';
import {showMedicationSummary,summaryMedicationRows} from './features/medications/summary.js';
import {medicationSafety,clinicalFindings,alertCount} from './features/safety/persistent.js';
const section=(heading:string,...children:Node[])=>el('section','dash-section',el('h2','dash-heading',heading),...children);
const icon=(glyph:IconName,cls='')=>{const n=el('span','dash-icon '+cls,lineIcon(glyph));n.setAttribute('aria-hidden','true');return n;};
const medList=(d:Store)=>d.medications.filter(m=>m.patientId===d.patient.id&&confirmed(m));
function medicationRows(data:Store){return summaryMedicationRows(data,'taking');}
function showMeds(ctx:FeatureContext){showMedicationSummary(ctx);}
type Notice={id:string;icon:IconName;category:Category;title:string;detail:string;tone:string;open:()=>void};
function notices(ctx:FeatureContext):Notice[]{const d=ctx.data;const list:Notice[]=[];
 const active=medList(d),findings=clinicalFindings(medicationSafety(d));if(findings.length)list.push({id:'safety:review',icon:'warning',category:'medications',title:alertCount(findings.length),detail:findings.map(f=>f.combination).join(' · '),tone:findings.some(f=>f.type==='contraindication')?'danger':'attention',open:()=>ctx.go('medications')});
 for(const m of active){const f=refill(d,m.id,DEMO_NOW);if(f.status==='estimated'&&f.days!==undefined&&f.days<=7)list.push({id:'refill:'+m.id,icon:'refresh',category:'medications',title:'Próxima reposición',detail:m.name+' · '+f.days+' días estimados'+(f.synthetic?' (demo)':''),tone:'sage',open:()=>ctx.go('appointments')});}
 const r=repeats(d).find(r=>daysUntil(r.due)<=30);if(r)list.push({id:r.id,icon:'labs',category:'labs',title:daysUntil(r.due)<0?'Análisis pendiente':'Próximo análisis',detail:r.analyte+' · '+repeatLabel(r),tone:'sage',open:()=>repeatDetails(ctx,r)});
 const agenda=state(d);const a=d.appointments.filter(a=>a.patientId===d.patient.id&&Date.parse(a.startsAt)>=Date.parse(DEMO_NOW)&&(!agenda.details[a.id]||agenda.details[a.id].status==='scheduled')).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))[0];if(a)list.push({id:a.id,icon:'appointments',category:'appointments',title:'Tu próxima cita',detail:formatDate(a.startsAt)+' · '+a.title,tone:'sage',open:()=>ctx.go('appointments')});
 const p=feed(publications,d,{unread:true}).filter(usable)[0];if(p)list.push({id:p.id,icon:'research',category:'research',title:'Investigación por leer',detail:p.titleEs,tone:'sage',open:()=>ctx.go('research')});
 return list.slice(0,5);}
export function dashboard(ctx:FeatureContext){const d=ctx.data;const root=el('div','dash-root');const portrait=el('img','dash-portrait');portrait.src='./mariana.svg';portrait.alt='Retrato ilustrado ficticio de Mariana';const welcome=el('section','dash-welcome',portrait,el('h1','', 'Hola, '+d.patient.name+'.'),el('p','dash-tagline','Mantén el control de tu salud.'),el('div','dash-actions',button('＋ Escanear medicamento',ctx.scan),button('◉ Hablar con Mi Salud',()=>ctx.go('voice'),'button secondary')));
 root.append(welcome,el('section','consult-launch',el('div','consult-launch-icon',lineIcon('appointments')),el('div','consult-launch-copy',el('h2','','Tu próxima consulta, preparada'),el('p','muted','Reúne tus análisis, medicamentos y sueño en un solo resumen.')),button('Preparar mi consulta',()=>openConsultation(ctx,true))));
 const priority=notices(ctx);if(priority.length){const panel=el('div','dash-notices');for(const n of priority){const b=button('',n.open,'dash-notice');b.dataset.category=n.category;b.dataset.tone=n.tone;b.append(icon(n.icon,n.tone),el('div','dash-notice-copy',el('strong','',n.title),el('small','',n.detail)),el('span','dash-chevron','›'));panel.append(b);}root.append(section('Lo que sigue',panel));}
 const highlights=el('div','dash-grid');for(const g of priorityLabs(d).slice(0,3)){const b=button('',()=>labDetail(ctx,g),'dash-tile '+g.status);b.dataset.category='labs';b.append(el('div','dash-tile-heading',icon('labs',g.status),el('span','lab-status '+g.status,g.status==='low'?'Bajo':g.status==='high'?'Alto':g.status==='within'?'En intervalo':'Sin intervalo')),el('h3','',statusHeadline(g)),el('div','dash-value',directionSymbol(g)+' '+g.latest.value,el('small','',g.latest.unit)),el('p','',g.status==='low'?'Por debajo de la referencia del informe.':g.status==='high'?'Por encima de la referencia del informe.':g.repeat?'En seguimiento registrado.':'Consulta el intervalo registrado.'),el('div','dash-spark',trend(g.rows.map(r=>r.value),g.latest.unit)));highlights.append(b);}
 const n=sleepSummary(d.wearable.filter(w=>w.patientId===d.patient.id));if(n.observed){const b=button('',()=>ctx.go('wearable'),'dash-tile sleep');b.dataset.category='wearable';b.append(el('div','dash-tile-heading',icon('wearable'),el('span','lab-status within','Simulado')),el('h3','','Tu descanso'),el('div','dash-value',Math.floor(n.average/60)+' h '+n.average%60+' min'),el('p','',n.snoring+' de '+n.observed+' noches con ronquidos registrados.'),el('div','dash-spark',trend(d.wearable.filter(w=>w.patientId===d.patient.id).map(w=>w.sleepMinutes/60),'h')));highlights.append(b);}
 if(highlights.children.length){const head=el('div','dash-section-title',el('h2','dash-heading','Tu salud en contexto'),button('Ver análisis',()=>ctx.go('labs'),'text-button'));root.append(el('section','dash-section',head,highlights));}
 const meds=medicationRows(d),pending=summaryMedicationRows(d,'pending');root.append(section('Mis medicamentos',el('div','dash-med-card',...(meds.length?meds.slice(0,4):[el('p','muted','Aún no hay medicamentos confirmados.')]),...(pending.length?[el('h3','','Pendiente de revisión'),...pending]:[]),button('Mostrar mis medicamentos',()=>showMeds(ctx),'button secondary'))));
 return root;}
