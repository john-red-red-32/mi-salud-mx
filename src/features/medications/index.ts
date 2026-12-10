import {preview,type FeatureView} from '../shared.js';
import {el,button,empty} from '../../ui.js';
export const view:FeatureView=({data,scan})=>preview('Tu lista de medicamentos',...data.medications.map(m=>el('div','item',el('h3','',m.name),el('p','muted',m.ingredients.map(i=>`${i.strength} ${i.unit} · principio activo confirmado (ficticio)`).join(', ')))),button('Escanear medicamento',scan),empty('Revisión de seguridad pendiente','No se han evaluado interacciones ni contraindicaciones.'));
