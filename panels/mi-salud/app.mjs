import {run,key,medications,laboratories,sleep,appointments,safety,valid} from './core.mjs';
import {manifest} from './manifest.mjs';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const root=document.querySelector('#content'), status=document.querySelector('#status'), output=document.querySelector('#output');
let queue=Promise.resolve();
function card(title,cls){const n=el('section',undefined,'card '+cls);n.append(el('h2',title));root.append(n);return n}
function line(c,text,cls){c.append(el('p',text,cls))}
function render(){root.replaceChildren();const m=medications(),l=laboratories(),s=sleep(),a=appointments(),r=safety('ibuprofen_warfarin');let c=card('Medicamentos','med');for(const x of m.medications){line(c,x.name+' · '+x.strength+' '+x.unit,'metric');line(c,'Concentración registrada · '+x.schedule,'small')}
c=card('Laboratorio','labs');line(c,l.measurements.at(-1).value+' g/dL','metric');line(c,'Hemoglobina · '+l.change+' g/dL desde septiembre','small');const bars=el('div',undefined,'bars');for(const p of l.measurements){const item=el('div',undefined,'bar');const v=el('span',String(p.value));const bar=el('i');bar.style.height=(p.value/14*48)+'px';item.append(v,bar,el('small',p.date.slice(5,7)));bars.append(item)}c.append(bars);line(c,'Resultados ficticios registrados','small');
c=card('Actividad y sueño','sleep');line(c,Math.floor(s.averageMinutes/60)+' h '+s.averageMinutes%60+' min','metric');line(c,s.snoringNights+' de '+s.observedNights+' noches con ronquidos registrados');line(c,s.source+' · '+s.limitation,'small');
c=card('Próxima consulta','appt');for(const x of a.appointments){line(c,x.title,'metric');line(c,new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Mexico_City'}).format(new Date(x.startsAt)));line(c,x.location,'small')}
c=card('Seguridad de medicamentos','safety');line(c,'Ejemplo hipotético · No es un medicamento actual','small');for(const f of r.findings){line(c,f.combination,'metric');line(c,f.explanation);const details=el('details');details.append(el('summary','Referencia verificada'),el('p',f.referenceTitle+' · '+f.referenceSection+' · '+f.verifiedAt+' · '+f.jurisdiction),el('p',f.referenceUrl,'source'),el('p',f.limitations));c.append(details)}line(c,r.limitation,'small');
}
function show(result){output.replaceChildren();if(result.status!=='saved'){output.append(el('p','Todavía no hay un resumen guardado. Pídele a un agente que prepare la consulta.'));return;}output.append(el('p','Resumen guardado · datos ficticios','small'));for(const section of result.sections)output.append(el('p',section));}
const sdk=globalThis.deska;
function report(e){status.textContent='No se pudo completar la acción. '+(e?.code||'');}
if(sdk){
 // Register before ready, including the hidden connector page.
 sdk.on('agent.action',({callId,action,input})=>{queue=queue.catch(()=>{}).then(async()=>{let result;try{result=await run(action,input,sdk.storage)}catch(e){report(e);if(manifest.agent.actions.find(a=>a.name===action)?.kind==='write')result={ok:false,error:e.message==='invalid_input'?'invalid':'failed'};else throw e}
 await sdk.agent.respond(callId,result);
 if(action==='prepare_consultation_summary'&&result.ok&&sdk.place!=='connector')show(await run('read_consultation_summary',{},sdk.storage));
 }).catch(report)});
 try{await sdk.ready();status.textContent='Panel local de Deska · datos de demostración';if(sdk.place!=='connector'){render();show(await run('read_consultation_summary',{},sdk.storage));document.querySelector('#prepare').addEventListener('click',()=>{queue=queue.catch(()=>{}).then(async()=>{await run('prepare_consultation_summary',{appointment:'next'},sdk.storage);show(await run('read_consultation_summary',{},sdk.storage))}).catch(report)});document.querySelector('#clear').addEventListener('click',()=>{queue=queue.catch(()=>{}).then(async()=>{await sdk.storage.set(key,null);show(await run('read_consultation_summary',{},sdk.storage))}).catch(report)});}}catch(e){report(e)}
}else{status.textContent='Vista sin Deska · acciones MCP no disponibles';render();document.querySelector('#prepare').disabled=true;document.querySelector('#clear').disabled=true;show({status:'empty'});}
