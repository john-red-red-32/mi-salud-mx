import type {Fields,Original,Reading} from './service.js';
// Explicitly fictional source reports, not population or clinical reference ranges.
type Row=[string,string,number,number,number,number];
const rows:Row[]=[
 ['Hematocrito','%',37,34.8,36,46],['Leucocitos','10^3/µL',6.1,5.9,4,10],['Neutrófilos absolutos','10^3/µL',3.4,3.2,1.5,7.5],
 ['Ferritina','ng/mL',19,13,15,150],['Hierro sérico','µg/dL',58,45,50,170],['25-OH vitamina D','ng/mL',26,23,30,100],['Vitamina B12','pg/mL',420,438,200,900],
 ['Glucosa','mg/dL',91,94,70,99],['Hemoglobina glucosilada','%',5.2,5.3,4,5.6],['TSH','mUI/L',2.1,2.3,0.4,4],['Colesterol total','mg/dL',178,182,100,199],['Creatinina','mg/dL',0.79,0.81,0.5,1.1]
];
export const panelIds=['records-panel-nov','records-panel-dec'];
const laboratory='Laboratorio Muestra Mi Salud (ficticio)';
export function panelFields(i:number):Fields{
 const date=i===0?'2026-11-01':i===1?'2026-12-01':'2026-12-08';
 const readings:Reading[]=(i===2?rows.filter(r=>r[0]==='Glucosa'||r[0]==='Creatinina'):rows).map(([name,unit,previous,latest,low,high])=>({name,unit,value:String(i===0?previous:latest),low:String(low),high:String(high),collected:date,reported:date,lab:laboratory,kind:'numeric'}));
 return {title:i===2?'Control de laboratorio de muestra':'Panel de laboratorio integral',date,provider:laboratory,professional:'Dra. Elena Ruiz (ficticia)',type:'Laboratorio',text:'Informe ficticio de laboratorio · Mariana · '+date,conditions:'',medications:'',notes:i===1?'Instrucciones ficticias de la profesional: repetir hemoglobina el 24 de diciembre de 2026 para revisar su evolución; repetir ferritina el 7 de enero de 2027 para revisar las reservas de hierro.':'',followup:i===1?'Hemoglobina: 2026-12-24; Ferritina: 2027-01-07.':'',readings};
}
const xml=(v:string)=>Array.from(v).map(c=>c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':c.charCodeAt(0)>127?'&#'+c.charCodeAt(0)+';':c).join('');
export function panelOriginal(i:number):Original{
 const f=panelFields(i);const lines=[f.title,'Paciente: mariana-demo','Fecha: '+f.date,'Resultado | Intervalo de referencia del informe ficticio',...f.readings.map(r=>r.name+': '+r.value+' '+r.unit+' | '+r.low+' - '+r.high+' '+r.unit),...(i===1?['Solicitud ficticia de Dra. Elena Ruiz:','Hemoglobina: 24/12/2026 - revisar evolucion.','Ferritina: 07/01/2027 - revisar reservas de hierro.']:[])];
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="850" viewBox="0 0 800 850"><rect width="800" height="850" fill="#fffefa"/><rect width="800" height="100" fill="#315b48"/><g font-family="Arial" font-size="20" fill="#233a30"><text x="30" y="38" fill="white" font-size="27">Laboratorio Muestra Mi Salud</text><text x="30" y="72" fill="white">DOCUMENTO FICTICIO - DESKATHON</text>'+lines.map((t,n)=>'<text x="30" y="'+(135+n*30)+'">'+xml(t)+'</text>').join('')+'</g></svg>';
 return {name:'mariana-panel-'+(i===0?'nov':i===1?'dec':'sample')+'.svg',mime:'image/svg+xml',base64:btoa(svg)};
}
