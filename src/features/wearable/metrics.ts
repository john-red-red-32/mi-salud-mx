import type {Store,WearableObservation} from '../../contracts.js';
export const OXYGEN_THRESHOLD=90;
export const SOURCE='Samsung Health · datos simulados';
export type Metric='steps'|'sleep'|'snoring'|'oxygen'|'heart';
export type Point={id:string;date:string;value:number|null;coverageMinutes?:number;source:string;simulated:true};
export type MetricSeries={key:Metric;average:number|null;known:number;total:number;points:Point[]};
export type Metrics=Record<Metric,MetricSeries>;
type Extra={steps:number|null;snoringMinutes:number|null;oxygen:{threshold:number;recordedMinutes:number;belowMinutes:number}|null;restingHeartRate:number|null};
const steps=[6842,8210,5390,9124,7630,6081,8455],snore=[24,38,0,17,31,0,29],below=[8,12,null,6,15,0,10],coverage=[385,410,0,370,420,398,405],heart=[64,67,65,66,63,68,65],sleep=[450,465,470,440,480,455,474];
// Only augment exact legacy fictional fixture rows, never an arbitrary imported observation.
export function enrichNight(n:WearableObservation):WearableObservation{
 const i=Number(n.id.match(/^night-([0-6])$/)?.[1]??-1);
 if(n.patientId!=='mariana-demo'||n.source!=='mock'||i<0||n.date!=='2026-12-0'+(i+1)||n.sleepMinutes!==sleep[i]||n.snoringObserved!==(i!==2&&i!==5))return n;
 const extra:Extra={steps:steps[i],snoringMinutes:snore[i],oxygen:below[i]===null?null:{threshold:OXYGEN_THRESHOLD,recordedMinutes:coverage[i],belowMinutes:below[i]!},restingHeartRate:heart[i]};
 const out={...n};for(const k of Object.keys(extra) as (keyof Extra)[]){if(!Object.hasOwn(n,k))Object.assign(out,{[k]:extra[k]});}return out;
}
type Extension=Store & {wearableV2?:{connected:boolean;diary:DiaryEntry[]}};
export type DiaryEntry={id:string;date:string;note:'tired'|'rested'|'interrupted';source:'patient-reported';fictional:true};
const validNotes=['tired','rested','interrupted'] as const;
export function diary(data:Store):DiaryEntry[]{if(!data.patient.fictional||data.patient.id!=='mariana-demo')return [];const d=(data as Extension).wearableV2?.diary;return Array.isArray(d)?d.filter(x=>x&&x.fictional===true&&x.source==='patient-reported'&&validNotes.includes(x.note)&&typeof x.id==='string'&&typeof x.date==='string'):[];}
export function connected(data:Store){return data.patient.fictional&&data.patient.id==='mariana-demo'&&(data as Extension).wearableV2?.connected!==false;}
export function setConnection(data:Store,value:boolean){if(!data.patient.fictional||data.patient.id!=='mariana-demo')return;(data as Extension).wearableV2={connected:value,diary:diary(data)};}
export function addDiary(data:Store,note:DiaryEntry['note'],id:string,date='2026-12-10'){if(!data.patient.fictional||data.patient.id!=='mariana-demo'||!validNotes.includes(note)||!id||!/^\d{4}-\d\d-\d\d$/.test(date)||diary(data).some(x=>x.id===id))return;(data as Extension).wearableV2={connected:connected(data),diary:[{id,date,note,source:'patient-reported' as const,fictional:true as const},...diary(data)].slice(0,30)};}
const finite=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const validDate=(d:string)=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
export function selectedNights(data:Store,range=7){if(!connected(data))return [];const end='2026-12-07',start=new Date(Date.parse(end)-(Math.max(1,Math.min(7,Math.trunc(range)||7))-1)*86400000).toISOString().slice(0,10);const rows=data.wearable.filter(n=>n.patientId===data.patient.id&&n.source==='mock'&&validDate(n.date)&&n.date>=start&&n.date<=end);return rows.filter(n=>rows.filter(x=>x.date===n.date||x.id===n.id).length===1).sort((a,b)=>a.date.localeCompare(b.date)).map(enrichNight);}
export function metricSummary(data:Store,range=7):Metrics{
 const rows=selectedNights(data,range),total=Math.max(1,Math.min(7,Math.trunc(range)||7));
 function series(key:Metric,read:(n:WearableObservation)=>number|null):MetricSeries{const points=rows.map(n=>({id:n.id+':'+key,date:n.date,value:read(n),source:SOURCE,simulated:true as const,...(key==='oxygen'&&n.oxygen&&read(n)!==null?{coverageMinutes:n.oxygen.recordedMinutes}:{})}));const known=points.flatMap(p=>p.value===null?[]:[p.value]);return {key,points,known:known.length,total,average:known.length?known.reduce((a,b)=>a+b,0)/known.length:null};}
 return {
 steps:series('steps',n=>finite(n.steps,0,100000)&&Number.isInteger(n.steps)?n.steps:null),
 sleep:series('sleep',n=>finite(n.sleepMinutes,1,1440)?n.sleepMinutes:null),
 snoring:series('snoring',n=>finite(n.sleepMinutes,1,1440)&&finite(n.snoringMinutes,0,n.sleepMinutes)&&((n.snoringObserved===true&&n.snoringMinutes>0)||(n.snoringObserved===false&&n.snoringMinutes===0))?n.snoringMinutes:null),
 oxygen:series('oxygen',n=>{const o=n.oxygen;return o&&o.threshold===OXYGEN_THRESHOLD&&finite(n.sleepMinutes,1,1440)&&finite(o.recordedMinutes,1,n.sleepMinutes)&&finite(o.belowMinutes,0,o.recordedMinutes)?o.belowMinutes:null;}),
 heart:series('heart',n=>finite(n.restingHeartRate,20,250)?n.restingHeartRate:null)};
}
export const diaryText=(n:DiaryEntry['note'])=>({tired:'Me sentí cansada durante el día.',rested:'Me sentí descansada.',interrupted:'Me desperté varias veces durante la noche.'})[n];
export function metricLines(m:Metrics){const n=(v:number)=>Math.round(v*10)/10;return ([
 ['steps','Pasos diarios promedio','pasos'],['snoring','Duración promedio de ronquidos','min'],['oxygen','Tiempo promedio con SpO₂ inferior al 90%','min'],['heart','Frecuencia cardiaca en reposo promedio','lpm']] as const).map(([k,label,unit])=>{const x=m[k];return label+': '+(x.average===null?'Sin datos':n(x.average)+' '+unit+' ('+x.known+'/'+x.total+' registros)')+(k==='oxygen'&&x.known?' · Cobertura registrada: '+x.points.reduce((s,p)=>s+(p.coverageMinutes??0),0)+' min.':'')+'.';});}
