import {preview,type FeatureView} from '../shared.js';
import {el,empty} from '../../ui.js';
export const view:FeatureView=({data})=>preview('Temas que sigues',...data.interests.map(i=>el('div','item',i.topic)),empty('Sin publicaciones conectadas','Las novedades verificadas aparecerán aquí.'));
