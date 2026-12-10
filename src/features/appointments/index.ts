import {preview,type FeatureView} from '../shared.js';
import {el} from '../../ui.js';
import {formatDate} from '../../demo.js';
export const view:FeatureView=({data})=>preview('Próximas citas',...data.appointments.map(a=>el('div','item',el('h3','',a.title),el('p','muted',`${formatDate(a.startsAt)} · ${a.location||''}`))));
