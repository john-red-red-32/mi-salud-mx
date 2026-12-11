// One clinical presentation policy, independent of scanner capture or commercial services.
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,fn,cls='secondary')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b};
export const kind=f=>f.clinicalType||f.type;
export const verified=f=>['interaction','contraindication','precaution','duplicate'].includes(kind(f))&&!!f.reference?.verifiedAt&&!!f.reference?.section&&/^https:\/\//.test(f.reference.url||'');
export const prominent=f=>verified(f)&&(kind(f)==='interaction'||kind(f)==='contraindication'||['high','severe','critical'].includes(f.severity));
export const rose=f=>kind(f)==='contraindication'||['high','severe','critical'].includes(f.severity);
export const label=f=>({interaction:'Interacción documentada',contraindication:'Contraindicación',precaution:'Precaución',duplicate:'Principio activo repetido',insufficient:'Información insuficiente',unsupported:'Información insuficiente'})[kind(f)]||'Información por confirmar';
export const clinical=report=>(report?.status==='findings'?report.findings||[]:[]).filter(verified);
export function medicationText(f){return (f.medications||[]).map(m=>(m.brand||'')+' · '+(m.ingredients||[]).map(i=>i.originalName+' '+i.strength.value+' '+i.strength.unit).join(' + ')).join(' / ');}
export function reference(f){const a=el('a',f.reference.title);a.href=f.reference.url;a.target='_blank';a.rel='noopener noreferrer';return a}
export function openSafetyWarning(root,findings,{onTalk,onClose,medication='',onQuestion}={}){
 const rows=findings.filter(verified);if(!rows.length||root.querySelector('.ms-warning-popup[open]'))return;
 const d=el('dialog',undefined,'ms-warning-popup');
 d.dataset.tone=rows.some(rose)?'danger':'warning';d.setAttribute('role','alertdialog');d.setAttribute('aria-label','Alerta de seguridad');
 const previous=document.activeElement;let overlay=null,closed=false;const dismiss=()=>{if(closed)return;closed=true;try{if(d.open&&typeof d.close==='function')d.close()}catch{}d.removeAttribute('open');d.remove();overlay?.remove();onClose?.();if(previous?.isConnected)previous.focus?.({preventScroll:true})};
 const x=button('×',dismiss,'ms-warning-close');x.setAttribute('aria-label','Cerrar alerta');
 const emblem=el('div','⚠','ms-warning-emblem');emblem.setAttribute('aria-hidden','true');
 const header=el('div',undefined,'mi-popup-header ms-popup-header');header.append(x);d.append(header,emblem,el('h2','Alerta de seguridad','ms-warning-title'),el('p','Encontramos información importante sobre este medicamento.','ms-warning-intro'));
 if(medication)d.append(el('p',medication,'ms-warning-medication'));
 const refs=el('details',undefined,'ms-warning-references');refs.append(el('summary','Consultar referencias clínicas'));
 const questions=el('div',undefined,'ms-warning-questions');questions.hidden=true;questions.append(el('h3','Pregunta para tu médico o farmacéutico'));
 for(const f of rows){const card=el('section',undefined,'ms-warning-content');card.dataset.tone=rose(f)?'danger':'warning';card.dataset.finding=f.id;card.append(el('p',label(f),'ms-kicker'),el('h3',f.combination),el('p',medicationText(f),'ms-warning-medication'),el('p',f.explanation));if(f.reviewScope==='pending')card.append(el('p','Receta pendiente de revisión; no confirma que la estés tomando.','ms-muted'));const ref=el('div',undefined,'ms-warning-ref');ref.append(reference(f),el('p',f.reference.organisation+' · '+f.reference.section+' · '+f.reference.verifiedAt),el('p',f.reference.applicability),el('p',f.limitations));refs.append(ref);questions.append(el('p',f.question));d.append(card)}
 d.append(refs,questions);
 if(onTalk)d.append(button('Hablar con Mi Salud',()=>{dismiss();onTalk(rows)},'ms-warning-explain'));
 d.append(button('Preparar pregunta para mi médico o farmacéutico',()=>{questions.hidden=false;questions.scrollIntoView?.({block:'nearest'});onQuestion?.(rows)},'ms-warning-explain'),button('Cerrar y revisar después',dismiss,'ms-warning-dismiss'),el('p','Cerrar este aviso no elimina la alerta.','ms-warning-footnote'));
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
