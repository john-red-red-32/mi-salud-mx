import type {Store} from '../../contracts.js';
import {publications} from './fixtures.js';
import {state,mutateState,validate,usable,dedupe,followed,type ResearchItem} from './service.js';
export const TTL=12*60*60*1000;
export function library(data:Store){const s=state(data);const live=Object.values(s.liveCache??{}).flatMap(v=>v.items);const byId=new Map<string,ResearchItem>();for(const p of [...publications,...live,...(s.livePapers??[])]){if(!validate(p)||!usable(p))continue;const prior=byId.get(p.id);if(prior){byId.set(p.id,{...prior,topicIds:[...new Set([...prior.topicIds,...p.topicIds])]});}else byId.set(p.id,p);}return dedupe([...byId.values()]);}
export function lastUpdate(data:Store){const s=state(data),ids=followed(data).map(i=>i.id),dates=ids.map(i=>s.liveCache?.[i]?.at);return dates.length&&dates.every(Boolean)?dates.sort()[0]:undefined;}
export function rememberPublication(data:Store,p:ResearchItem){if(!validate(p)||!usable(p)||p.mode!=='live')return;mutateState(data,s=>{s.livePapers=[...(s.livePapers??[]).filter(x=>x.id!==p.id),p].slice(-80);});}
export function cacheFresh(at:string|undefined,now=Date.now()){const age=now-Date.parse(at??'');return Number.isFinite(age)&&age>=0&&age<TTL;}
export async function refresh(data:Store,fetcher:typeof fetch=fetch,now=Date.now()){
 const ids=followed(data).map(i=>i.id).slice(0,14),s=state(data),cache=s.liveCache??{},updates:NonNullable<typeof s.liveCache>={},failed:string[]=[];
 // Sequential bounded requests; no patient data, no arbitrary query text.
 for(const id of ids){if(cacheFresh(cache[id]?.at,now))continue;try{const response=await fetcher('/api/research?topic='+encodeURIComponent(id),{signal:AbortSignal.timeout(11000)});if(!response.ok)throw Error('unavailable');const v=await response.json() as {provider?:string;topic?:string;updatedAt?:string;items?:ResearchItem[]};if(v.provider!=='Europe PMC'||v.topic!==id||typeof v.updatedAt!=='string'||!cacheFresh(v.updatedAt,now+60000)||!Array.isArray(v.items)||v.items.length>8||!v.items.every(p=>validate(p)&&usable(p)&&p.mode==='live'&&p.metadataOnly===true&&p.topicIds.length===1&&p.topicIds[0]===id))throw Error('invalid metadata');updates[id]={at:v.updatedAt,items:dedupe(v.items)};}catch{failed.push(id);}}
 return {updates,failed};
}
export function applyRefresh(data:Store,updates:NonNullable<ReturnType<typeof state>['liveCache']>){mutateState(data,s=>{s.liveCache={...s.liveCache,...updates};});}
