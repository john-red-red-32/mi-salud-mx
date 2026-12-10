import type {FeatureView} from '../shared.js';
import {el,button,card,alert,trend,categoryChip} from '../../ui.js';
import {initialize,initialized} from '../records/service.js';
import {wearableContext,consultationText} from './service.js';
export const view:FeatureView=ctx=>{
 const root=el('div','stack wearable-screen'),panel=el('div','stack'),detail=el('div','stack');
 const period=el('select');for(const n of [7,3,1]){const o=el('option','',n===1?'Última noche':n+' días');o.value=String(n);period.append(o);}
 const concern={value:'Últimamente me siento muy cansada, aunque duermo bastante.'};
 const format=(n:number|null)=>n===null?'Sin datos':Math.floor(n/60)+' h '+n%60+' min';
 let connected=true;const status=el('p','muted','Samsung Health · datos simulados');
 function draw(){const i=wearableContext(connected?ctx.data:{...ctx.data,wearable:[]},concern.value,Number(period.value)),s=i.wearables;
 panel.replaceChildren(card(el('div','wearable-heading',el('h2','','Tu descanso'),el('label','wearable-period','Periodo',period)),el('div','metrics',card(el('span','eyebrow','SUEÑO PROMEDIO'),el('div','metric',format(s.averageSleepMinutes))),card(el('span','eyebrow','RONQUIDOS'),el('div','metric',s.snoringKnown?s.snoringPositive+' de '+s.snoringKnown:'Sin datos'))),el('div','wearable-graph',trend(s.days.flatMap(n=>n.sleep?[n.sleep.value/60]:[]),'horas')),el('details','mi-filter-panel',el('summary','','Historial por noche'),...s.days.map(n=>el('div','item',n.date+' · '+format(n.sleep?.value??null)+' · '+(n.snoring?n.snoring.value?'Ronquidos registrados':'Sin ronquidos registrados':'Sin información')))),el('p','muted','Etapas, oxígeno y frecuencia en reposo no disponibles.')));
 detail.replaceChildren();}
 function inspect(){const i=wearableContext(connected?ctx.data:{...ctx.data,wearable:[]},concern.value,Number(period.value));detail.replaceChildren(card(el('h2','','Tus datos, en contexto'),...i.observations.map(t=>el('p','',t)),...(i.trend.records.length? [trend(i.trend.records.map(l=>l.value),'g/dL')]:[]),...i.missing.map(t=>alert(t)),...i.limitations.map(t=>el('p','muted',t)),button('Preparar mi consulta',()=>{const text=el('textarea');text.readOnly=true;text.value=consultationText(i);text.rows=12;detail.append(card(el('h3','','Resumen para consulta'),text,button('Copiar resumen',()=>{void navigator.clipboard?.writeText(text.value).catch(()=>text.select());}),button('Ir a mis citas',()=>ctx.go('appointments'),'button secondary')));}),button('Hablar con Mi Salud',()=>ctx.go('voice'),'button secondary')));}
 period.addEventListener('change',draw);
 root.append(el('div','wearable-source',categoryChip('wearable','wearable'),status,el('details','mi-action-menu',el('summary','','Conexión'),button('Desconectar / reconectar simulación',()=>{connected=!connected;status.textContent=connected?'Samsung Health · datos simulados':'Proveedor desconectado';draw();},'button secondary'))),panel,card(el('h2','','¿Cómo te has sentido?'),el('p','wearable-concern',concern.value),...(!initialized(ctx.data)?[button('Activar historial ficticio confirmado',()=>{void ctx.update(d=>initialize(d,true));})]:[]),button('Ver mis observaciones',inspect)),detail);draw();return root;
};
