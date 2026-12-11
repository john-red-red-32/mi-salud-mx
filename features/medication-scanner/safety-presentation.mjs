import {keyed,safetyText,field,localizeSafety} from '../medication-safety/localization.mjs';
// One clinical presentation policy, independent of scanner capture or commercial services.
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='secondary')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
export const kind=f=>f.clinicalType||f.type;
export const verified=f=>['interaction','contraindication','precaution','duplicate','contextual'].includes(kind(f))&&!!f.reference?.verifiedAt&&!!f.reference?.section&&/^https:\/\//.test(f.reference.url||'');
export const prominent=f=>verified(f)&&(kind(f)==='interaction'||kind(f)==='contraindication'||kind(f)==='contextual'||['high','severe','critical'].includes(f.severity));
export const rose=f=>kind(f)==='contraindication'||['high','severe','critical'].includes(f.severity);
export const label=f=>({interaction:'Interacción documentada',contraindication:'Contraindicación',precaution:'Precaución',contextual:'Revisión contextual',duplicate:'Principio activo repetido',insufficient:'Información insuficiente',unsupported:'Información insuficiente'})[kind(f)]||'Información por confirmar';
export const clinical=report=>(report?.status==='findings'?report.findings||[]:[]).filter(verified);
export function medicationText(f){return (f.medications||[]).map(m=>(m.brand||'')+' · '+(m.ingredients||[]).map(i=>i.originalName+' '+i.strength.value+' '+i.strength.unit).join(' + ')).join(' / ');}
export function reference(f){const a=el('a',f.reference.title);a.href=f.reference.url;a.target='_blank';a.rel='noopener noreferrer';return a}
export function openSafetyWarning(root,findings,{onTalk,onClose,medication='',onQuestion,onDoctor}={}){
 const rows=findings.filter(verified);if(!rows.length||root.querySelector('.ms-warning-popup[open]'))return;
 const d=el('dialog',undefined,'ms-warning-popup');
 d.dataset.tone=rows.some(rose)?'danger':'warning';d.setAttribute('role','alertdialog');d.dataset.safetyAria='ui.heading';d.setAttribute('aria-label',safetyText('ui.heading'));
 const previous=document.activeElement;let overlay=null,closed=false;const dismiss=()=>{if(closed)return;closed=true;try{if(d.open&&typeof d.close==='function')d.close()}catch{}d.removeAttribute('open');d.remove();overlay?.remove();onClose?.();if(previous?.isConnected)previous.focus?.({preventScroll:true})};
 const x=button('×',dismiss,'ms-warning-close');x.dataset.safetyAria='ui.close';x.setAttribute('aria-label',safetyText('ui.close'));
 const emblem=el('div','⚠','ms-warning-emblem');emblem.setAttribute('aria-hidden','true');
 d.append(x,emblem,keyed('h2','ui.heading',{},'ms-warning-title'),keyed('p','ui.intro',{},'ms-warning-intro'));
 if(medication)d.append(el('p',medication,'ms-warning-medication'));
 const refs=el('details',undefined,'ms-warning-references');refs.append(keyed('summary','ui.refs'));
 const questions=el('div',undefined,'ms-warning-questions');questions.hidden=true;questions.append(keyed('h3','ui.question'));
 for(const f of rows){const card=el('section',undefined,'ms-warning-content');card.dataset.tone=rose(f)?'danger':'warning';card.dataset.finding=f.id;card.append(keyed('p','ui.'+kind(f),{},'ms-kicker'),keyed('h3',f.id+'.combination'),el('p',medicationText(f),'ms-warning-medication'),keyed('p',f.id+'.explanation'));if(f.reviewScope==='pending'||f.contextEvidence)card.append(keyed('p','ui.pending',{},'ms-muted'));if(f.contextEvidence){const e=f.contextEvidence,cardEvidence=el('div',undefined,'ms-context-evidence');const recordLink=(key,href)=>{const a=keyed('a',key);a.href=href;a.addEventListener('click',dismiss);return a};const oxygen=el('section',undefined,'ms-context-metric');oxygen.append(keyed('h4','ui.oxygen'),keyed('p','evidence.oxygen',{percent:e.percentBelow,below:e.belowMinutes,recorded:e.recordedMinutes,valid:e.validNights}),keyed('p','ui.mock'),el('p',e.dates.join(' · ')),recordLink('ui.sleepLink','#/wearables'));const snore=el('section',undefined,'ms-context-metric');snore.append(keyed('h4','ui.snoring'),keyed('p','evidence.snore',{snore:e.snoringNights,known:e.snoringObservedNights,missing:7-e.snoringObservedNights}),keyed('p','ui.mock'));const lab=el('section',undefined,'ms-context-metric');lab.append(keyed('h4','ui.hct'));if(e.hematocrit){lab.append(keyed('p','evidence.range',{value:e.hematocrit.value,low:e.hematocrit.referenceRange.low,high:e.hematocrit.referenceRange.high}),el('p',e.hematocrit.measuredAt+' · '+e.hematocrit.documentId),keyed('p','ui.lab'),recordLink('ui.labLink','#/labs'));if(e.hematocritHigh)lab.append(keyed('p','ui.high'));}else lab.append(keyed('p','ui.none'));cardEvidence.append(oxygen,snore,lab,keyed('p','ui.noDiagnosis'),keyed('p',f.id+'.rationale'));card.append(cardEvidence);}const ref=el('div',undefined,'ms-warning-ref');const originalTitle=reference(f);originalTitle.dataset.i18nOriginal='';ref.append(keyed('p','ui.original'),originalTitle,keyed('p',f.id+'.reference.organisation'),keyed('p',f.id+'.reference.jurisdiction'),keyed('p',f.id+'.reference.section'),keyed('p','ui.verified'),el('p',f.reference.verifiedAt),keyed('p',f.id+'.reference.applicability'),keyed('p',f.id+'.limitations'));for(const source of f.additionalReferences||[]){const link=el('a',source.title);link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.dataset.i18nOriginal='';ref.append(keyed('p','ui.original'),link,el('p',source.organisation+' · '+source.verifiedAt),el('p',source.applicability));}refs.append(ref);questions.append(keyed('p',f.id+'.question'));d.append(card)}
 d.append(refs,questions);
 const keyedButton=(key,fn,cls)=>{const b=keyed('button',key,{},cls);b.type='button';b.addEventListener('click',fn);return b};if(onTalk)d.append(keyedButton('ui.talk',()=>{dismiss();onTalk(rows)},'ms-warning-explain'));if(onDoctor&&rows.some(f=>f.contextEvidence))d.append(keyedButton('ui.appointment',()=>{dismiss();onDoctor()},'ms-warning-explain'));
 d.append(keyedButton('ui.prepare',()=>{questions.hidden=false;questions.scrollIntoView?.({block:'nearest'});onQuestion?.(rows)},'ms-warning-explain'),keyedButton('ui.dismiss',dismiss,'ms-warning-dismiss'),keyed('p','ui.foot',{},'ms-warning-footnote'));
 d.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
 root.append(d);
 try{if(typeof d.showModal==='function')d.showModal();}catch{/* fallback below */}
 if(!d.open){
  overlay=el('div',undefined,'ms-warning-fallback');
  const parent=root.querySelector('dialog.ms-sheet[open]')||root;
  parent.append(overlay);overlay.append(d);d.setAttribute('open','');d.setAttribute('aria-modal','true');d.dataset.presentation='fallback';
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();return;}if(e.key!=='Tab')return;const items=[...d.querySelectorAll('button:not([disabled]),a[href],summary')].filter(n=>n.getClientRects().length);if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
 }else d.dataset.presentation='native';
 x.focus?.({preventScroll:true});return d;
}
