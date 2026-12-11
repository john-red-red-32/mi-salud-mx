// Per-tab activity marker; never clear the persistent patient conversation.
type StorageLike=Pick<Storage,'getItem'|'setItem'>;
export const voiceStartKey='mi-salud-voice-start-v2';
export const idleMs=15*60*1000;
export function sessionActive(storage?:StorageLike,now=Date.now()){try{const raw=storage?.getItem(voiceStartKey);if(!raw||!/^\d{13}$/.test(raw))return false;const elapsed=now-Number(raw);return elapsed>=0&&elapsed<idleMs;}catch{return false;}}
export function markSession(storage?:StorageLike,now=Date.now()){try{storage?.setItem(voiceStartKey,String(now));}catch{/* unavailable */}}
export function judgeVoiceHost(host:string){return host==='mi-salud-mx.pages.dev'||host==='feat-voice-final-activation.mi-salud-mx.pages.dev';}
