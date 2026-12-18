import {localizeSafety} from '../features/medication-safety/localization.mjs';
import {messages} from './i18n-catalog.js';
import {clinicalMessages} from './i18n-clinical.js';
import {additionalMessages} from './i18n-content.js';
export type Locale='es-MX'|'en-GB'|'fr-FR';
export const languages:ReadonlyArray<{locale:Locale;label:string}>=[{locale:'es-MX',label:'🇲🇽 Español'},{locale:'en-GB',label:'🇬🇧 English'},{locale:'fr-FR',label:'🇫🇷 Français'}];
const key='mi-salud-locale-v1';
const pairs=new Map<string,[string,string]>();
for(const row of [messages,clinicalMessages,additionalMessages].join('\n').split('\n')){const [es,en,fr]=row.split('|');if(es&&en&&fr)pairs.set(es,[en,fr]);}
const supported=(v:unknown):v is Locale=>languages.some(l=>l.locale===v);
let locale:Locale='es-MX';try{const v=typeof localStorage==='undefined'?null:localStorage.getItem(key);if(supported(v))locale=v;}catch{/* storage unavailable */}
export const currentLocale=()=>locale;
export const translationKeys=()=>[...pairs.keys()];
const idx=(l:Locale)=>l==='fr-FR'?1:0;
const lookup=(s:string,l:Locale)=>pairs.get(s)?.[idx(l)];
const monthNames=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const monthShort=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const number=(v:string,l:Locale)=>Number.isFinite(Number(v))?new Intl.NumberFormat(l,{maximumFractionDigits:10,useGrouping:false}).format(Number(v)):v;
export const formatNumber=(v:number,l:Locale=currentLocale())=>new Intl.NumberFormat(l,{maximumFractionDigits:10,useGrouping:false}).format(v);
export const formatMoney=(v:number,l:Locale=currentLocale())=>new Intl.NumberFormat(l,{style:'currency',currency:'MXN',currencyDisplay:'code'}).format(v);
export const formatDay=(value:string,l:Locale=currentLocale())=>new Intl.DateTimeFormat(l,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value.slice(0,10)+'T12:00:00Z'));
const esc=(v:string)=>v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const compound=Array.from(pairs.keys()).filter(k=>k.length>=25).sort((a,b)=>b.length-a.length);
const longRx=new RegExp(compound.map(esc).join('|'),'g');
const phrases:readonly [string,string,string][]=[
 ['Reposición estimada: ','Estimated refill: ','Renouvellement estimé : '],['Reposición estimada · ','Estimated refill · ','Renouvellement estimé · '],['Recordatorio de agenda: ','Calendar reminder: ','Rappel dans l’agenda : '],['Horario confirmado: ','Confirmed schedule: ','Horaire confirmé : '],['Horario registrado por ti: ','Schedule recorded by you: ','Horaire renseigné par vous : '],[' · concentración confirmada',' · confirmed strength',' · dosage confirmé'],['Último resultado: ','Latest result: ','Dernier résultat : '],['Referencia: ','Reference range: ','Intervalle de référence : '],['Ref. ','Ref. ','Réf. '],['Fuente: ','Source: ','Source : '],['Solicitud registrada de ','Recorded request from ','Demande enregistrée de '],['Fecha de referencia de la demostración: ','Demo reference date: ','Date de référence de la démo : '],['. No es un intervalo recomendado automáticamente.','. This is not an automatically recommended interval.','. Ce n’est pas un intervalle recommandé automatiquement.'],['Servicio ficticio. ','Fictional service. ','Service fictif. '],['Información educativa general.','General educational information.','Informations éducatives générales.'],['Solicitud registrada; no es una recomendación automática.','Recorded request; not an automatic recommendation.','Demande enregistrée ; ce n’est pas une recommandation automatique.'],['Intervalos de los informes · fecha de referencia: ','Report reference ranges · reference date: ','Intervalles des comptes rendus · date de référence : '],['Pregunta para tu farmacéutico: ','Question for your pharmacist: ','Question à votre pharmacien : '],['Confirmado por la paciente · ','Confirmed by the patient · ','Confirmé par la patiente · '],['Guardar archivo original · ','Save original file · ','Enregistrer le fichier original · '],['Existencias estimadas hasta ','Estimated supply until ','Stock estimé jusqu’au '],['Motivo (relato de la paciente): ','Reason (patient account): ','Motif (récit de la patiente) : '],['Periodo de actividad: ','Activity period: ','Période d’activité : '],['Fuente de actividad: ','Activity source: ','Source d’activité : '],['Fuente de laboratorio: ','Laboratory source: ','Source de laboratoire : '],['Medicamento confirmado: ','Confirmed medication: ','Médicament confirmé : '],['Preguntas para consulta:','Questions for consultation:','Questions pour la consultation :'],['Resumen para consulta — Mi Salud','Consultation summary — Mi Salud','Résumé pour la consultation — Mi Salud'],['Existencias totales después de obtener la reposición (','Total supply after obtaining refill (','Stock total après renouvellement ('],['Te mostramos esto porque sigues ','Shown because you follow ','Affiché car vous suivez '],['Ficha en caché · revisión ','Cached summary · reviewed ','Fiche en cache · revue le '],['Frecuencia: ','Frequency: ','Fréquence : '],['Principio activo ','Active ingredient ','Principe actif '],['Próximo análisis · ','Next blood test · ','Prochaine analyse · '],['Proveedor externo: ElevenLabs puede procesar audio y transcripciones. Solo datos ficticios. ','External provider: ElevenLabs may process audio and transcripts. Fictional data only. ','Prestataire externe : ElevenLabs peut traiter l’audio et les transcriptions. Données fictives uniquement. ']
];
const splitPattern=/\s+·\s+|\n/;
export function translate(source:string,l:Locale=locale):string{
 if(l==='es-MX'||!source.trim())return source;
 const raw=source.trim(),pad=source.slice(0,source.indexOf(raw)),tail=source.slice(source.indexOf(raw)+raw.length);
 const direct=lookup(raw,l);if(direct!==undefined)return pad+direct+tail;
 const fr=l==='fr-FR';let m:RegExpMatchArray|null;
 if((m=raw.match(/^(Foto adicional|Quitar foto) (\d+)$/)))return (m[1]==='Foto adicional'?(fr?'Photo supplémentaire ':'Additional photo '):(fr?'Retirer la photo ':'Remove photo '))+m[2];
 if((m=raw.match(/^Hola, (.+)\.$/)))return (fr?'Bonjour ':'Hello, ')+m[1]+'.';
 if((m=raw.match(/^(.*) (baja|bajo|bajos|alta|alto|altos)$/))&&pairs.has(m[1])){const label=lookup(m[1],l);return fr?(m[2].startsWith('b')?'Taux bas : ':'Taux élevé : ')+label:(m[2].startsWith('b')?'Low ':'High ')+label?.toLowerCase();}
 if((m=raw.match(/^¿Qué mide (.+)\?$/)))return fr?'Que mesure '+translate(m[1],l)+' ?':'What does '+translate(m[1],l).toLowerCase()+' measure?';
 if((m=raw.match(/^En (\d+) días$/)))return fr?'Dans '+m[1]+' jours':'In '+m[1]+' days';
 if((m=raw.match(/^Vencido hace (\d+) días$/)))return fr?'En retard de '+m[1]+' jours':'Overdue by '+m[1]+' days';
 if((m=raw.match(/^Reposición estimada en (\d+) días$/)))return fr?'Renouvellement estimé dans '+m[1]+' jours':'Estimated refill in '+m[1]+' days';
 if((m=raw.match(/^(\d+) días(?: estimados)?$/)))return m[1]+(fr?' jours':' days')+(raw.endsWith('estimados')?(fr?' estimés':' estimated'):'');
 if((m=raw.match(/^(\d+) (mediciones|resultados|fuera del intervalo|avisos sin leer)$/)))return m[1]+' '+({mediciones:fr?'mesures':'measurements',resultados:fr?'résultats':'results','fuera del intervalo':fr?'hors intervalle':'outside range','avisos sin leer':fr?'notifications non lues':'unread notifications'}[m[2]]||m[2]);
 if((m=raw.match(/^(\d+) de (\d+)( noches con ronquidos registrados\.)?$/)))return m[1]+(fr?' sur ':' of ')+m[2]+(m[3]?(fr?' nuits avec ronflements enregistrés.':' nights with recorded snoring.'):'');
 if((m=raw.match(/^Tiempo de sueño promedio registrado: (.+) \((\d+) noches\)\.$/)))return fr?'Durée moyenne de sommeil enregistrée : '+m[1]+' ('+m[2]+' nuits).':'Recorded average sleep duration: '+m[1]+' ('+m[2]+' nights).';
 if((m=raw.match(/^(?:Se registraron ronquidos en|Ronquidos registrados en) (\d+) de (\d+) noches con información\.$/)))return fr?'Ronflements enregistrés pendant '+m[1]+' nuits sur '+m[2]+' documentées.':'Snoring recorded on '+m[1]+' of '+m[2]+' nights with data.';
 if((m=raw.match(/^Tu tiempo de sueño promedio registrado fue de (.+) en (\d+) noches\.$/)))return fr?'Votre durée moyenne de sommeil enregistrée était de '+m[1]+' sur '+m[2]+' nuits.':'Your recorded average sleep duration was '+m[1]+' over '+m[2]+' nights.';
 if((m=raw.match(/^Cambio registrado: ([+-]?[\d.]+) (.+)$/)))return (fr?'Variation enregistrée : ':'Recorded change: ')+number(m[1],l)+' '+m[2];
 if((m=raw.match(/^Hemoglobina: (.+)$/)))return (fr?'Hémoglobine : ':'Haemoglobin: ')+m[1];
 if((m=raw.match(/^(\d{4}-\d\d-\d\d): (\d+) citas, (\d+) avisos$/)))return formatDay(m[1],l)+': '+m[2]+(fr?' rendez-vous, ':' appointments, ')+m[3]+(fr?' rappels':' reminders');
 if((m=raw.match(/^(\d+) citas · (\d+) avisos disponibles$/)))return m[1]+(fr?' rendez-vous · ':' appointments · ')+m[2]+(fr?' rappels disponibles':' reminders available');
 if((m=raw.match(/^([\d.]+) (tabletas|cápsulas|ampolletas|mililitros|dosis|inhalaciones|parches) registradas$/)))return number(m[1],l)+' '+translate(m[2],l)+(fr?' enregistrés':' recorded');
 if((m=raw.match(/^([\d.]+) (g\/dL|mg\/dL|ng\/mL|pg\/mL|µg\/dL|mUI\/L|%)$/)))return number(m[1],l)+' '+m[2];
 if((m=raw.match(/^([a-záéíóú]+) de (\d{4})$/i))&&monthNames.includes(m[1].toLowerCase()))return new Intl.DateTimeFormat(l,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(Number(m[2]),monthNames.indexOf(m[1].toLowerCase()),1)));
 if((m=raw.match(/^(\d{1,2}) (ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\.?$/i)))return new Intl.DateTimeFormat(l,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,monthShort.indexOf(m[2].toLowerCase()),Number(m[1]))));
 if(/^\d{4}-\d\d-\d\d$/.test(raw))return formatDay(raw,l);
 if((m=raw.match(/^([↑↓→—]) (.+)$/)))return m[1]+' '+translate(m[2],l);
 if((m=raw.match(/^([✓＋]) (.+)$/)))return m[1]+' '+translate(m[2],l);
 if(raw.includes('\n'))return raw.split('\n').map(v=>translate(v,l)).join('\n');
 if(splitPattern.test(raw)){return raw.split(/(\s+·\s+)/).map(v=>/^\s+·\s+$/.test(v)?v:translate(v,l)).join('');}
 let out=raw.replace(longRx,k=>lookup(k,l)||k);
 for(const [es,en,fx] of phrases)if(out.includes(es))out=out.replaceAll(es,fr?fx:en);
 return pad+out+tail;
}
export function originalPrompt(s:string):string{if(locale==='es-MX')return s;for(const [es,v] of pairs)if(v[idx(locale)].toLowerCase()===s.trim().toLowerCase())return es;return s;}
type Remember={source:string;rendered:string};
const texts=new WeakMap<Text,Remember>();const attributes=new WeakMap<Element,Map<string,Remember>>();
const skip=(e:Element|null)=>!!e?.closest('[data-i18n-original],script,style,svg,textarea,[contenteditable],.mi-language');
const attrs=['aria-label','title','placeholder','alt'] as const;
function translatedValue(value:string,previous:Remember|undefined){const source=previous&&value===previous.rendered?previous.source:value;return {source,rendered:translate(source)};}
function textNode(n:Text){if(skip(n.parentElement)||!n.data.trim())return;const p=translatedValue(n.data,texts.get(n));texts.set(n,p);if(n.data!==p.rendered){if(n.parentElement instanceof HTMLOptionElement&&!n.parentElement.hasAttribute('value'))n.parentElement.value=p.source;n.data=p.rendered;}}
function element(n:Element){if(skip(n))return;let prev=attributes.get(n);if(!prev){prev=new Map();attributes.set(n,prev);}for(const a of attrs){const v=n.getAttribute(a);if(v===null)continue;const p=translatedValue(v,prev.get(a));prev.set(a,p);if(v!==p.rendered)n.setAttribute(a,p.rendered);}}
function walk(n:Node){if(n instanceof Text){textNode(n);return;}if(n instanceof Element){if(skip(n))return;element(n);}for(const child of Array.from(n.childNodes))walk(child);}
let observer:MutationObserver|undefined;
function sync(){document.documentElement.lang=locale;document.title='Mi Salud — '+translate('Mantén el control de tu salud.');walk(document.body);localizeSafety();for(const select of Array.from(document.querySelectorAll<HTMLSelectElement>('.mi-language select')))select.value=locale;for(const label of Array.from(document.querySelectorAll<HTMLElement>('.mi-language label')))label.setAttribute('aria-label',translate('Idioma'));for(const select of Array.from(document.querySelectorAll<HTMLSelectElement>('.mi-language select')))select.setAttribute('aria-label',translate('Idioma'));}
export function setLocale(value:Locale){if(!supported(value))return;locale=value;try{localStorage.setItem(key,value);}catch{/* memory only */}if(typeof document!=='undefined'){observer?.disconnect();sync();observe();window.dispatchEvent(new CustomEvent('mi-salud-language',{detail:locale}));}}
function observe(){if(!observer)observer=new MutationObserver(records=>{observer?.disconnect();for(const record of records){if(record.type==='characterData')walk(record.target);else if(record.type==='attributes'&&record.target instanceof Element)element(record.target);else for(const n of Array.from(record.addedNodes))walk(n);}observe();});observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:[...attrs]});}
export function initI18n(){sync();observe();}
