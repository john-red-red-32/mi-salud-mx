import test from 'node:test';
import assert from 'node:assert/strict';
import {medicationCore as C} from '../features/medication-scanner/core.mjs';
import {safetyEngine} from '../features/medication-safety/core.mjs';
import {createSafetyHandoff} from '../features/medication-safety/handoff.mjs';
import {seed,makeRepository} from '../dist/src/demo.js';
import {scannerRecords,applyScannerRecords,medicationRefill} from '../dist/src/features/medications/bridge.js';
import {state,persist,DEMO_NOW,refill} from '../dist/src/features/appointments/service.js';
import {integratedVoiceServices} from '../dist/src/features/voice/runtime.js';
import {respond} from '../dist/src/features/voice/engine.js';
import {translate} from '../dist/src/i18n.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const saveFixture=s=>C.save(s,{...C.fixture(),dose:'Una tableta (registro ficticio)',frequency:'Según receta registrada',schedule:'Horario ficticio',prescriptionDate:'2026-11-01',startDate:'2026-11-02',expectedEndDate:'2026-12-31',prescriber:'Profesional ficticio',notes:'Nota original'},true);
const fresh=()=>structuredClone(seed);
test('completion preserves original treatment information and history corrections are explicit',()=>{
 const s=C.store(memory()),m=saveFixture(s);
 const ended=C.save(s,{...m,treatmentStatus:'completed',changeDate:'2026-12-01',changeSource:'professional',changeReason:'Finalizó'},true,m.id);
 assert.equal(ended.archived,true);assert.equal(ended.dose,m.dose);assert.equal(ended.revisions[0].snapshot.schedule,m.schedule);assert.equal(ended.revisions[0].snapshot.prescriptionDate,m.prescriptionDate);
 assert.throws(()=>C.save(s,{...ended,notes:'corregida'},true,m.id),/Editar historial/);
 const corrected=C.save(s,{...ended,changeDate:'2026-12-02'},true,m.id,{historyCorrection:true});
 assert.equal(corrected.revisions[1].snapshot.changeDate,'2026-12-01');assert.equal(corrected.revisions[1].kind,'correction');
});
test('stopped and paused treatments do not generate refill estimates; no automatic resume',()=>{
 for(const status of ['stopped','paused']){const s=C.store(memory()),m=saveFixture(s);const ended=C.save(s,{...m,treatmentStatus:status,changeDate:'2026-12-01',remaining:'10',dailyUse:'1'},true,m.id);assert.equal(C.refill(ended),null);assert.throws(()=>C.save(s,{...ended,treatmentStatus:'taking'},true,m.id,{historyCorrection:true}),/nuevo tratamiento/);}
});
test('a new episode requires confirmation and never copies dose, frequency, prescription or schedule',()=>{
 const s=C.store(memory()),m=saveFixture(s);const ended=C.save(s,{...m,treatmentStatus:'stopped',changeDate:'2026-12-01'},true,m.id);
 const next=C.newEpisode(ended);assert.equal(next.previousEpisodeId,m.id);assert.equal(next.confirmed,undefined);
 for(const k of ['dose','frequency','schedule','prescriptionDate','prescribedInstructions','notes','startDate','remaining'])assert.equal(next[k],'');
 assert.throws(()=>C.save(s,next,false),/Confirma/);
 assert.throws(()=>C.save(s,{...next,startDate:'2026-10-01'},true),/fechas|anterior/);
 const added=C.save(s,next,true);assert.notEqual(added.id,m.id);assert.equal(s.load().find(x=>x.id===m.id).schedule,m.schedule);
 assert.throws(()=>C.save(s,next,true),/Ya tienes/);
});
test('invalid dates and impossible calendar dates rejected; optional end date stays unknown',()=>{
 const s=C.store(memory()),m=saveFixture(s);
 for(const patch of [{changeDate:'2026-11-01'},{expectedEndDate:'2026-10-01'},{changeDate:'2026-02-30'},{changeDate:'2099-01-01'}])assert.throws(()=>C.save(s,{...m,treatmentStatus:'completed',...patch},true,m.id),/fechas/);
 assert.equal(C.save(s,{...m,treatmentStatus:'completed'},true,m.id).changeDate,'');
});
test('legacy archived record migrates to unknown without inventing date',()=>{
 const mem=memory(),s=C.store(mem);const m=saveFixture(s);const {treatmentStatus,...legacy}=m; s.write([{...legacy,archived:true}]);
 const x=C.store(mem).load()[0];assert.equal(x.treatmentStatus,'unknown');assert.equal(x.changeDate,'');
});
test('historical context is forwarded and absence of current match is not interpreted as safe',async()=>{
 const s=C.store(memory());const war=s.load()[0];const ended=C.save(s,{...war,treatmentStatus:'paused',changeDate:'2026-12-01'},true,war.id);
 let request;const result=await C.safety(C.fixture(),true,s.load(),[],async r=>{request=r;return {status:'no-match',findings:[]}});
 assert.equal(request.medications.length,0);assert.equal(request.historicalMedications[0].treatmentStatus,'paused');assert.equal(request.historicalMedications[0].changeDate,ended.changeDate);assert.equal(result.status,'insufficient');
});
test('actual verified interaction still works for current warfarin, not presented as current for ended history',async()=>{
 const s=C.store(memory()),war=s.load()[0];const h=createSafetyHandoff(safetyEngine,{patientId:'mariana-demo',fictional:true});
 const actual=await C.safety(C.fixture(),true,s.load(),[],h.scannerAdapter);const f=actual.findings.find(x=>x.id==='MS-DDI-001');assert.ok(f&&h.open(f));
 C.save(s,{...war,treatmentStatus:'completed',changeDate:'2026-12-01'},true,war.id);
 const ended=await C.safety(C.fixture(),true,s.load(),[],h.scannerAdapter);assert.ok(!ended.findings.some(f=>f.id==='MS-DDI-001'));assert.notEqual(ended.status,'no-match');assert.equal(ended.historicalContext[0].treatmentStatus,'completed');
});
test('shared store cancels only outstanding medication/refill events, preserves consumed history and other medication events',()=>{
 for(const treatmentStatus of ['completed','stopped','paused']){
 const d=fresh();const a=state(d);const make=(id,kind,status,targetId='warfarin')=>({id,kind,status,targetId,dueAt:DEMO_NOW,href:'#/appointments'});
 a.events.push(make('pending','medication','pending'),make('refill','refill','read'),make('done','medication','completed'),make('missed','medication','missed'),make('other','medication','pending','other'));
 a.consumption.push({id:'done',medicationId:'warfarin',at:DEMO_NOW,outcome:'taken'});persist(d,a);
 const rec=scannerRecords(d);applyScannerRecords(d,rec.map(m=>({...m,treatmentStatus,changeDate:'2026-12-01'})));
 assert.equal(d.medications[0].status,'inactive');assert.equal(scannerRecords(d)[0].treatmentStatus,treatmentStatus);
 const ev=state(d).events;assert.equal(ev.find(x=>x.id==='pending').status,'cancelled');assert.equal(ev.find(x=>x.id==='refill').status,'cancelled');assert.equal(ev.find(x=>x.id==='done').status,'completed');assert.equal(ev.find(x=>x.id==='missed').status,'missed');assert.equal(ev.find(x=>x.id==='other').status,'pending');assert.equal(state(d).consumption.length,1);assert.equal(refill(d,'warfarin',DEMO_NOW).status,'uncertain');
 }
});
test('repository reload retains ended episode and dashboard projection; voice differentiates history and current',async()=>{
 const mem=memory(),repo=makeRepository(mem),d=await repo.read();const original=scannerRecords(d)[0];
 applyScannerRecords(d,[{...original,treatmentStatus:'completed',changeDate:'2026-12-01'}]);await repo.save(d);const loaded=await makeRepository(mem).read();
 assert.equal(loaded.medications.filter(m=>m.status==='active').length,0);assert.equal(scannerRecords(loaded)[0].changeDate,'2026-12-01');
 const svc=integratedVoiceServices(loaded),entry={kind:'dashboard'};
 assert.doesNotMatch(respond('¿Qué medicamentos estoy tomando actualmente?',entry,svc).text,/Warfarina/i);
 assert.match(respond('¿Qué medicamentos tomaba antes?',entry,svc).card.body,/Warfarina/);
 assert.match(respond('¿Cuándo terminé este tratamiento?',entry,svc).card.body,/2026-12-01/);
});
test('shared language catalog translates all lifecycle statuses and read actions',()=>{
 for(const es of Object.values(C.statuses).concat(['Editar medicamento','Historial de medicamentos','Editar historial','Registrar nuevo tratamiento'])){assert.notEqual(translate(es,'en-GB'),es);assert.notEqual(translate(es,'fr-FR'),es);}
});

test('overview refill comes from shared agenda inventory and disappears after ending treatment',()=>{
 const d=fresh();assert.equal(medicationRefill(d,'warfarin').days,6);const a=state(d);a.inventory[0].quantity=9;persist(d,a);assert.equal(medicationRefill(d,'warfarin').days,9);
 applyScannerRecords(d,scannerRecords(d).map(x=>({...x,treatmentStatus:'completed'})));assert.equal(medicationRefill(d,'warfarin').status,'uncertain');
});
test('existing inactive and unconfirmed records survive unrelated scanner edits',()=>{
 const d=fresh();d.medications.push({id:'old',patientId:d.patient.id,name:'Ejemplo anterior',ingredients:[],status:'inactive'},{id:'pending',patientId:d.patient.id,name:'Ejemplo pendiente',ingredients:[{name:'Ejemplo',strength:0,unit:'mg',confirmedAt:''}],status:'active'});
 const rows=scannerRecords(d);assert.equal(rows.find(x=>x.id==='old').treatmentStatus,'unknown');assert.equal(rows.find(x=>x.id==='old').changeDate,undefined);assert.equal(rows.find(x=>x.id==='pending').confirmed,false);
 applyScannerRecords(d,rows);assert.ok(d.medications.some(m=>m.id==='old'));assert.ok(d.medications.some(m=>m.id==='pending'));
});
test('refill and overview phrases localise with the shared catalog',()=>{
 for(const phrase of ['Actualmente tomo','Tratamientos anteriores','Tratamientos temporalmente suspendidos','Prescripciones pendientes de aclarar','Mostrar mi lista de medicamentos','Reposición estimada en 6 días'])for(const locale of ['en-GB','fr-FR'])assert.notEqual(translate(phrase,locale),phrase);
});
