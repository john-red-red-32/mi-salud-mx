import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {canonicalDemoServices} from '../dist/src/features/voice/demo-bridge.js';
import {demoCards} from '../dist/src/features/voice/dialogue.js';
import {seed} from '../dist/src/demo.js';
const root='../integration-reference/features/medication-safety/';
const available=existsSync('integration-reference/features/medication-safety/handoff.mjs');
test('canonical sibling engine matches prerecorded clinical cards',{skip:!available},async()=>{
 const {safetyEngine}=await import(root+'core.mjs');const {createSafetyHandoff}=await import(root+'handoff.mjs');
 const d=structuredClone(seed),before=structuredClone(d),war=d.medications[0],records=[{id:war.id,brand:war.name,generic:war.name,form:'Tabletas',confirmed:true,confirmedAt:war.ingredients[0].confirmedAt,archived:false,ingredients:war.ingredients.map(i=>({name:i.name,strength:String(i.strength),unit:i.unit}))}];
 const h=createSafetyHandoff(safetyEngine,{patientId:d.patient.id,fictional:true});const cards=demoCards(d,canonicalDemoServices(d,h,records));assert.ok(cards);assert.match(cards.interaction.body,/sangrado/);assert.match(cards.question.body,/warfarina/);assert.equal(cards.question.url,cards.interaction.url);assert.deepEqual(d,before);
});

test('actual integrated confirmed laboratory and wearable services drive presentation',{skip:!existsSync('integration-reference/dist/src/features/voice/runtime.js')},async()=>{
 const {integratedVoiceServices}=await import('../integration-reference/dist/src/features/voice/runtime.js');
 const {initialize}=await import('../integration-reference/dist/src/features/records/service.js');
 const {seed:sharedSeed}=await import('../integration-reference/dist/src/demo.js');
 const {present,rangeStatus}=await import('../dist/src/features/voice/presentation.js');
 const d=structuredClone(sharedSeed);initialize(d,true);
 const svc=integratedVoiceServices(d),result=present('Me siento muy cansada',{kind:'dashboard'},svc,null,'es-MX','',d);
 const lab=result.cards.find(c=>c.kind==='lab'),sleep=result.cards.find(c=>c.kind==='sleep');assert.ok(lab&&sleep);assert.equal(lab.rows.at(-1).value,11.2);assert.equal(rangeStatus(lab.rows.at(-1)),'low');assert.equal(sleep.value.average,462);assert.equal(sleep.value.positive,5);assert.doesNotMatch(result.text+result.after,/records-hb|11.2|2026-/);
 const summary=present('Sí, por favor',{kind:'dashboard'},svc,result.pending,'es-MX','Me siento muy cansada',d);assert.equal(summary.cards[0].kind,'summary');assert.equal(summary.cards[0].labs.at(-1).value,11.2);assert.equal(summary.cards[0].sleep.known,7);
 // Mutating confirmed source value must change the card, not reveal cached example data.
 const last=d.labs.find(x=>x.value===11.2&&x.analyte==='Hemoglobina');last.value=11.5;
 const changed=present('hemoglobina',{kind:'dashboard'},integratedVoiceServices(d),null,'es-MX','',d);assert.equal(changed.cards[0].rows.at(-1).value,11.5);
});
