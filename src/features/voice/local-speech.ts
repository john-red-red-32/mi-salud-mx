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
 // Chromium on desktop can drop long single utterances without an error.
 // Keep each local chunk short and speak them sequentially.
 const tokens=text.trim().match(/\S+\s*/g)||[];
 const chunks:string[]=[];let part='';
 for(const word of tokens){
  if(part.length+word.length>180&&part){chunks.push(part.trim());part='';}
  if(word.length>180){for(let i=0;i<word.length;i+=175){if(part){chunks.push(part.trim());part='';}chunks.push(word.slice(i,i+175));}}
  else part+=word;
 }
 if(part.trim())chunks.push(part.trim());
 if(!chunks.length)return false;
 let index=0;
 const speakNext=()=>{
  if(token!==epoch)return;
  if(index>=chunks.length){done();return;}
  const utterance=new SpeechSynthesisUtterance(chunks[index++]);
  utterance.lang=target;
  utterance.rate=.95;
  const chosen=choose(speechSynthesis.getVoices(),target);
  if(chosen){utterance.voice=chosen;utterance.lang=chosen.lang;}
  utterance.onstart=()=>{if(token===epoch&&index===1)onStart?.();};
  utterance.onend=()=>{if(token===epoch)speakNext();};
  utterance.onerror=()=>{if(token===epoch)failed();};
  try{speechSynthesis.speak(utterance);}catch{if(token===epoch)failed();}
 };
 if(speechSynthesis.getVoices().length)speakNext();
 else{
  let started=false;
  const ready=()=>{if(started)return;started=true;speechSynthesis.removeEventListener?.('voiceschanged',ready);if(token===epoch)speakNext();};
  speechSynthesis.addEventListener?.('voiceschanged',ready,{once:true});
  setTimeout(ready,700);
 }
 return true;
}
export function stopLocalSpeech(){++epoch;if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();}
