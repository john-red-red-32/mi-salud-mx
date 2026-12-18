// Per-tab activity marker; never clear the persistent patient conversation.
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
export const voiceStartKey='mi-salud-voice-start-v2';
export const idleMs=15*60*1000;
export function sessionActive(storage?:StorageLike,now=Date.now()){try{const raw=storage?.getItem(voiceStartKey);if(!raw||!/^\d{13}$/.test(raw))return false;const elapsed=now-Number(raw);return elapsed>=0&&elapsed<idleMs;}catch{return false;}}
export function markSession(storage?:StorageLike,now=Date.now()){try{storage?.setItem(voiceStartKey,String(now));}catch{/* unavailable */}}
export function judgeVoiceHost(host:string){return host==='cercavia.mx'||host==='www.cercavia.mx'||host==='mi-salud-mx.pages.dev'||host==='feat-voice-final-activation.mi-salud-mx.pages.dev';}

// Only the canonical host is authorised by the server for live ElevenLabs.
// An immutable Pages deployment URL is useful for visual QA, but it is not
// voice-enabled; switch its voice route to the canonical production host.
export function immutableVoiceRedirect(hostname:string,pathname:string,search:string,hash:string):string|null{
 if(!/^[a-f0-9]{8}\.mi-salud-mx\.pages\.dev$/.test(hostname)||!/^#\/voice(?:[/?]|$)/.test(hash))return null;
 return 'https://mi-salud-mx.pages.dev'+pathname+search+hash;
}
