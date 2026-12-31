import {selected} from '../_middleware.js';
const lines=[["Mimo","Hola, Mariana. Soy Mimo. ¿Cómo te puedo ayudar hoy?"],["Mariana","Hola, Mimo. Últimamente me siento muy cansada, aunque duermo bastante. ¿Me puedes ayudar?"],["Mimo","Claro, Mariana. Siento que te hayas sentido así. En tus análisis ficticios, la hemoglobina bajó de 13.2 a 11.2 y la ferritina está baja. Estos cambios podrían estar relacionados con el cansancio, pero no nos dicen por sí solos cuál es la causa."],["Mariana","¿Y qué puedo hacer?"],["Mimo","Podemos preparar un resumen para tu médico y solicitar orientación en tu farmacia. Si te parece, te ayudo a organizar tus resultados y las preguntas para tu próxima consulta."],["Mimo","Hello, Mariana. I’m Mimo. How can I help today?"],["Mimo","Bonjour Mariana. Je suis Mimo. Comment puis-je vous aider aujourd’hui ?"]];
const connected=[["Mariana","Hola, Mimo. Últimamente me siento cansada, tengo náuseas y a veces me duele la cabeza. ¿Puedes revisar mis análisis y mis medicamentos?"],["Mimo","Claro, Mariana. Tu hemoglobina y ferritina han disminuido. Esto podría contribuir al cansancio. Las náuseas también están descritas entre los posibles efectos secundarios de la warfarina, pero no sabemos si esa es la causa. Por tus síntomas y resultados, contacta hoy a tu médico. También puedes consultar tus medicamentos con tu farmacia."],["Mariana","Gracias, Mimo. De hecho, ya compré aspirina para el dolor de cabeza. ¿La puedo tomar?"],["Mimo","Qué bueno que preguntaste. La aspirina junto con la warfarina aumenta el riesgo de sangrado. Tus antecedentes de úlcera también merecen atención. Consulta con tu médico o farmacéutico antes de tomar la aspirina. Si tienes heces negras, vómito con sangre o dolor de cabeza intenso y repentino, busca atención urgente. Aquí tienes el contacto de tu farmacia."]];
export async function onRequestPost({request,env}){
 const pharmacy=await selected(request,env);if(new URL(request.url).hostname!=='cercavia.mx'||!pharmacy||request.headers.get('Origin')!==new URL(request.url).origin)return new Response('Forbidden',{status:403});
 let i,version;try{const body=await request.json();i=body.index;version=body.version}catch{return new Response('Invalid',{status:400})}
 const scene=version==='connected-v1'?connected:lines;
 if(!Number.isInteger(i)||i<0||i>=scene.length)return new Response('Invalid',{status:400});
 const db=env.VOICE_QUOTA;if(!db)return new Response('Unavailable',{status:503});
 const spoken=scene===lines&&i===4?lines[i][1].replace('tu farmacia',String(pharmacy.name).slice(0,120)):scene[i][1];const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([pharmacy.id,spoken,env.MI_SALUD_VOICE_ID])))),b=>b.toString(16).padStart(2,'0')).join('');const key=scene===connected?'connected-v1-'+digest:i===4?'fatigue-pharmacy-v1-'+digest:'fatigue-v1-'+i;
 const read=()=>db.prepare('SELECT audio FROM demo_audio WHERE id=?').bind(key).first();
 const reply=audio=>new Response(typeof audio==='string'?Uint8Array.from(atob(audio),c=>c.charCodeAt(0)):new Uint8Array(audio),{headers:{'Content-Type':'audio/mpeg','Cache-Control':'private, max-age=86400'}});
 try{
 const hit=await read();if(hit?.audio)return reply(hit.audio);
 if(env.VOICE_ENABLED!=='true'||!env.ELEVENLABS_API_KEY)return new Response('Unavailable',{status:503});
 const lock=await db.prepare('INSERT INTO demo_audio(id,created) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET created=excluded.created WHERE audio IS NULL AND created<? RETURNING id').bind(key,Date.now(),Date.now()-120000).first();
 if(!lock)return new Response('Preparing',{status:409});
 const voice=scene[i][0]==='Mariana'?'Wuv1s5YTNCjL9mFJTqo4':env.MI_SALUD_VOICE_ID;
 try{
 if(!/^[a-zA-Z0-9_-]{8,100}$/.test(voice||''))throw Error('voice');
 const r=await fetch('https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(voice)+'?output_format=mp3_44100_128',{method:'POST',redirect:'manual',headers:{'xi-api-key':env.ELEVENLABS_API_KEY,'Content-Type':'application/json',Accept:'audio/mpeg'},body:JSON.stringify({text:spoken,model_id:'eleven_multilingual_v2',...(scene[i][0]==='Mimo'?{voice_settings:{stability:.55,similarity_boost:.75,style:.1}}:{})}),signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('provider-'+r.status);if(!r.headers.get('content-type')?.startsWith('audio/'))throw Error('provider-format');
 const audio=await r.arrayBuffer();if(!audio.byteLength||audio.byteLength>1500000)throw Error('size');
 const bytes=new Uint8Array(audio);let binary='';for(let j=0;j<bytes.length;j+=8192)binary+=String.fromCharCode(...bytes.subarray(j,j+8192));const encoded=btoa(binary);await db.prepare('UPDATE demo_audio SET audio=? WHERE id=?').bind(encoded,key).run();const saved=await read();if(saved?.audio!==encoded)throw Error('storage-verification');return reply(saved.audio);
 }catch(e){const reason=e instanceof Error?e.message:'';const status=/^provider-\d+$/.test(reason)?reason:'storage-or-audio';await db.prepare('DELETE FROM demo_audio WHERE id=? AND audio IS NULL').bind(key).run();return new Response(status,{status:502});}
 }catch{return new Response('Unavailable',{status:503});}
}
