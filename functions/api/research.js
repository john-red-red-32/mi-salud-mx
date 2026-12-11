const topics=Object.freeze({
 celiac:'(TITLE_ABS:"coeliac disease" OR TITLE_ABS:"celiac disease") AND (TITLE_ABS:gluten OR TITLE_ABS:therapy OR TITLE_ABS:treatment)',
 anemia:'(TITLE_ABS:anemia OR TITLE_ABS:anaemia) AND (TITLE_ABS:"iron deficiency" OR TITLE_ABS:hemoglobin)',
 anticoagulants:'(TITLE_ABS:anticoagulant OR TITLE_ABS:warfarin OR TITLE_ABS:anticoagulation) AND (TITLE_ABS:bleeding OR TITLE_ABS:safety OR TITLE_ABS:"adverse events")',
 hypertension:'TITLE_ABS:hypertension AND (TITLE_ABS:"blood pressure" OR TITLE_ABS:monitoring)',
 diabetes:'TITLE_ABS:"type 2 diabetes" AND (TITLE_ABS:treatment OR TITLE_ABS:monitoring)',
 migraine:'TITLE_ABS:migraine AND (TITLE_ABS:prevention OR TITLE_ABS:treatment)',
 cardio:'TITLE_ABS:"cardiovascular disease" AND TITLE_ABS:prevention',
 digestive:'(TITLE_ABS:"digestive disease" OR TITLE_ABS:gastrointestinal) AND TITLE_ABS:treatment',
 sleep:'(TITLE_ABS:"sleep disorders" OR TITLE_ABS:"sleep apnea") AND TITLE_ABS:monitoring',
 hormonal:'(TITLE_ABS:endocrine OR TITLE_ABS:hormonal) AND TITLE_ABS:treatment',
 autoimmune:'TITLE_ABS:"autoimmune disease" AND TITLE_ABS:treatment',
 mental:'TITLE_ABS:"mental health" AND TITLE_ABS:intervention',
 respiratory:'TITLE_ABS:"respiratory disease" AND TITLE_ABS:treatment',
 skin:'(TITLE_ABS:dermatology OR TITLE_ABS:"skin disease") AND TITLE_ABS:treatment'
});
const plain=(v,max=500)=>typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|apos|#39);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[x]).replace(/\s+/g,' ').trim().slice(0,max):'';
const arr=v=>Array.isArray(v)?v:[];
export function providerUrl(topic,now=new Date()){
 if(!Object.hasOwn(topics,topic))throw Error('unknown topic');
 const since=new Date(now);since.setUTCFullYear(since.getUTCFullYear()-2);
 const url=new URL('https://www.ebi.ac.uk/europepmc/webservices/rest/search');
 url.search=new URLSearchParams({query:topics[topic]+' AND FIRST_PDATE:['+since.toISOString().slice(0,10)+' TO '+now.toISOString().slice(0,10)+'] AND (PUB_TYPE:"systematic review" OR PUB_TYPE:"meta-analysis" OR PUB_TYPE:"clinical trial" OR PUB_TYPE:"randomized controlled trial" OR PUB_TYPE:"observational study" OR PUB_TYPE:"journal article") NOT PUB_TYPE:"retracted publication" NOT PUB_TYPE:"retraction of publication" NOT SRC:PPR',format:'json',resultType:'core',pageSize:'8',sort:'FIRST_PDATE_D desc'}).toString();
 return url;
}
export function normalizeRecords(payload,topic,now=new Date()){
 if(!Object.hasOwn(topics,topic)||!Array.isArray(payload?.resultList?.result))throw Error('invalid response');
 const items=[];const seen=new Set();
 for(const p of payload.resultList.result.slice(0,8)){
  if(!p||typeof p!=='object')continue;
  const types=arr(p.pubTypeList?.pubType).map(x=>plain(x,100)).filter(Boolean);
  const low=types.join(' ').toLowerCase();
  if(/retract|withdraw/.test(low)||p.isRetracted==='Y'||p.source==='PPR'||/preprint/.test(low))continue;
  const pmid=/^\d+$/.test(p.pmid??'')?String(p.pmid):undefined;
  const doi=typeof p.doi==='string'&&/^10\.\d{4,9}\/[\x21-\x7e]+$/.test(p.doi)&&p.doi.length<300?p.doi:undefined;
  const title=plain(p.title,600),journal=plain(p.journalTitle||p.journalInfo?.journal?.title,250),date=plain(p.firstPublicationDate,10);
  if(!title||!journal||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>now.toISOString().slice(0,10)||(!pmid&&!doi))continue;
  const keys=[pmid&&'p:'+pmid,doi&&'d:'+doi.toLowerCase()].filter(Boolean);if(keys.some(k=>seen.has(k)))continue;keys.forEach(k=>seen.add(k));
  const id=pmid?'pmid-'+pmid:'doi-'+doi.toLowerCase();
  const url=pmid?'https://pubmed.ncbi.nlm.nih.gov/'+pmid+'/':'https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/');
  const stage=/meta-analysis/.test(low)?'meta':/systematic review/.test(low)?'review':/phase iii|phase 3/.test(low)?'phase3':/phase ii|phase 2/.test(low)?'phase2':/phase i|phase 1/.test(low)?'phase1':/observational/.test(low)?'observational':/case report/.test(low)?'case':/guideline/.test(low)?'guideline':'unknown';
  const license=plain(p.license,100).toLowerCase();
  const abstract=/^(?:cc[ -]?by(?:[ -]?sa)?(?:[ -]?4\.0)?|cc0|public domain)$/.test(license)?plain(p.abstractText,8000):undefined;
  items.push({id,title,titleEs:title,source:journal,url,publishedAt:date,checkedAt:now.toISOString().slice(0,10),retrievedAt:now.toISOString().slice(0,10),mode:'live',verified:true,topicIds:[topic],stage,kind:'publication',intervention:'',authors:arr(p.authorList?.author).map(a=>plain(a?.fullName,120)).filter(Boolean).slice(0,40),doi,pmid,publicationTypes:types,openAccess:p.isOpenAccess==='Y',abstract:abstract||undefined,metadataOnly:true,findings:'No hay una explicación clínica verificada de esta publicación.',investigating:'Consulta el resumen en la fuente original.',relevance:'Publicación recuperada por el tema que sigues.',limitations:'Los metadatos no permiten establecer la eficacia ni la aplicabilidad clínica.',basis:'metadata',integrity:/correct|errat/.test(low)?'corrected':'unknown',peerReview:'unknown',regulatory:[]});
 }
 return items;
}
export async function retrieve(topic,fetcher=fetch,now=new Date()){
 const url=providerUrl(topic,now);
 const response=await fetcher(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8500),redirect:'manual'});
 if(!response.ok)throw Error('provider '+response.status);
 const raw=await response.text();if(raw.length>1500000)throw Error('oversized response');
 return {provider:'Europe PMC',topic,updatedAt:now.toISOString(),items:normalizeRecords(JSON.parse(raw),topic,now)};
}
export async function onRequestGet({request}){
 const url=new URL(request.url),topic=url.searchParams.get('topic')||'';
 if(!Object.hasOwn(topics,topic)||[...url.searchParams.keys()].length!==1)return new Response('Invalid topic',{status:400});
 const key=new Request(url.origin+'/api/research?topic='+encodeURIComponent(topic));let cache;
 try{cache=globalThis.caches?.default;const hit=await cache?.match(key);if(hit)return hit;}catch{/* optional edge cache */}
 try{const data=await retrieve(topic);const response=Response.json(data,{headers:{'Cache-Control':'public, max-age=43200','X-Content-Type-Options':'nosniff'}});try{await cache?.put(key,response.clone());}catch{/* cache unavailable */}return response;}
 catch{return Response.json({error:'provider-unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
