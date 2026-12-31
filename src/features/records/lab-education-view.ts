import {el,button,categoryChip} from '../../ui.js';
import {currentLocale,formatDay} from '../../i18n.js';
import {educationContent,pick,generalReference} from './lab-education.js';
import type {LabGroup} from './lab-experience.js';
import {requestLabMeasurement} from './lab-review-handoff.js';
import type {FeatureContext} from '../shared.js';
export function educationElements(ctx:FeatureContext,g:LabGroup){
 const introduction=el('div','lab-edu-intro'),interpretation=el('section','lab-edu-card');const source=el('details','lab-edu-source');const summary=el('summary');const body=el('div','lab-edu-source-body');source.append(summary,body);
 const talk=button('',()=>{requestLabMeasurement(ctx.data,g.key);for(const d of Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).reverse())d.close();ctx.go('voice');},'button lab-edu-talk');
 for(const e of [introduction,interpretation,source,talk])e.dataset.i18nOriginal='true';
 const style=el('style');style.textContent=`
 .lab-edu-intro,.lab-edu-card,.lab-edu-source,.lab-edu-talk{font-family:Inter,ui-sans-serif,system-ui,sans-serif;min-width:0;overflow-wrap:anywhere}
 .lab-edu-intro{display:grid;gap:4px;font-size:13px;line-height:1.55;color:#375b49;margin:0 0 3px}
 .lab-edu-intro p,.lab-edu-card p{margin:0;line-height:1.55}
 .lab-edu-card{border:0;border-radius:15px;padding:12px 14px;display:grid;gap:6px;background:#e5edf5;color:#405d79}
 .lab-edu-card[data-status=low],.lab-edu-card[data-status=high]{background:var(--mi-warning-bg,#f2e9d7);color:var(--mi-warning-ink,#795a2b)}
 .lab-edu-card[data-status=within]{background:var(--mi-labs,#e3ede5);color:#375b49}
 .lab-edu-card h3{font:650 14px/1.35 Inter,ui-sans-serif,system-ui,sans-serif!important;margin:0!important;color:inherit}
 .lab-edu-card p{font-size:13px;color:inherit}.lab-edu-source{font-size:12px;color:#405d79}.lab-edu-source summary{cursor:pointer;min-height:36px;display:list-item;align-content:center}.lab-edu-source-body{display:grid;gap:5px;padding:4px 0 8px}.lab-edu-source-body a{font-weight:600;text-decoration:underline;color:inherit}.lab-edu-talk{display:flex;gap:8px;align-items:center;justify-content:center;min-height:44px;border-radius:12px;background:#32634f!important;color:white!important;border:0!important}.lab-edu-talk .mi-icon-chip{width:28px;height:28px}
 `;
 const render=()=>{const l=currentLocale(),t=(es:string,en:string,fr:string)=>pick(l,es,en,fr),c=educationContent(g.latest,l);
 introduction.replaceChildren(style,el('p','',c.definition));interpretation.dataset.status=c.status;
 interpretation.replaceChildren(el('h3','',c.heading),el('p','',c.meaning));
 summary.textContent=t('Fuente educativa','Educational source','Source éducative');body.replaceChildren();
 const link=el('a','',c.source?'MedlinePlus · '+t('Consultar referencia original','Read original reference','Lire la référence originale'):t('Cómo entender tus análisis · MedlinePlus','Understanding your lab results · MedlinePlus','Comprendre vos analyses · MedlinePlus'));
 link.href=c.source||generalReference;link.target='_blank';link.rel='noopener noreferrer';
 body.append(link,el('small','',t('Fuente en inglés · consultada el ','English source · checked on ','Source en anglais · consultée le ')+formatDay(c.checkedAt||'2026-12-11',l)),el('small','',t('Información general; no determina la causa de tu resultado.','General information; it does not establish the cause of your result.','Information générale ; elle ne détermine pas la cause de votre résultat.')));
 talk.replaceChildren(categoryChip('voice','voice'),t('Hablar con Mi Salud','Talk to Mi Salud','Parler à Mi Salud'));
 };
 render();const changed=()=>render();window.addEventListener('mi-salud-language',changed);const dispose=()=>window.removeEventListener('mi-salud-language',changed);
 return {introduction,interpretation,source,talk,dispose};
}
