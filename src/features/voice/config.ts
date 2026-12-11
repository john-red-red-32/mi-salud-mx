import type {SpeechClient} from './speech.js';
import type {Store} from '../../contracts.js';
import {createElevenLabsProvider,type Provider,type SDK} from './elevenlabs.js';
import type {Entry,Services} from './engine.js';
import type {Language} from './presentation.js';
import type {Manifest} from './dialogue.js';
import {validateManifest} from './dialogue.js';
export type VoiceConfig={speech?:SpeechClient;locale?:()=>Language;translate?:(source:string,locale:Language)=>string;terms?:()=>void;provider?:Provider;services?:(data:Store,entry:Entry)=>Services;demoServices?:(data:Store)=>Services|Promise<Services>;avatarUrl?:string;manifest?:()=>Promise<Manifest>};
let current:VoiceConfig={};
export function configureVoiceExperience(config:VoiceConfig){current={...current,...config};}
export function voiceConfig(){return current;}
export function configuredProvider():Provider{
 if(current.provider)return current.provider;
 // No public agent or key. Only a same-origin protected, quota-limited token service may enable live.
 return {async start(entry,services,events,consent){
  if(!consent)throw Error('No autorizado');
  const path='/assets/voice/elevenlabs-sdk.js';
  const response=await fetch('/api/voice/token',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({entry,locale:current.locale?.()||document.documentElement.lang||'es-MX'})});
  if(!response.ok)throw Error('Servicio no disponible');
  const data=await response.json() as {token?:unknown};if(typeof data.token!=='string'||!data.token.trim())throw Error('Servicio no disponible');
  const module=await import(path) as {Conversation?:SDK};
  if(!module.Conversation?.startSession)throw Error('Servicio no disponible');
  return createElevenLabsProvider(module.Conversation,async()=>data.token as string).start(entry,services,events,true);
 }};
}
export async function loadManifest():Promise<Manifest>{
 if(current.manifest)return validateManifest(await current.manifest());
 const r=await fetch('/assets/voice/medication.json',{cache:'no-cache'});if(!r.ok)throw Error('Grabación no disponible');return validateManifest(await r.json());
}
