import type {Language} from './presentation.js';

// A Chrome desktop may return no voices until the asynchronously fired
// voiceschanged event. Never silently disable device speech in that state.
// Prefer a device-local matching language; a voice selected by the browser
// may also be available when no localService voice is advertised.
let epoch=0;
function lang(locale:Language){return locale==='en'?'en-GB':locale==='fr'?'fr-FR':'es-MX';}
function choose(voices:SpeechSynthesisVoice[],target:string){
 const base=target.slice(0,2).toLowerCase();
 const same=voices.filter(v=>v.lang.toLowerCase().startsWith(base));
 return same.find(v=>v.localService&&v.lang.toLowerCase()===target.toLowerCase())
  ||same.find(v=>v.localService)
  ||same.find(v=>v.lang.toLowerCase()===target.toLowerCase())
  ||same[0];
}
export function localSpeech(text:string,locale:Language,done:()=>void,failed:()=>void,onStart?:()=>void){
 if(typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined')return false;
 const token=++epoch,target=lang(locale);
 const utterance=new SpeechSynthesisUtterance(text);
 utterance.lang=target;
 utterance.rate=.95;
 utterance.onstart=()=>{if(token===epoch)onStart?.();};
 utterance.onend=()=>{if(token===epoch)done();};
 utterance.onerror=()=>{if(token===epoch)failed();};
 const start=()=>{
  if(token!==epoch)return;
  const chosen=choose(speechSynthesis.getVoices(),target);
  if(chosen){utterance.voice=chosen;utterance.lang=chosen.lang;}
  try{speechSynthesis.speak(utterance);}catch{if(token===epoch)failed();}
 };
 // Voice enumeration is asynchronous on Chromium and many Windows setups.
 // A browser default TTS voice can still speak when getVoices() is empty.
 if(speechSynthesis.getVoices().length){start();}
 else{
  let started=false;
  const ready=()=>{if(started||token!==epoch)return;started=true;speechSynthesis.removeEventListener?.('voiceschanged',ready);start();};
  speechSynthesis.addEventListener?.('voiceschanged',ready,{once:true});
  setTimeout(ready,700);
 }
 return true;
}
export function stopLocalSpeech(){++epoch;if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();}
