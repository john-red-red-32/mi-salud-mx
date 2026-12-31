import test from 'node:test'
import assert from 'node:assert/strict'
import {lookup} from '../workers/reference.js'
import {medicines,emergency,evidence} from '../dist/src/features/voice/medication-evidence.js'
import {readFileSync} from 'node:fs'
const t=s=>s
test('Spanish aliases and ingredient boundaries',()=>{
 assert.deepEqual(medicines('¿Ibuprofeno con warfarina y acetaminofén?').sort(),['ibuprofen','paracetamol','warfarin'])
 assert.deepEqual(medicines('levocetirizinaX'),[])
})
test('emergency before external requests',()=>{
 for(const s of ['No puedo respirar','swollen tongue','mal à respirer'])assert.ok(emergency(s))
 assert.ok(!emergency('¿Qué efectos tiene la metformina?'))
})
test('source category and uncertainty',()=>{
 assert.doesNotMatch(evidence('reacciones graves',{boxed_warning:'Example serious warning for testing only.'},t),/Example serious/)
 assert.match(evidence('reacciones graves',{boxed_warning:'Example serious warning for testing only.'},t),/explicación fiable/)
 assert.match(evidence('contraindicaciones',{adverse_reactions:'irrelevant'},t),/explicación fiable/)
})
test('search status follows fetch',()=>{
 const s=readFileSync('src/features/voice/index.ts','utf8')
 assert.ok(s.indexOf('Consultando fuentes')<s.indexOf("fetch('/api/medication-reference")&&s.indexOf('Consulta de fuentes completada')>s.indexOf("fetch('/api/medication-reference"))
})
test('persistent cache, change review, no match and outage',async()=>{
 const {DatabaseSync}=await import('node:sqlite')
 const sqlite=new DatabaseSync(':memory:')
 sqlite.exec(readFileSync('docs/medication-reference.sql','utf8'))
 sqlite.exec("INSERT INTO medication_candidates(ingredient) VALUES('paracetamol'),('ibuprofen')")
 const db={prepare(sql){return {bind(...args){const stmt=sqlite.prepare(sql);return {first:()=>stmt.get(...args),run:()=>stmt.run(...args)}}}},batch:items=>items.map(i=>i.run())}
 const row={set_id:'12345678-1234-1234-1234-123456789abc',openfda:{generic_name:['ACETAMINOPHEN']},warnings:['test']}
 const fetcher=async (url,options)=>{assert.equal(options.redirect,"manual");assert.match(url.searchParams.get('search'),/acetaminophen/);return Response.json({results:[row]})}
 const fail=async()=>{throw Error('offline')}
 const first=await lookup(db,'paracetamol',fetcher)
 assert.match(first.source_url,/dailymed.*123456789abc/)
 assert.equal(first.review_status,'pending')
 assert.equal((await lookup(db,'paracetamol',fail)).external,false)
 sqlite.exec("UPDATE medication_reference SET checked_at=0,review_status='verified'")
 row.warnings=['changed']
 assert.equal((await lookup(db,'paracetamol',fetcher)).review_status,'changed')
 await assert.rejects(lookup(db,'ibuprofen',fail))
 assert.equal((await lookup(db,'ibuprofen',async()=>Response.json({results:[row]}))).found,false)
})
test('Spanish explanation follows the retrieved section',()=>{
 const label={adverse_reactions:'The most common adverse reactions are nausea and diarrhea.'}
 assert.match(evidence('efectos secundarios de la metformina',label,t),/náusea, diarrea/)
 assert.doesNotMatch(evidence('efectos secundarios de la metformina',{},t),/náusea/)
 assert.deepEqual(medicines('Tempra'),['paracetamol'])
})
