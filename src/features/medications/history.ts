import type {Store} from '../../contracts.js';
import type {ScannerRecord,TreatmentStatus} from '../../../features/medication-scanner/ui.mjs';
import type {Result} from '../voice/engine.js';
const labels:Record<TreatmentStatus,string>={taking:'Actualmente lo tomo',completed:'Tratamiento finalizado',stopped:'He dejado de tomarlo',paused:'Temporalmente suspendido',unknown:'Estado sin confirmar',pending:'Inicio sin confirmar'};
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function readTreatmentHistory(data:Store,id?:string):Result{
 if(!data.patient.fictional||data.patient.id!=='mariana-demo')return {status:'unavailable',text:'No pude consultar esa información por ahora.'};
 const details=(data as Store & {scannerV1?:ScannerRecord[]}).scannerV1||[];
 let rows=data.medications.filter(m=>m.patientId===data.patient.id&&m.status==='inactive'&&details.find(x=>x.id===m.id)?.treatmentStatus!=='pending').map(m=>{
 const d=details.find(x=>x.id===m.id);const status=d?.treatmentStatus&&d.treatmentStatus!=='taking'?d.treatmentStatus:'unknown';
 return {id:m.id,name:m.name,ingredients:m.ingredients.map(i=>i.name+' '+i.strength+' '+i.unit).join(' + '),status,startDate:d?.startDate||'',changeDate:d?.changeDate||'',dose:d?.dose||'',frequency:d?.frequency||'',prescriptionDate:d?.prescriptionDate||'',prescriber:d?.prescriber||'',notes:d?.notes||'',reportedBy:d?.changeSource||'unknown'};
 });
 const ending=id?.startsWith('history:end:');const key=ending?id?.slice(12):id?.startsWith('history:')?id.slice(8):undefined;
 if(key){const q=normalize(key);rows=rows.filter(m=>m.id===key||normalize(m.name).includes(q)||normalize(m.ingredients).includes(q));}
 if(!rows.length)return {status:'missing',text:'No tengo tratamientos anteriores registrados que coincidan.'};
 if(ending&&rows.length>1)return {status:'ok',text:'Tengo varios tratamientos anteriores. ¿De cuál medicamento quieres saber la fecha?',card:{title:'Historial de medicamentos',body:rows.map(m=>m.name+' · '+labels[m.status]).join('\n')}};
 const body=rows.map(m=>[m.name+' · '+m.ingredients,labels[m.status],m.startDate?'Inicio del tratamiento · '+m.startDate:'',m.changeDate?'Fecha del cambio · '+m.changeDate:'Fecha sin registrar',m.dose?'Dosis registrada · '+m.dose:'',m.frequency?'Frecuencia · '+m.frequency:''].filter(Boolean).join('\n')).join('\n\n');
 return {status:'ok',text:ending?'Esta es la fecha registrada del tratamiento anterior.':'Estos son tus tratamientos anteriores o pausados, no tu lista de medicamentos actuales.',card:{title:'Historial de medicamentos',body,source:'Información registrada por la paciente · Datos ficticios'},data:rows};
}
