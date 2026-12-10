import {preview,type FeatureView} from '../shared.js';
import {el,button} from '../../ui.js';
export const view:FeatureView=()=>{const status=el('p','muted','Sin conexión de voz');status.setAttribute('role','status');let active=false;const toggle=button('Iniciar llamada simulada',()=>{active=!active;status.textContent=active?'Llamada simulada activa · no se usa el micrófono':'Llamada finalizada';toggle.textContent=active?'Terminar llamada':'Iniciar llamada simulada';});return preview('Habla con Mi Salud',el('div','call-orb','◉'),status,toggle);};
