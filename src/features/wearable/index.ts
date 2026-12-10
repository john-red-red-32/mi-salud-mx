import {preview,type FeatureView} from '../shared.js';
import {el} from '../../ui.js';
import {sleepSummary,formatDate} from '../../demo.js';
export const view:FeatureView=({data})=>{const s=sleepSummary(data.wearable);return preview('Sueño · Samsung Health simulado',el('h3','',`${Math.floor(s.average/60)} h ${s.average%60} min en promedio`),el('p','muted',`Ronquidos observados en ${s.snoring} de ${s.observed} noches. No es un diagnóstico.`),...data.wearable.map(n=>el('div','item',`${formatDate(n.date)} · ${n.sleepMinutes} min · ${n.snoringObserved===null?'Sin registro':n.snoringObserved?'Con ronquidos':'Sin ronquidos observados'}`)));};
