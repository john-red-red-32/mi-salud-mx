import {preview,type FeatureView} from '../shared.js';
import {el,trend} from '../../ui.js';
import {formatDate} from '../../demo.js';
export const view:FeatureView=({data})=>preview('Historial de hemoglobina',trend(data.labs.map(l=>l.value),'g/dL'),...data.labs.map(l=>el('div','item',`${formatDate(l.measuredAt)} · ${l.value} ${l.unit}`)));
export const records:FeatureView=({data})=>preview('Documentos por especialidad',...data.documents.map(d=>el('div','item',el('h3','',d.title),el('p','muted',`${d.specialty} · clasificación sugerida`))));
