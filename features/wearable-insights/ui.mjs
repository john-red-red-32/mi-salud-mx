import {wearableEngine as e} from "./core.mjs";
import {recordsBridge} from "./records-bridge.mjs";
const $=id=>document.getElementById(id),p=e.provider();let recordsApi=null,state=null,insight=null,activeConcern=false;
const set=(id,text)=>{$(id).textContent=text};
function append(parent,tag,text,cls){let el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;parent.append(el);return el}
async function loadRecords(){try{recordsApi=await import("../medical-records/records.mjs");state=recordsApi.load(localStorage);set("labstatus","Expediente ficticio conectado. Solo resultados confirmados.");}catch{recordsApi=null;state=null;set("labstatus","Expediente todavía no disponible. No se inventarán resultados.");}}
function selection(){return {from:"2026-12-"+String(11-Number($("range").value)).padStart(2,"0"),to:"2026-12-10"}}
function render(){
 const s=e.summarize(p.read(),selection());const bridge=recordsBridge(recordsApi,state);
 const connection={demo:"Modo demostración: no se ha conectado ningún dispositivo real.",disconnected:"Proveedor desconectado.",revoked:"Permisos retirados.",error:"No se pudo sincronizar."};
 set("connection",$("provider").value==="native"?"Health Connect no está disponible en esta app web.":connection[s.status]||"No disponible");
 $("metrics").replaceChildren();
 for(const [name,value] of [["Sueño promedio",s.averageSleepMinutes===null?"Sin datos":e.mins(s.averageSleepMinutes)],["Noches con ronquidos",s.snoringKnown?s.snoringPositive+" de "+s.snoringKnown:"Sin datos"],["Frecuencia en reposo",s.averageRestingHeartRate===null?"Sin datos":Math.round(s.averageRestingHeartRate)+" lpm"]]){let b=append($("metrics"),"div","","metric");append(b,"span",name);append(b,"strong",value)}
 set("source",s.sources.join(" · ")+" | Última sincronización: "+(s.lastSync?new Date(s.lastSync).toLocaleString("es-MX",{timeZone:"America/Mexico_City"}):"Sin datos")+(s.stale?" · No reciente":""));
 $("chart").replaceChildren();set("night","Selecciona una noche para ver su registro.");
 for(const d of s.days){let b=append($("chart"),"button","","bar");b.type="button";let bar=append(b,"span","");bar.style.height=(d.sleep?d.sleep.value/5:3)+"px";append(b,"small",d.date.slice(8)+"/12");append(b,"small",d.sleep?e.mins(d.sleep.value):"Sin datos");b.setAttribute("aria-label",d.date+" "+(d.sleep?e.mins(d.sleep.value):"Sin datos"));b.onclick=()=>set("night",d.date+": "+(d.sleep?"Inicio "+new Date(d.sleep.start).toLocaleTimeString("es-MX",{timeZone:"America/Mexico_City",hour:"2-digit",minute:"2-digit"})+" · Fin "+new Date(d.sleep.end).toLocaleTimeString("es-MX",{timeZone:"America/Mexico_City",hour:"2-digit",minute:"2-digit"})+" · Sueño "+e.mins(d.sleep.value):"Sueño sin datos")+" · Ronquidos: "+(d.snoring?d.snoring.value?"registrados":"no registrados":"sin información"))}
 $("confirmDecember").hidden=!recordsApi||!state||bridge.labs.some(x=>x.date.startsWith("2026-12"));
 insight=e.contextualInsight({reportedConcern:$("concern").value,wearables:s,...bridge});
 $("insight").replaceChildren();if(activeConcern){for(const [name,rows] of [["Observaciones registradas",insight.observations],["Información faltante",insight.missing],["Qué significa",insight.limitations],["Preguntas para mi médico",insight.questions]]){if(!rows.length)continue;append($("insight"),"h3",name);let list=append($("insight"),"ul","");rows.forEach(t=>append(list,"li",t));}}
 $("summarybox").hidden=true;
 const events=[...bridge.events.map(x=>({...x,kind:"lab"})),...s.days.filter(x=>x.sleep).map(x=>({date:x.date,kind:"wearable",title:"Sueño: "+e.mins(x.sleep.value),source:x.sleep.source})),...(activeConcern?[{date:"2026-12-10",kind:"concern",title:$("concern").value,source:"Relato de Mariana"}]:[])].filter(x=>x.date&&x.date<=selection().to&&(x.kind==="lab"||x.date>=selection().from)).sort((a,b)=>b.date.localeCompare(a.date));
 $("timeline").replaceChildren();for(const x of events.filter(x=>$("filter").value==="all"||$("filter").value===x.kind))append($("timeline"),"li",x.date+" · "+x.title+" · "+x.source+(x.recordId?" · "+x.recordId:""));
}
$("provider").onchange=()=>{p.disconnect();render()};$("connect").onclick=()=>{$("provider").value="demo";p.connect();render()};$("disconnect").onclick=()=>{p.disconnect();render()};$("revoke").onclick=()=>{p.revoke();render()};$("sync").onchange=()=>{p.setSyncMode($("sync").value);render()};
document.querySelectorAll("[data-category]").forEach(x=>x.onchange=()=>{p.setCategories([...document.querySelectorAll("[data-category]:checked")].map(x=>x.dataset.category));render()});
$("reset").onclick=async()=>{p.reset();$("provider").value="demo";$("sync").value="manual";$("range").value="7";$("filter").value="all";$("concern").value=e.concern;document.querySelectorAll("[data-category]").forEach(x=>x.checked=true);activeConcern=false;await loadRecords();render()};
$("range").onchange=render;$("filter").onchange=render;$("analyse").onclick=()=>{activeConcern=true;render()};$("summary").onclick=()=>{activeConcern=true;render();$("summarytext").value=e.consultation(insight);$("summarybox").hidden=false};
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("summarytext").value);set("copyStatus","Resumen copiado.");}catch{$("summarytext").select();set("copyStatus","Selecciona y copia el texto.");}};$("print").onclick=()=>window.print();
$("confirmDecember").onclick=async()=>{try{const draft=await recordsApi.prepare([recordsApi.fixtureOriginal(3)]);state=recordsApi.commit(state,draft,draft.extracted,draft.suggested,"mariana-demo-3",recordsApi.fixtureDate(3)+"T12:00:00Z");recordsApi.save(localStorage,state);set("labstatus","Resultado ficticio de diciembre confirmado en el expediente.");render()}catch{set("labstatus","No fue posible confirmar el resultado; revisa el expediente.")}};
await loadRecords();render();
