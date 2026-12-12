import test from 'node:test';import assert from 'node:assert/strict';import {safetyEngine as e} from '../features/medication-safety/core.mjs';import {seed} from '../dist/src/demo.js';import {setSleepScenario,contextFromStore} from '../dist/src/features/safety/sleep-scenario.js';import {initializeMarianaHistory,safetyHistory} from '../dist/src/features/safety/history.js';
const dia={id:'d',confirmed:true,form:'Tabletas',ingredients:[{name:'Diazepam',strength:5,unit:'mg'}]};const h={conditionsReviewed:true,allergiesReviewed:true,conditions:[],allergies:[]};
const review=history=>e.evaluate({medications:[dia],history});const has=(r,id)=>r.findings.some(f=>f.id===id);
test('confirmed sleep apnoea is separate contraindication',()=>{const r=review({...h,conditions:[{code:'sleep-apnoea',source:'clinician',confirmed:true}]});assert.ok(has(r,'MS-CON-004'));assert.ok(!has(r,'MS-CTX-001'));});
test('scenario canonical records, weighted minutes, undo',()=>{const s=structuredClone(seed);initializeMarianaHistory(s);const before=structuredClone(s.wearable),labs=structuredClone(s.labs);setSleepScenario(s,true);const r=review(safetyHistory(s)),f=r.findings.find(x=>x.id==='MS-CTX-001');assert.ok(f);assert.equal(f.type,'contextual');assert.equal(f.contextEvidence.percentBelow,30);assert.equal(f.contextEvidence.validNights,6);assert.equal(f.contextEvidence.snoringNights,6);assert.equal(f.contextEvidence.hematocrit.value,55);assert.ok(!has(r,'MS-CON-004'));assert.ok(e.voiceFinding(r,f.id).available);setSleepScenario(s,false);assert.deepEqual(s.wearable,before);assert.deepEqual(s.labs,labs);setSleepScenario(s,true);assert.equal(contextFromStore(s).nights.length,7);});
test('lab alone not a sleep concern, normal lab does not suppress observation-based concern',()=>{const s=structuredClone(seed);initializeMarianaHistory(s);setSleepScenario(s,true);const context=contextFromStore(s);assert.ok(!has(review({...h,context:{...context,nights:[]}}),'MS-CTX-001'));assert.ok(has(review({...h,context:{...context,labs:context.labs.map(l=>({...l,value:40}))}}),'MS-CTX-001'));});
test('removing lab and oxygen sources changes result',()=>{const s=structuredClone(seed);initializeMarianaHistory(s);setSleepScenario(s,true);s.documents=s.documents.filter(x=>x.id!=='sleep-safety-cbc');const r=review(safetyHistory(s));assert.equal(r.findings.find(x=>x.id==='MS-CTX-001').contextEvidence.hematocrit,null);s.wearable=s.wearable.filter(x=>!x.id.startsWith('sleep-safety-night'));assert.ok(!has(review(safetyHistory(s)),'MS-CTX-001'));});

import {createSafetyHandoff} from '../features/medication-safety/handoff.mjs';
import {localizedFinding} from '../features/medication-safety/localization.mjs';
test('contextual handoff follows canonical locale and includes medication strength, evidence and references',()=>{
 const s=structuredClone(seed);initializeMarianaHistory(s);setSleepScenario(s,true);
 const handoff=createSafetyHandoff(e,{patientId:'mariana-demo',fictional:true,history:()=>safetyHistory(s)});
 const r=handoff.scannerAdapter({candidate:dia,medications:[]});const f=r.findings.find(x=>x.id==='MS-CTX-001');assert.ok(f);
 const session=handoff.open(f);assert.ok(session);const old=globalThis.document;
 try{for(const [lang,label,question,missing] of [['es-MX','Medicamento confirmado','Claro. Te preparé una pregunta.','No tengo una alerta verificada para explicar.'],['en-GB','Confirmed medicine','I prepared a question for you.','I do not have a verified alert to explain.'],['fr-FR','Médicament confirmé','J’ai préparé une question pour vous.','Je n’ai pas d’alerte vérifiée à expliquer.']]){
  globalThis.document={documentElement:{lang}};const card=localizedFinding(f,lang);assert.ok(card.body.includes(label));assert.match(card.body,/Diazepam 5 mg/i);assert.equal(card.references.length,4);
  const reply=session.services.read('getMedicationSafetyFinding',f.id);assert.equal(reply.status,'ok');assert.ok(reply.card.body.includes(label));assert.match(reply.card.body,/Diazepam 5 mg/i);
  assert.equal(session.services.read('preparePharmacistQuestion',f.id).text,question);assert.equal(session.services.read('getMedicationSafetyFinding','missing').text,missing);
  const summary=session.services.read('prepareConsultationSummary',f.id);assert.equal(summary.status,'ok');assert.ok(summary.card.body.includes(label));assert.match(summary.card.body,/https:\/\/cima\.aemps\.es/);
 }}finally{if(old===undefined)delete globalThis.document;else globalThis.document=old;}
});

test('patient-friendly explanation connects high haematocrit with repeated low oxygen only when recorded, and translates both demo symptoms',()=>{
 const s=structuredClone(seed);initializeMarianaHistory(s);setSleepScenario(s,true);const f=review(safetyHistory(s)).findings.find(x=>x.id==='MS-CTX-001');assert.ok(f);
 const full={...f,contextEvidence:{...f.contextEvidence,symptoms:[{comment:'A veces me despierto sintiendo que no descansé bien.'},{comment:'Me despierto varias veces durante la noche. (Relato ficticio)'}]}};
 for(const [lang,oxygen,connection,symptom] of [['es-MX','por debajo del 90%','más glóbulos rojos para compensarlo','A veces me despierto'],['en-GB','below 90%','more red blood cells to compensate','Sometimes I wake up'],['fr-FR','inférieur à 90 %','davantage de globules rouges','Il m’arrive de me réveiller']]){
  const {body}=localizedFinding(full,lang);assert.ok(body.includes('SpO₂'));assert.ok(body.includes(oxygen));assert.ok(body.includes(connection));assert.ok(body.includes(symptom));assert.ok(body.includes('720/2400'));if(lang!=='es-MX')assert.ok(!body.includes('A veces me despierto'));
  const normal={...full,contextEvidence:{...full.contextEvidence,hematocritHigh:false}};assert.ok(!localizedFinding(normal,lang).body.includes(connection));
 }
});
