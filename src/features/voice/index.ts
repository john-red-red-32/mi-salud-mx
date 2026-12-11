import {openConsultation} from '../consultation/view.js';
import {taskPrompt} from '../consultation/workflow.js';
import {currentLocale,translate,originalPrompt} from '../../i18n.js';
import {lineIcon} from '../../design.js';
import {takeResearchVoiceEntry} from '../research/index.js';
import {integratedVoiceServices} from './runtime.js';
import type {FeatureView} from '../shared.js';
import {el,button,card} from '../../ui.js';
import {respond,noData,type Entry,type Services,type Pending,type Card} from './engine.js';
import type {Provider,Session,State} from './elevenlabs.js';
type Scenario='safety'|'fatigue'|'general';
type Options={entry?:Entry;services?:Services;provider?:Provider};
const labels:Record<State,string>={idle:'Lista para conversar',connecting:'Conectando…',listening:'Escuchando',speaking:'Hablando',thinking:'Consultando información…',ended:'Conversación finalizada',error:'No se pudo conectar'};
export function createVoiceView(options:Options={}):FeatureView{return ctx=>{
 const root=el('section','card mi-voice-card');root.dataset.category='voice';root.setAttribute('aria-label','Asistente de Mi Salud');
 const title=el('h2','','Habla con Mi Salud'),sub=el('p','muted','Tu información, en una conversación.');
 const mode=el('select'),demoOption=el('option','','Demostración escrita'),liveOption=el('option','','ElevenLabs · voz en vivo');demoOption.value='demo';liveOption.value='live';mode.append(demoOption,liveOption);
 const scenario=el('select');for(const [value,label] of [['general','Conversación general'],['safety','A · Alerta de medicamento'],['fatigue','B · Cansancio y sueño']]){const o=el('option','',label);o.value=value;scenario.append(o);}
 if(options.entry?.kind==='safety')scenario.value='safety';else if(options.entry?.kind==='insight')scenario.value='fatigue';
 const disclosure=el('p','muted','Simulación con datos ficticios. No se usa el micrófono ni se envía información a ElevenLabs.');
 const consent=el('input');consent.type='checkbox';const consentLabel=el('label','field',consent,'Acepto que ElevenLabs procese el audio y el contexto ficticio de esta conversación.');consentLabel.hidden=true;
 const speech=el('input');speech.type='checkbox';const speechLabel=el('label','field',speech,'Leer respuestas con una voz local del navegador (si está disponible).');
 const hero=el('div','mi-voice-hero');
 const orb=el('div','mi-voice-orb',lineIcon('voice'));orb.setAttribute('aria-hidden','true');
 const status=el('p','','Lista para conversar');status.setAttribute('role','status');const timer=el('p','muted','00:00');hero.append(orb,status,timer);
 const transcript=el('div');transcript.setAttribute('role','log');transcript.setAttribute('aria-live','polite');transcript.style.cssText='display:grid;gap:10px;max-height:360px;overflow:auto;padding:8px 0;';
 const subtitles=el('input');subtitles.type='checkbox';subtitles.checked=true;const subtitlesLabel=el('label','field',subtitles,'Mostrar conversación');
 subtitles.addEventListener('change',()=>{transcript.hidden=!subtitles.checked;transcript.style.display=subtitles.checked?'grid':'none';});
 const cards=el('div');cards.style.cssText='display:grid;gap:10px;';
 const form=el('form');form.style.cssText='display:flex;gap:8px;flex-wrap:wrap;';const input=el('input');input.placeholder='Escribe tu pregunta…';input.setAttribute('aria-label','Tu pregunta');input.maxLength=500;input.style.flex='1';const send=el('button','button','Enviar');send.type='submit';form.append(input,send);
 const suggestions=el('div');suggestions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;';
 let state:State='idle',active=false,starting=false,session:Session|undefined,muted=false,pending:Pending=null,started=0,clock:number|undefined,epoch=0,spoken:SpeechSynthesisUtterance|undefined,entry:Entry=options.entry||{kind:'dashboard'},services:Services=options.services||integratedVoiceServices(ctx.data);
 const control=el('div');control.style.cssText='display:flex;justify-content:center;gap:8px;flex-wrap:wrap;';
 const start=button('Iniciar conversación',()=>{void begin();}),end=button('Terminar',()=>{void finish();},'button secondary'),mute=button('Silenciar micrófono',()=>{if(!session)return;try{session.mute(!muted);muted=!muted;mute.textContent=muted?'Activar micrófono':'Silenciar micrófono';}catch{setState('error');}},'button secondary');
 const reset=button('Borrar conversación',()=>{void resetSession();},'button secondary');control.append(start,mute,end,reset);
 function setState(next:State){state=next;status.textContent=mode.value==='demo'?(next==='speaking'?'Leyendo respuesta · voz local':next==='listening'?'Lista para tu mensaje · simulación':next==='thinking'?'Consultando datos de demostración…':labels[next]):labels[next];orb.style.transform=next==='speaking'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?'scale(1.10)':'scale(1)';refresh();}
 function refresh(){start.disabled=active||starting;end.disabled=!active&&!starting;mute.disabled=!active||!session;send.disabled=!active;input.disabled=!active;mode.disabled=active||starting;scenario.disabled=active||starting||mode.value==='live'||!!options.entry;start.textContent=state==='error'?'Volver a intentar':'Iniciar conversación';suggestions.querySelectorAll('button').forEach(b=>b.disabled=!active||mode.value!=='demo');}
 function message(role:'user'|'agent',text:string){const bubble=el('div','mi-voice-message',el('strong','',role==='user'?'Tú':'Mi Salud'),el('p','',text));bubble.dataset.role=role;if(role==='user')bubble.querySelector('p')?.setAttribute('data-i18n-original','true');transcript.append(bubble);transcript.scrollTop=transcript.scrollHeight;}
 function showCard(c:Card){const body=el('p','',c.body);body.style.whiteSpace='pre-wrap';const feedback=el('p','muted');const copy=button('Copiar',()=>{if(!navigator.clipboard){feedback.textContent='Selecciona el texto para copiarlo.';return;}void navigator.clipboard.writeText(c.body).then(()=>feedback.textContent='Copiado.').catch(()=>feedback.textContent='Selecciona el texto para copiarlo.');},'button secondary');const n=card(el('h3','',c.title),body,c.source?el('p','muted',c.source):null,copy,feedback);if(c.url&&/^https:\/\//.test(c.url)){const link=el('a','','Consultar referencia original');link.href=c.url;link.target='_blank';link.rel='noopener noreferrer';n.append(link);}cards.append(n);}
 function cancelSpeech(){if(spoken){spoken.onend=null;spoken.onerror=null;spoken.onstart=null;window.speechSynthesis?.cancel();spoken=undefined;}}
 function speak(text:string){cancelSpeech();if(!speech.checked||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;const locale=currentLocale();const rendered=translate(text,locale);if(locale!=='es-MX'&&rendered===text){status.textContent='No hay una voz local disponible para este idioma. Puedes seguir leyendo.';return;}const local=window.speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith(locale.slice(0,2)));const voice=local.find(v=>v.lang.toLowerCase()===locale.toLowerCase())||local[0];if(!voice){status.textContent='No hay una voz local disponible para este idioma. Puedes seguir leyendo.';return;}const u=new SpeechSynthesisUtterance(rendered);u.voice=voice;u.lang=voice.lang;spoken=u;u.onstart=()=>{if(spoken===u&&active)setState('speaking');};u.onend=u.onerror=()=>{if(spoken===u){spoken=undefined;if(active)setState('listening');}};window.speechSynthesis.speak(u);}
 function stopClock(){if(clock!==undefined){window.clearInterval(clock);clock=undefined;}}
 function startClock(){started=Date.now();timer.textContent='00:00';stopClock();clock=window.setInterval(()=>{const s=Math.floor((Date.now()-started)/1000);timer.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');},250);}
 function selectEntry(){const s=scenario.value as Scenario;entry=options.entry||(s==='safety'?{kind:'safety',id:'MS-DDI-001'}:s==='fatigue'?{kind:'insight',id:'fatigue-demo'}:{kind:'dashboard'});services=options.services||(options.entry?{read:()=>noData('unavailable')}:integratedVoiceServices(ctx.data));}
 function modeChanged(){const live=mode.value==='live';consentLabel.hidden=!live;speechLabel.hidden=live;disclosure.textContent=live?'Proveedor externo: ElevenLabs puede procesar audio y transcripciones. Solo datos ficticios. '+(options.provider&&options.services?'Se requiere autorización.':'La conexión en vivo aún no está configurada. Puedes usar la demostración.'):'Simulación con datos ficticios. No se usa el micrófono ni se envía información a ElevenLabs.';refresh();}
 async function begin(){if(active||starting)return;selectEntry();pending=null;const attempt=++epoch;starting=true;setState('connecting');
 if(mode.value==='live'){
 if(!options.provider||!options.services||!consent.checked){starting=false;setState('error');status.textContent=!consent.checked?'Confirma el uso del proveedor externo.':'La voz en vivo no está configurada. Usa la demostración escrita.';return;}
 try{const connected=await options.provider.start(entry,services,{state:s=>{if(attempt===epoch)setState(s);},message:(r,t)=>{if(attempt===epoch)message(r,t);},card:c=>{if(attempt===epoch)showCard(c);},error:t=>{if(attempt===epoch){void finish('error');status.textContent=t;}}},true);if(attempt!==epoch){await connected.end();return;}session=connected;active=true;starting=false;startClock();if(state!=='speaking'&&state!=='thinking')setState('listening');else refresh();}catch{if(attempt===epoch){starting=false;active=false;setState('error');status.textContent='No se pudo iniciar la llamada. Revisa el micrófono o continúa por escrito.';}}return;
 }
 active=true;starting=false;startClock();setState('listening');const hello=entry.kind==='safety'?'Hola, Mariana. Podemos revisar la alerta de tu medicamento. ¿Qué te gustaría saber?':entry.kind==='insight'?'Hola, Mariana. ¿Cómo te has sentido últimamente?':'Hola, Mariana. Soy tu asistente de Mi Salud. ¿Cómo te puedo ayudar hoy?';message('agent',hello);speak(hello);
 }
 async function finish(next:State='ended'){epoch++;active=false;starting=false;pending=null;cancelSpeech();stopClock();const old=session;session=undefined;muted=false;mute.textContent='Silenciar micrófono';setState(next);if(old)try{await old.end();}catch{/* session already disconnected */}}
 async function resetSession(){await finish('idle');transcript.replaceChildren();cards.replaceChildren();timer.textContent='00:00';input.value='';consent.checked=false;}
 function submit(text:string){text=text.trim();if(!active||!text)return;input.value='';if(mode.value==='live'){try{session?.send(text);}catch{void finish('error');}return;}cancelSpeech();message('user',translate(text));const request=originalPrompt(text);if(request===taskPrompt){message('agent','Voy a consultar tus registros y preparar el resumen.');openConsultation(ctx,true);return;}setState('thinking');const answer=respond(request,entry,services,pending);pending=answer.pending;message('agent',answer.text);if(answer.card)showCard(answer.card);setState('listening');speak(answer.text);}
 form.addEventListener('submit',e=>{e.preventDefault();submit(input.value);});
 function updateSuggestions(){suggestions.replaceChildren();const questions=scenario.value==='safety'||options.entry?.kind==='safety'?['¿Por qué me salió esta alerta?','Sí, por favor']:scenario.value==='fatigue'||options.entry?.kind==='insight'?['Últimamente me siento muy cansada, aunque duermo bastante.','Sí, por favor']:options.entry?.kind==='research'?['Explícame esta publicación','¿Qué investigaciones hay?']:['¿Qué medicamentos tengo registrados?','¿Cuándo es mi próxima cita?','Últimamente me siento muy cansada, aunque duermo bastante.'];if(!options.entry&&scenario.value==='general')questions.unshift(taskPrompt);for(const q of questions)suggestions.append(button(q,()=>submit(q),'button secondary'));refresh();}
 scenario.addEventListener('change',()=>{selectEntry();updateSuggestions();});mode.addEventListener('change',modeChanged);
 root.append(title,sub,el('p','muted','La conversación en vivo está configurada en español de México.'),el('label','field','Modo de conversación',mode),el('label','field','Tema de demostración',scenario),disclosure,consentLabel,speechLabel,hero,control,subtitlesLabel,transcript,cards,suggestions,form);
 // Stop microphone, speech and timers when core navigates away.
 let mounted=false;const observer=new MutationObserver(()=>{if(root.isConnected)mounted=true;else if(mounted){observer.disconnect();void finish();}});observer.observe(document.body,{childList:true,subtree:true});
 if(options.entry&&!options.services)services={read:()=>noData('unavailable')};
 updateSuggestions();modeChanged();return root;
};}
export const view:FeatureView=ctx=>{const entry=takeResearchVoiceEntry();return createVoiceView(entry?{entry,services:integratedVoiceServices(ctx.data)}:{})(ctx);};
