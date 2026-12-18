const month=30*86400000
const forms=['hydrochloride','sodium','potassium','calcium','besylate','sulfate','maleate','succinate','tartrate','fumarate','phosphate','citrate','mesylate','hyclate','monohydrate','dihydrate','trihydrate','bisulfate','acetate','carbonate','bromide','propionate','dipropionate','valerate','furoate','tromethamine','trometamol','etexilate','etexilate mesylate','axetil','mofetil','nitrate','dihydrochloride','phosphate hemihydrate']
const terms={paracetamol:'acetaminophen',glibenclamide:'glyburide',cefalexin:'cephalexin'}
export async function lookup(db,ingredient,fetcher=fetch){
 const now=Date.now()
 const candidate=await db.prepare('SELECT * FROM medication_candidates WHERE ingredient=?').bind(ingredient).first()
 if(!candidate)return {found:false,external:false}
 const old=await db.prepare('SELECT * FROM medication_reference WHERE ingredient=? ORDER BY checked_at DESC LIMIT 1').bind(ingredient).first()
 if(old?.checked_at>now-month)return {...old,payload:JSON.parse(old.payload),found:true,external:false}
 if(candidate.status==='no_match'&&candidate.checked_at>now-month)return {found:false,external:false}
 const term=terms[ingredient]||ingredient
 const url=new URL('https://api.fda.gov/drug/label.json')
 url.searchParams.set('search','openfda.generic_name:"'+term+'"')
 url.searchParams.set('limit','3')
 url.searchParams.set('sort','effective_time:desc')
 async function search(){
 const response=await fetcher(url,{signal:AbortSignal.timeout(10000),redirect:'manual'})
 if(!response.ok&&response.status!==404)throw Error('provider'+response.status)
 const data=await response.json()
 if(!Array.isArray(data.results)&&data.error?.code!=='NOT_FOUND')throw Error('format')
 return (data.results||[]).filter(r=>{
  const names=r.openfda?.generic_name
  if(names?.length!==1||r.openfda.substance_name?.length>1)return false
  const name=names[0].toLowerCase()
  return (name===term||name.startsWith(term+' ')&&forms.includes(name.slice(term.length+1)))&&
   /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r.set_id)&&
   (r.adverse_reactions||r.warnings||r.warnings_and_cautions||r.boxed_warning||r.contraindications)
 })
 }
 let rows=await search()
 if(!rows.length){
  const specific={amlodipine:'besylate',bisoprolol:'fumarate',clopidogrel:'bisulfate',dabigatran:'etexilate mesylate',cefuroxime:'axetil',fosfomycin:'tromethamine',miconazole:'nitrate',levocetirizine:'dihydrochloride',chlorpheniramine:'maleate',fluticasone:'propionate',beclomethasone:'dipropionate',ipratropium:'bromide',betamethasone:'valerate',mometasone:'furoate',lithium:'carbonate',codeine:'phosphate',ketorolac:'tromethamine',mycophenolate:'mofetil',pramipexole:'dihydrochloride'}
  const exact=[term,...[specific[term],...forms.slice(0,14)].filter(Boolean).map(s=>term+' '+s)]
  url.searchParams.set('search',exact.map(s=>'openfda.generic_name.exact:"'+s.toUpperCase()+'"').join(' OR '))
  url.searchParams.set('limit','2')
  await new Promise(resolve=>setTimeout(resolve,350))
  rows=await search()
 }
 const row=rows.find(r=>r.set_id===old?.id)||rows.find(r=>r.adverse_reactions&&r.drug_interactions)||rows[0]
 const mark=status=>db.prepare('UPDATE medication_candidates SET status=?,checked_at=? WHERE ingredient=?').bind(status,now,ingredient)
 if(!row){await mark('no_match').run();return {found:false,external:true}}
 const payload={name:row.openfda.generic_name[0],route:row.openfda.route||[],brand:row.openfda.brand_name||[],effective_time:row.effective_time}
 for(const key of 'indications_and_usage purpose adverse_reactions warnings warnings_and_cautions boxed_warning precautions contraindications drug_interactions information_for_patients patient_medication_information stop_use do_not_use ask_doctor'.split(' ')){
  const section=row[key]?.join(' ').replace(/\s+/g,' ').trim()
  if(section)payload[key]=section
 }
 const raw=JSON.stringify(payload)
 const review_status=!old?'pending':old.id!==row.set_id||old.payload!==raw?'changed':old.review_status
 const source_url='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+row.set_id
 await db.batch([db.prepare("INSERT INTO medication_reference(id,ingredient,source_url,jurisdiction,payload,review_status,checked_at) VALUES(?,?,?,'US',?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,review_status=CASE WHEN payload<>excluded.payload THEN 'changed' ELSE review_status END,checked_at=excluded.checked_at").bind(row.set_id,ingredient,source_url,raw,review_status,now),mark('imported')])
 return {found:true,external:true,payload,source_url,review_status,jurisdiction:'US',checked_at:now}
}
export async function refresh(db){
 const rows=await db.prepare("SELECT ingredient FROM medication_candidates WHERE checked_at<? ORDER BY checked_at,ingredient LIMIT 10").bind(Date.now()-month).all()
 for(const {ingredient} of rows.results){
  try{await lookup(db,ingredient)}
  catch(e){const reason=/^provider\d+$/.test(e.message)?e.message:e.message.includes('D1')?'db':e.name;await db.prepare("UPDATE medication_candidates SET status=?, checked_at=? WHERE ingredient=?").bind('retry_'+reason,Date.now()-month+3600000,ingredient).run()}
  await new Promise(resolve=>setTimeout(resolve,550))
 }
}
