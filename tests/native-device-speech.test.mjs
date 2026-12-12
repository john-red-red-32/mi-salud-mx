import test from 'node:test';
import assert from 'node:assert/strict';
import {localSpeech,stopLocalSpeech} from '../dist/src/features/voice/local-speech.js';

const originalSynthesis=Object.getOwnPropertyDescriptor(globalThis,'speechSynthesis');
const originalUtterance=Object.getOwnPropertyDescriptor(globalThis,'SpeechSynthesisUtterance');
class Utterance{constructor(text){this.text=text;this.lang='';this.rate=1;this.voice=null;}}
function setVoice(voices,onSpeak){
 const listeners=new Set();
 Object.defineProperty(globalThis,'SpeechSynthesisUtterance',{configurable:true,value:Utterance});
 const synth={
  getVoices:()=>voices,
  speak:onSpeak,
  cancel:()=>{},
  addEventListener:(type,fn)=>{if(type==='voiceschanged')listeners.add(fn);},
  removeEventListener:(type,fn)=>{if(type==='voiceschanged')listeners.delete(fn);}
 };
 Object.defineProperty(globalThis,'speechSynthesis',{configurable:true,value:synth});
 return {listeners,fire:()=>{for(const fn of [...listeners])fn();},setVoices:next=>{voices=next;}};
}
function restore(){
 stopLocalSpeech();
 if(originalSynthesis)Object.defineProperty(globalThis,'speechSynthesis',originalSynthesis);else delete globalThis.speechSynthesis;
 if(originalUtterance)Object.defineProperty(globalThis,'SpeechSynthesisUtterance',originalUtterance);else delete globalThis.SpeechSynthesisUtterance;
}
test('native device speech chunks long clinical answers and uses the Mexican Spanish system voice',async()=>{
 const requests=[],chosen={name:'Microsoft Español',lang:'es-MX',localService:true};
 setVoice([{lang:'es-MX',localService:false},chosen],utter=>{
  requests.push(utter);
  queueMicrotask(()=>{utter.onstart?.();utter.onend?.();});
 });
 try{
  const text='En tus análisis hay cambios importantes de hemoglobina y ferritina. '.repeat(12);
  let started=0,errors=0;
  const complete=new Promise(resolve=>{
   assert.equal(localSpeech(text,'es-MX',resolve,()=>errors++,()=>started++),true);
  });
  await complete;
  assert.ok(requests.length>3,'long text must be split');
  assert.ok(requests.every(u=>u.text.length<=180));
  assert.ok(requests.every(u=>u.lang==='es-MX'&&u.voice===chosen));
  assert.equal(requests.map(u=>u.text).join(' ').replace(/\s+/g,' ').trim(),text.trim().replace(/\s+/g,' '));
  assert.equal(errors,0);assert.equal(started,1);
 }finally{restore();}
});
test('Chrome delayed voiceschanged supplies a voice without disabling speech',async()=>{
 let spoken=0;const voices=[];
 const handler=setVoice(voices,utter=>{spoken++;queueMicrotask(()=>{utter.onstart?.();utter.onend?.();});});
 try{
  let resolved=0;
  assert.equal(localSpeech('Hola Mariana','es-MX',()=>resolved++,()=>{throw Error('unexpected failure');}),true);
  assert.equal(spoken,0);
  handler.setVoices([{lang:'es-MX',localService:true}]);handler.fire();
  await new Promise(r=>setTimeout(r,20));
  assert.equal(spoken,1);assert.equal(resolved,1);
 }finally{restore();}
});
test('stopping device voice prevents a pending late-voice event from starting playback',async()=>{
 let played=0;const h=setVoice([],()=>played++);
 try{
  assert.equal(localSpeech('No reproducir','es-MX',()=>{},()=>{}),true);
  stopLocalSpeech();h.setVoices([{lang:'es-MX',localService:true}]);h.fire();
  await new Promise(r=>setTimeout(r,20));
  assert.equal(played,0);
 }finally{restore();}
});
