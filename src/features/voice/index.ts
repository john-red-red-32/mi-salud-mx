import type {FeatureView} from '../shared.js';
import {el,button,card} from '../../ui.js';
import {makeDemoServices,respond,noData,type Entry,type Services,type Pending,type Card} from './engine.js';
import type {Provider,Session,State} from './elevenlabs.js';
import {atTime,demoCards,script,type Manifest,type Reveal,type Role} from './dialogue.js';
import {configuredProvider,loadManifest,voiceConfig} from './config.js';
export {configureVoiceExperience} from './config.js';
type Options={entry?:Entry;services?:Services;provider?:Provider;avatarUrl?:string};
type Mode='idle'|'live'|'text'|'demo'|'loading';
const labels:Record<State,string>={idle:'Aquí estoy para ti',connecting:'Conectando…',listening:'Te escucho',speaking:'Mi Salud está hablando',thinking:'Revisando tu información…',ended:'Conversación finalizada',error:'No pudimos iniciar la llamada'};
const time=(v:number)=>String(Math.floor(Math.max(0,v)/60)).padStart(2,'0')+':'+String(Math.floor(Math.max(0,v)%60)).padStart(2,'0');
export function createVoiceView(options:Options={}):FeatureView{return ctx=>{
 const cfg=voiceConfig(),entry=options.entry||{kind:'dashboard'};
 const services=options.services||cfg.services?.(ctx.data,entry)||(options.entry?{read:()=>noData()}:makeDemoServices(ctx.data,'general'));
 const root=el('section','msv');root.setAttribute('aria-label','Asistente de Mi Salud');
 const css=el('link');css.rel='stylesheet';css.href='/assets/voice/experience.css';root.append(css);
 const hero=el('div','msv-hero'),orb=el('div','msv-orb','✳');orb.setAttribute('aria-hidden','true');
 const status=el('p','msv-status',labels.idle);status.setAttribute('role','status');const timer=el('span','msv-time','00:00');
 hero.append(el('p','msv-kicker','TU ASISTENTE PERSONAL'),orb,el('h2','','Hola, '+ctx.data.patient.name+'.'),status,timer);
 const transcript=el('div','msv-transcript');transcript.setAttribute('role','log');transcript.setAttribute('aria-live','polite');
 const cards=el('div','msv-cards');
 const form=el('form','msv-input');const input=el('input');input.placeholder='Escribe tu pregunta…';input.setAttribute('aria-label','Tu pregunta');input.maxLength=500;const send=el('button','button','Enviar');send.type='submit';form.append(input,send);
 const notice=el('p','msv-notice','Solo datos ficticios. Al iniciar, ElevenLabs procesa el audio de tu conversación.');
 const feedback=el('p','msv-notice');feedback.setAttribute('role','status');
 const main=el('div','msv-actions'),controls=el('div','msv-controls'),suggestions=el('div','msv-suggestions');
 const audio=el('audio');audio.preload='metadata';
 const progress=el('progress','msv-progress');progress.max=1;progress.value=0;progress.setAttribute('aria-label','Progreso de la demostración');
 const duration=el('span','msv-time','00:00 / 00:00'),playback=el('div','msv-playback');
 let mode:Mode='idle',state:State='idle',session:Session|undefined,epoch=0,muted=false,pending:Pending=null,clock:number|undefined,manifest:Manifest|undefined,visuals:Record<Reveal,Card>|null=null,frame=0,previous='',mounted=false,disposed=false;
 const start=button('Empezar conversación',()=>void begin()),listen=button('Escuchar una demostración',()=>void demo(),'button secondary');main.append(start,listen);
 const fallback=button('Continuar por escrito',()=>void textMode(),'text-button'),mute=button('Silenciar micrófono',()=>{if(!session)return;try{session.mute(!muted);muted=!muted;mute.textContent=muted?'Activar micrófono':'Silenciar micrófono';mute.setAttribute('aria-pressed',String(muted));}catch{void fail('No pudimos cambiar el micrófono.');}},'button secondary'),end=button('Terminar conversación',()=>void stop(),'button secondary');
 const back=button('Volver al inicio',()=>void stop(true),'text-button');
 const pause=button('Pausar',()=>{if(audio.paused){void audio.play().catch(()=>void fail('No pudimos reproducir la grabación.'));}else audio.pause();},'button secondary');
 const restart=button('Reiniciar',()=>{audio.currentTime=0;sync();void audio.play().catch(()=>void fail('No pudimos reproducir la grabación.'));},'button secondary');
 playback.append(progress,duration,el('div','msv-controls',pause,restart,back));controls.append(mute,end);
 function render(){const idle=mode==='idle';main.hidden=!idle;notice.hidden=!idle;timer.hidden=idle||mode==='demo';form.hidden=!(mode==='text'||(mode==='live'&&!!session));controls.hidden=!(mode==='live'||mode==='text'||mode==='loading');mute.hidden=mode!=='live'||!session;playback.hidden=mode!=='demo';suggestions.hidden=mode!=='text';fallback.hidden=!(idle&&state==='error');transcript.hidden=idle&&!transcript.childElementCount;cards.hidden=!cards.childElementCount;orb.dataset.state=state;root.dataset.mode=mode;status.textContent=mode==='demo'?(audio.ended?'Demostración finalizada':audio.paused?'Demostración en pausa':state==='speaking'?'Mi Salud está hablando':state==='listening'?'Mariana está hablando':'Escuchando la demostración'):mode==='text'?'Conversación por escrito':labels[state];}
 function avatar(role:Role){const n=el('span','msv-avatar',role==='agent'?'✳':'M');n.setAttribute('aria-hidden','true');const url=options.avatarUrl||cfg.avatarUrl;if(role==='user'&&url&&/^\/(?!\/)[a-zA-Z0-9_./-]+$/.test(url)){const img=el('img');img.alt='';img.src=url;img.onerror=()=>img.remove();n.append(img);}return n;}
 function message(role:Role,text:string){const row=el('div','msv-message '+role,avatar(role),el('div','msv-bubble',el('strong','',role==='user'?ctx.data.patient.name:'Mi Salud'),el('p','',text)));transcript.append(row);transcript.scrollTop=transcript.scrollHeight;return row;}
 function showCard(c:Card){const body=el('p','',c.body);body.style.whiteSpace='pre-wrap';const n=card(el('h3','',c.title),body,c.source?el('p','muted',c.source):null);const copy=button('Copiar',()=>{void navigator.clipboard?.writeText(c.body).catch(()=>{});},'text-button');n.append(copy);if(c.url&&/^https:\/\//.test(c.url)){const link=el('a','','Consultar referencia original');link.href=c.url;link.target='_blank';link.rel='noopener noreferrer';n.append(link);}cards.append(n);}
 function clear(){transcript.replaceChildren();cards.replaceChildren();feedback.textContent='';pending=null;previous='';timer.textContent='00:00';input.value='';}
 function stateTo(s:State){state=s;render();}
 function startClock(){const start=Date.now();clock=window.setInterval(()=>timer.textContent=time((Date.now()-start)/1000),250);}
 async function stop(reset=false){++epoch;if(clock!==undefined){clearInterval(clock);clock=undefined;}cancelAnimationFrame(frame);audio.pause();audio.removeAttribute('src');audio.load();manifest=undefined;visuals=null;const old=session;session=undefined;muted=false;mute.textContent='Silenciar micrófono';mute.setAttribute('aria-pressed','false');mode='idle';state=reset?'idle':'ended';if(reset)clear();render();if(old)try{await old.end();}catch{/* disconnected */}}
 async function fail(text:string){await stop();state='error';feedback.textContent=text;render();}
 async function begin(){if(mode!=='idle'||disposed)return;clear();mode='live';stateTo('connecting');const attempt=++epoch;
 try{const provider=options.provider||configuredProvider();const connected=await provider.start(entry,services,{state:s=>{if(attempt===epoch)stateTo(s);},message:(r,t)=>{if(attempt===epoch){message(r,t);render();}},card:c=>{if(attempt===epoch){showCard(c);render();}},error:()=>{if(attempt===epoch)void fail('Se perdió la conexión. Puedes seguir por escrito.');}},true);
 if(attempt!==epoch){await connected.end();return;}session=connected;startClock();if(state==='connecting')stateTo('listening');else render();
 }catch{if(attempt===epoch)void fail('No pudimos iniciar la conversación. Revisa el permiso del micrófono o continúa por escrito.');}}
 async function textMode(){await stop(true);if(disposed)return;mode='text';state='idle';message('agent',entry.kind==='safety'?'Hola, Mariana. Podemos revisar esta alerta. ¿Qué te gustaría saber?':'Hola, Mariana. ¿Cómo te puedo ayudar hoy?');suggestions.replaceChildren();
 const questions=entry.kind==='safety'?['¿Por qué me salió esta alerta?','Sí, por favor']:['Últimamente me siento muy cansada, aunque duermo bastante.','Sí, por favor','¿Qué medicamentos tengo registrados?','¿Cuándo es mi próxima cita?'];for(const q of questions)suggestions.append(button(q,()=>submit(q),'button secondary'));startClock();render();}
 function submit(text:string){if(!text.trim())return;input.value='';if(mode==='live'&&session){try{session.send(text);}catch{void fail('Se perdió la conexión.');}return;}if(mode!=='text')return;message('user',text);const answer=respond(text,entry,services,pending);pending=answer.pending;message('agent',answer.text);if(answer.card)showCard(answer.card);render();}
 form.addEventListener('submit',e=>{e.preventDefault();submit(input.value.trim());});
 function sync(){if(!manifest||mode!=='demo')return;const t=audio.currentTime,v=atTime(manifest,t);progress.value=Math.min(1,t/manifest.duration);duration.textContent=time(t)+' / '+time(manifest.duration);const speaking=audio.paused||audio.ended?null:v.speaking;const key=JSON.stringify([v.visible,v.reveals,speaking]);if(key!==previous){previous=key;transcript.replaceChildren();cards.replaceChildren();for(const i of v.visible){const turn=script[i],row=message(turn.role,turn.text);if(i===speaking)row.classList.add('speaking');}for(const k of v.reveals)if(visuals)showCard(visuals[k]);}state=speaking!==null&&script[speaking].role==='agent'?'speaking':speaking!==null?'listening':'idle';pause.textContent=audio.paused?'Reproducir':'Pausar';render();}
 function tick(){sync();if(mode==='demo'&&!audio.paused&&!audio.ended)frame=requestAnimationFrame(tick);}
 audio.addEventListener('play',()=>{cancelAnimationFrame(frame);tick();});for(const name of ['pause','timeupdate','ended','seeked'])audio.addEventListener(name,sync);
 audio.addEventListener('error',()=>{if(mode==='demo'||mode==='loading')void fail('La grabación no está disponible por ahora.');});
 async function demo(){if(mode!=='idle'||disposed)return;clear();mode='loading';stateTo('connecting');const attempt=++epoch;
 try{const m=await loadManifest();if(attempt!==epoch)return;
 // The release must supply the canonical safety service. No prerecorded clinical claim without verified data.
 const svc=cfg.demoServices?await cfg.demoServices(ctx.data):undefined;if(attempt!==epoch)return;if(!svc)throw Error('No hay evidencia disponible');const vc=demoCards(ctx.data,svc);if(!vc)throw Error('No hay evidencia disponible');
 manifest=m;visuals=vc;audio.src=m.audio;await new Promise<void>((resolve,reject)=>{const timeout=window.setTimeout(()=>reject(Error('audio timeout')),10000);audio.addEventListener('loadedmetadata',()=>{clearTimeout(timeout);resolve();},{once:true});audio.addEventListener('error',()=>{clearTimeout(timeout);reject(Error('audio'));},{once:true});audio.load();});if(attempt!==epoch)return;
 if(!Number.isFinite(audio.duration)||Math.abs(audio.duration-m.duration)>.15)throw Error('audio duration');
 mode='demo';feedback.textContent='Ejemplo pregrabado · paciente ficticia · no es una llamada en vivo.';sync();try{await audio.play();}catch(e){if(e instanceof DOMException&&e.name==='NotAllowedError'){feedback.textContent='Ejemplo pregrabado · paciente ficticia. Pulsa Reproducir para escuchar.';render();}else throw e;}
 }catch{if(attempt===epoch)void fail('La demostración de audio aún no está disponible. Puedes conversar por escrito.');}}
 root.append(hero,main,notice,feedback,fallback,transcript,cards,playback,controls,suggestions,form,audio);
 const observer=new MutationObserver(()=>{if(root.isConnected)mounted=true;else if(mounted){disposed=true;observer.disconnect();void stop(true);}});observer.observe(document.body,{childList:true,subtree:true});render();return root;
};}
export const view=createVoiceView();
