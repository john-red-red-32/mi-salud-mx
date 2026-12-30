import type {Store,DailyMeasurement,DailyCheckIn} from '../../contracts.js';
import {ageAt,mexicoToday} from '../profile/model.js';
const validDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const validTime=(v:string)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const numberIn=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const demo=(d:Store)=>d.patient.fictional===true&&d.patient.id==='mariana-demo';
const samples:DailyMeasurement[]=[
 {id:'demo-weight-1',patientId:'mariana-demo',date:'2026-12-01',time:'08:00',fasted:true,weightKg:69.1,heightCm:168,source:'demo-fixture',fictional:true},
 {id:'demo-weight-2',patientId:'mariana-demo',date:'2026-12-04',time:'08:15',fasted:true,weightKg:68.8,source:'demo-fixture',fictional:true},
 {id:'demo-weight-3',patientId:'mariana-demo',date:'2026-12-07',time:'08:30',fasted:true,weightKg:68.4,source:'demo-fixture',fictional:true}
];
type MeasurementInput=Pick<DailyMeasurement,'date'|'time'|'fasted'|'weightKg'|'heightCm'|'waistCm'>;
type CheckInput=Pick<DailyCheckIn,'date'|'mood'|'energy'|'note'>;
const validMeasurement=(v:MeasurementInput)=>validDate(v.date)&&(!v.time||validTime(v.time))&&(v.fasted===undefined||typeof v.fasted==='boolean')&&(v.weightKg===undefined||numberIn(v.weightKg,1,700))&&(v.heightCm===undefined||numberIn(v.heightCm,30,280))&&(v.waistCm===undefined||numberIn(v.waistCm,20,350))&&(v.weightKg!==undefined||v.heightCm!==undefined||v.waistCm!==undefined);
export function measurements(d:Store):DailyMeasurement[]{if(!demo(d))return [];const rows=d.dailyMeasurements??samples;return rows.filter(x=>x.patientId===d.patient.id&&x.fictional===true&&['demo-fixture','patient-reported'].includes(x.source)&&validMeasurement(x)).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)||(b.time??'').localeCompare(a.time??''));}
export function addMeasurement(d:Store,input:MeasurementInput,id:string,today=mexicoToday()){
 if(!demo(d)||!id||!validMeasurement(input)||input.date>today||measurements(d).some(x=>x.id===id))throw Error('invalid-measurement');
 d.dailyMeasurements=[...measurements(d).reverse(),{...input,id,patientId:d.patient.id,source:'patient-reported',fictional:true}];
}
export function removeMeasurement(d:Store,id:string){if(!demo(d))throw Error('invalid-patient');d.dailyMeasurements=measurements(d).filter(x=>x.id!==id).reverse();}
export function measurementSummary(d:Store,today=mexicoToday()){
 const rows=measurements(d),weight=rows.find(x=>x.weightKg!==undefined),height=rows.find(x=>x.heightCm!==undefined),waist=rows.find(x=>x.waistCm!==undefined);
 const age=ageAt(d.patient.profile?.birthDate??'',today);const bmi=age!==null&&age>=18&&weight?.weightKg!==undefined&&height?.heightCm!==undefined?weight.weightKg/((height.heightCm/100)**2):null;
 return {rows,weight,height,waist,bmi};
}
const moods=['good','okay','low'] as const;
const validCheck=(x:CheckInput)=>validDate(x.date)&&(x.mood===undefined||moods.includes(x.mood))&&(x.energy===undefined||moods.includes(x.energy))&&(x.note===undefined||(typeof x.note==='string'&&x.note.length<=500))&&Boolean(x.mood||x.energy||x.note?.trim());
export function checkIns(d:Store):DailyCheckIn[]{if(!demo(d))return [];return (d.dailyCheckIns??[]).filter(x=>x.patientId===d.patient.id&&x.fictional===true&&x.source==='patient-reported'&&validCheck(x)).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date));}
export function addCheckIn(d:Store,input:CheckInput,id:string,today=mexicoToday()){if(!demo(d)||!id||!validCheck(input)||input.date>today||checkIns(d).some(x=>x.id===id))throw Error('invalid-check-in');d.dailyCheckIns=[...checkIns(d).reverse(),{...input,note:input.note?.trim(),id,patientId:d.patient.id,source:'patient-reported',fictional:true}];}
