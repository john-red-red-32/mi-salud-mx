export default {async scheduled(event,env,ctx){ctx.waitUntil(refresh(env));}};
async function refresh(env){
 const db=env.DB;const rows=await db.prepare("SELECT ingredient FROM medication_candidates WHERE checked_at<? ORDER BY checked_at LIMIT 10").bind(Date.now()-30*86400000).all();
 for(const {ingredient} of rows.results){try{
 const term=ingredient==='paracetamol'?'acetaminophen':ingredient==='glibenclamide'?'glyburide':ingredient==='cefalexin'?'cephalexin':ingredient;
 const u=new URL('https://api.fda.gov/drug/label.json');u.searchParams.set('search','openfda.generic_name:"'+term+'"');u.searchParams.set('limit','5');
 const res=await fetch(u,{signal:AbortSignal.timeout(8000)});if(!res.ok&&res.status!==404)continue;
 const body=res.ok?await res.json():{};const row=body.results?.find(x=>x.openfda?.generic_name?.some(n=>n.toLowerCase()===term)&&/^[a-f0-9-]{36}$/i.test(x.set_id||''));
 if(row){const payload=JSON.stringify(Object.fromEntries(['effective_time','indications_and_usage','adverse_reactions','warnings','boxed_warning','contraindications','drug_interactions','information_for_patients'].map(k=>[k,Array.isArray(row[k])?row[k].join('\n').slice(0,24000):''])));
 await db.prepare("INSERT INTO medication_reference(id,ingredient,source_url,jurisdiction,payload,review_status,checked_at) VALUES(?,?,?,?,?,'pending',?) ON CONFLICT(id) DO UPDATE SET review_status=CASE WHEN payload<>excluded.payload THEN 'changed' ELSE review_status END,payload=excluded.payload,checked_at=excluded.checked_at").bind(row.set_id,ingredient,'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+row.set_id,'US',payload,Date.now()).run();}
 await db.prepare("UPDATE medication_candidates SET status=?,checked_at=? WHERE ingredient=?").bind(row?'imported':'no_match',Date.now(),ingredient).run();
 }catch{/* retry on next scheduled run */}}
}