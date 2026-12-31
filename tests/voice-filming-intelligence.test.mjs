import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../dist/src/demo.js';
import {enrichDemo} from '../dist/src/features/records/lab-experience.js';
import {initializeDiary} from '../dist/src/features/diary.js';
import {initializeMarianaHistory} from '../dist/src/features/safety/history.js';
import {setSleepScenario} from '../dist/src/features/safety/sleep-scenario.js';
import {initializeCareTeam} from '../dist/src/features/care-team.js';
import {initializeDemoPreference} from '../dist/src/features/referrals/commercial.js';
import {executeRequest,loadSavedSummary} from '../dist/src/features/voice/execution.js';
import {integratedVoiceServices} from '../dist/src/features/voice/runtime.js';
import {detectLanguage} from '../dist/src/features/voice/conversation.js';
import {updateConcern} from '../dist/src/features/voice/contextual-care.js';
import {speechText} from '../dist/src/features/voice/spoken-summary.js';
const prompts=[
 'Últimamente me siento muy cansada, aunque duermo bastante. ¿Puedes revisar mis análisis de sangre y mis registros de sueño para ver si hay algo relevante?',
 '¿Cómo han cambiado mis niveles de hemoglobina y ferritina durante los últimos meses?',
 'Me recomendaron ibuprofeno de 400 mg. ¿Hay algún riesgo teniendo en cuenta mis medicamentos actuales y mis antecedentes médicos?',
 'Me recetaron diazepam de 5 mg para dormir. ¿Hay algo en mis análisis o en mis registros de sueño que debería comentar con mi médico antes de tomarlo?',
 'Prepara un resumen para mi próxima consulta médica, incluyendo mis resultados de laboratorio, mis medicamentos, mis registros de sueño y las preguntas que debería hacerle a mi médico.'
];
function fixture(){const d=structuredClone(seed);enrichDemo(d);initializeDiary(d);initializeMarianaHistory(d);initializeCareTeam(d);initializeDemoPreference(d);return d;}
function session(d){
 const memory=new Map();const storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 let focus,context,concern='',pending=null;
 function ask(q,model){
  const l=detectLanguage(q,context?.language||'es-MX');
  const r=executeRequest(q,{kind:'dashboard'},integratedVoiceServices(d),pending,l,concern,d,storage,focus,context,model);
  context={...context,...r.context};if(r.focus)focus=r.focus;
  concern=updateConcern(q,concern);pending=r.pending;
  console.log('FILMING_REPLY '+JSON.stringify({question:q.slice(0,90),answer:r.text.slice(0,800),after:r.after.slice(0,330),cards:r.cards.map(c=>c.kind==='lab'?c.name:c.kind==='safety'?c.card.title:c.kind),tools:r.trace.steps.map(s=>({tool:s.tool,status:s.status,records:s.records})),saved:r.trace.saved}));
  return r;
 }
 return {ask,storage};
}
test('five filming prompts consecutively preserve real retrieval, clinical classifications and saved summary',()=>{
 const d=fixture(),before=JSON.stringify(d.medications),s=session(d);
 const fatigue=s.ask(prompts[0]);assert.ok(fatigue.trace.steps.some(x=>x.tool==='getLaboratoryResults'&&x.status==='ok'));assert.ok(fatigue.trace.steps.some(x=>x.tool==='getWearableSummary'&&x.status==='ok'));assert.ok(fatigue.trace.steps.some(x=>x.tool==='getHealthObservations'));assert.ok(fatigue.cards.length<=4);assert.ok(fatigue.cards.some(x=>x.kind==='lab'));assert.ok(fatigue.cards.some(x=>x.kind==='sleep'));assert.match(fatigue.after,/resumen/);
 assert.match(fatigue.text,/Mariana, entiendo que sea frustrante/);
 assert.match(fatigue.text,/reservas de hierro/);
 assert.match(fatigue.text,/pueden contribuir al cansancio/);
 assert.match(fatigue.text,/hemoglobina.*(?:alta|baja)/i);
 assert.match(fatigue.text,/ronquidos en [0-7] de 7 noches/);
 assert.match(fatigue.text,/por debajo del 90%/);
 assert.match(fatigue.text,/El reloj no diagnostica/);
 assert.doesNotMatch(fatigue.text,/En tus análisis destacan|También anotaste cansancio el/);
 assert.ok(speechText(fatigue.text,fatigue.after,'es-MX').startsWith('Mariana, entiendo'),'audio should lead with reassurance, not a lab dump');
 assert.match(speechText(fatigue.text,fatigue.after,'es-MX'),/por debajo del 90%/,'ElevenLabs response should include the important oxygen finding');
 assert.match(speechText(fatigue.text,fatigue.after,'es-MX'),/¿Te preparo un resumen/,'spoken response should keep the practical follow-up');
 const trend=s.ask(prompts[1]);assert.deepEqual(trend.cards.filter(x=>x.kind==='lab').map(x=>x.name),['Hemoglobina','Ferritina']);assert.match(trend.text,/subió|bajó|mantuvo/);assert.match(trend.text,/transporta oxígeno/);assert.match(trend.text,/reservas de hierro/);assert.match(trend.after,/no demuestra/);
 const ibu=s.ask(prompts[2]);assert.ok(ibu.trace.steps.some(x=>x.tool==='getMedicationSafetyFinding'));assert.ok(ibu.cards.some(x=>x.kind==='safety'&&/Contraindicación/.test(x.card.title)));assert.ok(ibu.cards.some(x=>x.kind==='safety'&&/Interacción/.test(x.card.title)));assert.ok(ibu.cards.filter(x=>x.kind==='safety').every(x=>x.card.references?.some(r=>r.url.startsWith('https://'))));assert.match(ibu.after,/confirmas|tabletas/);assert.equal(JSON.stringify(d.medications),before);
 setSleepScenario(d,true);const dia=s.ask(prompts[3]);assert.ok(dia.trace.steps.some(x=>x.tool==='getMedicationSafetyFinding'));assert.ok(dia.cards.some(x=>x.kind==='safety'&&/contextual|contextuelle/i.test(x.card.title+x.card.body)));assert.match(dia.cards.map(x=>JSON.stringify(x)).join(' '),/55/);assert.match(dia.cards.map(x=>JSON.stringify(x)).join(' '),/30/);assert.ok(!/diagnosticad[ao] con apnea/.test(dia.text));assert.equal(JSON.stringify(d.medications),before);
 const summary=s.ask(prompts[4]);assert.equal(summary.cards.length,1);assert.equal(summary.cards[0].kind,'summary');assert.equal(summary.trace.saved,true);assert.ok(summary.trace.steps.some(x=>x.tool==='saveConsultationSummary'&&x.status==='ok'));assert.ok(summary.trace.steps.some(x=>x.tool==='getWearableSummary'&&x.status==='ok'));assert.ok(summary.trace.steps.some(x=>x.tool==='getMedicationSafetyFinding'&&x.status==='ok'));const saved=loadSavedSummary(s.storage,d);assert.ok(saved);assert.ok(saved.labs.length>3);assert.ok(saved.oxygen.percentBelow90>=29&&saved.oxygen.percentBelow90<=31);assert.ok(saved.pendingPrescriptions.some(x=>x.name==='ibuprofen'));assert.ok(saved.pendingPrescriptions.some(x=>x.name==='diazepam'));assert.ok(saved.safety.some(x=>x.title.includes('Ibuprofeno')));assert.ok(saved.safety.some(x=>x.title.includes('diazepam')||x.title.includes('medicamento')));assert.equal(JSON.stringify(d.medications),before);
});
test('alternate phrasing, model-selected diary intent cannot override proposed safety review',()=>{
 const d=fixture(),s=session(d),before=JSON.stringify(d.medications);
 const result=s.ask('Me prescribieron ibuprofeno 400 mg, ¿es seguro con mi warfarina?',{intent:'diary',language:'es-MX'});
 assert.ok(result.trace.steps.some(x=>x.tool==='getMedicationSafetyFinding'));assert.ok(result.cards.some(x=>x.kind==='safety'));assert.equal(JSON.stringify(d.medications),before);
 const confirm=s.ask('Sí, son tabletas orales');assert.match(confirm.after,/No agregué/);assert.ok(confirm.context.proposedMedication.routeConfirmed);
 const question=s.ask('Sí, por favor');assert.ok(question.cards.some(x=>x.kind==='question'));assert.match(question.cards.find(x=>x.kind==='question').card.body,/warfarina|sangrado|ulcera|úlcera/i);assert.ok(question.trace.steps.some(x=>x.tool==='getMedicationSafetyFinding'));
 const missing=s.ask('Me recetaron diazepam. ¿Qué riesgos tiene?');assert.match(missing.text,/concentración/);assert.equal(missing.cards.length,0);
});
test('lack of reliable records never fabricates contextual oxygen or a confirmed contraindication',()=>{
 const d=fixture();setSleepScenario(d,true);d.wearable=[];d.labs=d.labs.filter(l=>l.name!=='Hematocrito');const s=session(d);
 const a=s.ask('Me recetaron diazepam de 5 mg para dormir. ¿Qué indican mis registros de sueño?');
 assert.ok(!a.cards.some(c=>c.kind==='other'&&/SpO₂/.test(c.card.body)));assert.ok(!a.cards.some(c=>c.kind==='safety'&&/apnea del sueño documentada/i.test(c.card.title)));assert.equal(d.medications.some(m=>m.name.toLowerCase().includes('diazepam')),false);
});
test('original and alternate wearable scenarios have different source-derived fatigue measurements',()=>{
 const d=fixture(),a=session(d).ask(prompts[0]);setSleepScenario(d,true);const b=session(d).ask(prompts[0]);assert.notEqual(JSON.stringify(a.cards.filter(x=>x.kind==='lab').map(x=>x.rows.at(-1)?.value)),JSON.stringify(b.cards.filter(x=>x.kind==='lab').map(x=>x.rows.at(-1)?.value)));assert.ok(b.text.includes('55')||b.text.includes('18,3')||b.text.includes('18.3'));assert.ok(!/30%/.test(a.text)||a.text.includes('SpO₂'));
});
test('English and French use localized clinical conclusions and real references',()=>{
 const d=fixture();for(const [q,l] of [['I was prescribed ibuprofen 400 mg. Are there risks with my current medicines?','en'],['On m’a prescrit de l’ibuprofène 400 mg. Quels risques avec mes médicaments ?','fr']]){
  const r=executeRequest(q,{kind:'dashboard'},integratedVoiceServices(d),null,l,'',d);assert.ok(r.cards.some(x=>x.kind==='safety'));assert.ok(r.cards.every(x=>x.kind!=='safety'||x.card.references.some(x=>x.url.startsWith('https://'))));assert.ok(r.trace.steps.some(x=>x.tool==='getMedicationSafetyFinding')); 
 }
});

test('fatigue response is compassionate, specific, and honest when evidence is missing',()=>{
 const d=fixture();d.labs=[];d.wearable=[];const r=session(d).ask(prompts[0]);
 assert.match(r.text,/entiendo que sea frustrante/);
 assert.match(r.text,/No encontré análisis confirmados suficientes/);
 assert.match(r.text,/Tampoco encontré registros de sueño suficientes/);
 assert.doesNotMatch(r.text,/13 ng\/mL|18,3 g\/dL|30%/);
 assert.match(r.after,/¿Te preparo un resumen/);
});
test('fatigue explanation stays in user language for English and French',()=>{
 for(const [l,q,opening,meaning] of [
 ['en','I feel tired even though I sleep plenty. Can you check my blood tests and sleep records?','Mariana, I can understand','iron stores'],
 ['fr','Je suis fatiguée même si je dors beaucoup. Pouvez-vous revoir mes analyses et mon sommeil ?','Mariana, je comprends','réserves en fer']
 ]){
  const d=fixture();const r=executeRequest(q,{kind:'dashboard'},integratedVoiceServices(d),null,l,'',d);
  assert.match(r.text,new RegExp(opening));assert.ok(r.text.includes(meaning));assert.equal(r.cards.filter(x=>x.kind==='sleep').length,1);
  assert.ok(r.trace.steps.some(x=>x.tool==='getLaboratoryResults'));
 }
});
