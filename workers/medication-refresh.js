import {refresh} from './reference.js'
import {DurableObject} from 'cloudflare:workers'
export class ReferenceClock extends DurableObject {
 async fetch(){
  const storage=this.ctx.storage
  if(!await storage.get('activeV4')){
   await storage.setAlarm(Date.now()+1000)
   await storage.put('activeV4',true)
  }
  return Response.json({scheduled:!!await storage.getAlarm()})
 }
 async alarm(){
  if(!await this.ctx.storage.get('activeV4'))return
  const db=this.env.DB
  await this.ctx.storage.setAlarm(Date.now()+3600000)
  await refresh(db)
  const next=await db.prepare("SELECT min(checked_at) AS oldest FROM medication_candidates").first()
  await this.ctx.storage.setAlarm(Math.max(Date.now()+1500,Math.min(Date.now()+86400000,next.oldest+30*86400000+1000)))
 }
}
export default {async fetch(request,env){
 if(request.method!=='GET'||new URL(request.url).pathname!=='/')return new Response(null,{status:404})
 return env.CLOCK.getByName('monthly-v4').fetch('https://clock/')
}}
