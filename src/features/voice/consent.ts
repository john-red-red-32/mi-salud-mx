export const consentKey='mi-salud-elevenlabs-fictional-v1';
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function audioConsent(storage?:StorageLike){let session=false;return {accepted(){try{return session||storage?.getItem(consentKey)==='accepted';}catch{return session;}},accept(){session=true;try{storage?.setItem(consentKey,'accepted');}catch{/* session only */}},revoke(){session=false;try{storage?.removeItem(consentKey);}catch{/* unavailable */}}};}
