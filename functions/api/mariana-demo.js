import {selected} from '../_middleware.js';
const lines=['Hola, Mimo. Últimamente me siento muy cansada, aunque duermo bastante. ¿Me puedes ayudar?','¿Y qué puedo hacer?'];
export async function onRequestPost({request,env}) {
 if(!await selected(request,env)||request.headers.get('Origin')!==new URL(request.url).origin)return new Response('No autorizado',{status:403});
 if(env.VOICE_ENABLED!=='true'||!env.ELEVENLABS_API_KEY)return new Response('Audio no disponible',{status:503});
 let index;try{index=(await request.json()).index}catch{return new Response('Solicitud inválida',{status:400})}
 if(index!==0&&index!==1)return new Response('Solicitud inválida',{status:400});
 const r=await fetch('https://api.elevenlabs.io/v1/text-to-speech/Wuv1s5YTNCjL9mFJTqo4',{method:'POST',headers:{'xi-api-key':env.ELEVENLABS_API_KEY,'Content-Type':'application/json',Accept:'audio/mpeg'},body:JSON.stringify({text:lines[index],model_id:'eleven_multilingual_v2'})});
 if(!r.ok)return new Response('Audio no disponible',{status:502});
 return new Response(r.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'private, no-store'}});
}
