import test from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../dist/src/demo.js';
import {setSchedule,ZONE,refill,DEMO_NOW} from '../dist/src/features/appointments/service.js';
import {refillGate,referralGate} from '../dist/src/features/referrals/refill-policy.js';
import * as c from '../dist/src/features/referrals/commercial.js';
import {translate} from '../dist/src/i18n.js';
const reviewed=()=>({conditionsReviewed:true,allergiesReviewed:true,conditions:[],allergies:[]});
const data=()=>structuredClone(seed);
function schedule(d){setSchedule(d,{medicationId:'warfarin',confirmed:true,zone:ZONE,times:['09:00'],mode:'fixed',quantity:1,unit:'tabletas'});}
test('synthetic default forecast is displayed but cannot enable availability',()=>{const d=data();assert.equal(refill(d,'warfarin',DEMO_NOW).synthetic,true);assert.equal(refillGate(d,'warfarin',reviewed),'schedule');});
test('actual confirmed schedule still requires completed limited safety review',()=>{const d=data();schedule(d);assert.equal(refillGate(d,'warfarin',()=>undefined),'review');assert.equal(refillGate(d,'warfarin',reviewed),'allowed');});
test('verified interaction blocks even if schedule is confirmed; stale enquiry is blocked',()=>{const d=data();schedule(d);const s=c.initial();c.preference(s,'p1');const r=c.create(d,s,'p1','availability','warfarin');assert.equal(referralGate(d,r,reviewed),'allowed');d.medications.push({id:'ibu',patientId:d.patient.id,name:'Ibuprofeno',status:'active',ingredients:[{name:'ibuprofeno',strength:400,unit:'mg',confirmedAt:'2026-12-10'}]});d.scannerV1=[{id:'ibu',brand:'Ibuprofeno',generic:'ibuprofeno',form:'Tabletas'}];assert.equal(refillGate(d,'warfarin',reviewed),'finding');assert.equal(referralGate(d,r,reviewed),'finding');});
test('changed strength, inactive or ambiguous medication cannot submit older request',()=>{const d=data();schedule(d);const s=c.initial();c.preference(s,'p1');const r=c.create(d,s,'p1','availability','warfarin');d.medications[0].ingredients[0].strength=2;assert.equal(referralGate(d,r,reviewed),'missing');d.medications[0].ingredients[0].strength=5;d.medications[0].status='inactive';assert.equal(referralGate(d,r,reviewed),'missing');});
test('patient chosen lab referral independent of pharmacy gate',()=>{const d=data(),s=c.initial();const r=c.create(d,s,'l1','bh');assert.equal(referralGate(d,r),'allowed');});
test('new primary UI labels and warning localized in all three supported languages',()=>{for(const es of ['Cambiar','Próximas reposiciones','Información comercial','Otros servicios','Existencias totales','Confirma el horario de tratamiento antes de consultar disponibilidad.','Hay alertas de seguridad por revisar. Consulta a tu médico o farmacéutico antes de explorar una reposición.'])for(const locale of ['en-GB','fr-FR'])assert.notEqual(translate(es,locale),es);});
