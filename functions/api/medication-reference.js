import {selected} from '../_middleware.js'
import {lookup} from '../../workers/reference.js'
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin||!await selected(request,env))return new Response('Forbidden',{status:403})
 const {ingredient}=(await request.json().catch(()=>null))||{}
 if(typeof ingredient!=='string'||!/^[a-z][a-z -]{1,79}$/.test(ingredient))return new Response('Invalid',{status:400})
 try{
  const answer=await lookup(env.VOICE_QUOTA,ingredient)
  return Response.json(answer,{headers:{'Cache-Control':'no-store'}})
 }catch{return new Response('Unavailable',{status:503})}
}
