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
