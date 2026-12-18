export const consentKey='mi-salud-elevenlabs-fictional-v1';
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function audioConsent(storage?:StorageLike,key=consentKey){let session=false;return {accepted(){try{return session||storage?.getItem(key)==='accepted';}catch{return session;}},accept(){session=true;try{storage?.setItem(key,'accepted');}catch{/* session only */}},revoke(){session=false;try{storage?.removeItem(key);}catch{/* unavailable */}}};}
