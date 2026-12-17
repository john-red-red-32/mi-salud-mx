import {selected} from '../_middleware.js';
export async function onRequestPost({request,env}){
 const origin=new URL(request.url).origin;
 if(request.headers.get('Origin')!==origin||!await selected(request,env))return new Response('Forbidden',{status:403});
 let ingredient;try{ingredient=(await request.json()).ingredient;}catch{return new Response('Invalid',{status:400});}
 if(typeof ingredient!=='string'||!/^[a-zA-Z][a-zA-Z -]{1,79}$/.test(ingredient))return new Response('Invalid',{status:400});
 ingredient=ingredient.trim().toLowerCase();
 const db=env.VOICE_QUOTA;if(!db)return new Response('Unavailable',{status:503});
 const json=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}});
 try{
 const hit=await db.prepare("SELECT source_url,jurisdiction,review_status,checked_at FROM medication_reference WHERE ingredient=? AND checked_at>? ORDER BY checked_at DESC LIMIT 1").bind(ingredient,Date.now()-30*86400000).first();
 if(hit)return json({found:true,...hit,external:false});
 const u=new URL('https://api.fda.gov/drug/label.json');u.searchParams.set('search','openfda.generic_name:"'+ingredient+'"');u.searchParams.set('limit','5');
 const res=await fetch(u,{signal:AbortSignal.timeout(8000),redirect:'error'});if(res.status===404)return json({found:false,external:true});if(!res.ok)return new Response('Unavailable',{status:503});
 const body=await res.json();const row=body.results?.find(x=>x.openfda?.generic_name?.some(n=>n.toLowerCase()===ingredient)&&/^[a-f0-9-]{36}$/i.test(x.set_id||''));if(!row)return json({found:false,external:true});
 const source='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+row.set_id;
 const payload=JSON.stringify(Object.fromEntries(['effective_time','indications_and_usage','adverse_reactions','warnings','boxed_warning','contraindications','drug_interactions','information_for_patients'].map(k=>[k,Array.isArray(row[k])?row[k].join('\n').slice(0,24000):''])));
 await db.prepare("INSERT INTO medication_reference(id,ingredient,source_url,jurisdiction,payload,review_status,checked_at) VALUES(?,?,?,?,?,'pending',?) ON CONFLICT(id) DO UPDATE SET review_status=CASE WHEN payload<>excluded.payload THEN 'changed' ELSE review_status END,payload=excluded.payload,checked_at=excluded.checked_at").bind(row.set_id,ingredient,source,'US',payload,Date.now()).run();
 return json({found:true,source_url:source,jurisdiction:'US',review_status:'pending',external:true});
 }catch{return new Response('Unavailable',{status:503});}
}
