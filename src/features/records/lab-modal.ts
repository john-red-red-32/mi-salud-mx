import {el,button,modal} from '../../ui.js';
import {currentLocale} from '../../i18n.js';
import type {Category} from '../../design.js';
// Local wrapper preserves the shared modal API and footer close action.
// Do not modify other teams' dialogs; legacy record dialogs receive this header only from labs.
export function labModal(title:string,body:Node,category?:Category){
 modal(title,body,category);
 const d=body.parentElement as HTMLDialogElement|null;
 if(!d||d.tagName!=='DIALOG'||(category!=='labs'&&!document.querySelector('main[data-route="labs"]')))return;
 const h=d.querySelector(':scope > h2');if(!h)return;
 const close=button('×',()=>d.close(),'lab-modal-close');close.dataset.i18nOriginal='true';
 const refresh=()=>{const l=currentLocale(),label=l==='en-GB'?'Close':l==='fr-FR'?'Fermer':'Cerrar';close.setAttribute('aria-label',label);close.title=label;};
 refresh();window.addEventListener('mi-salud-language',refresh);d.addEventListener('close',()=>window.removeEventListener('mi-salud-language',refresh),{once:true});
 const header=el('div','lab-modal-header');h.before(header);header.append(h,close);
 const style=el('style');style.textContent=`
 .dialog>.lab-modal-header{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:start;gap:12px;padding:4px 0 10px;background:var(--mi-surface,#fffefa)}
 .dialog>.lab-modal-header h2{margin:0!important;min-width:0;overflow-wrap:anywhere}
 .lab-modal-close{display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;padding:0;min-width:44px;border:0;border-radius:12px;background:var(--mi-labs,#e3ede5);color:var(--mi-sage,#315b48);font:500 28px/1 Inter,system-ui,sans-serif;cursor:pointer}
 `;d.append(style);
}
