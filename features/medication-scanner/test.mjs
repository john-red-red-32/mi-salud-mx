import { medicationCore } from './core.mjs';
import { readFileSync } from 'node:fs';
async function runTests(C,uiSource){
 const tests=[];const assert=x=>{if(!x)throw Error("assertion failed")};const rejects=async f=>{try{await f();return false}catch{return true}};
 async function test(name,f){try{await f();tests.push({name,pass:true})}catch(e){tests.push({name,pass:false,error:String(e)})}}
 const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
 await test("demo recognition",async()=>assert((await C.recognize({demo:true},C.demoAdapter)).ingredients[0].strength==="400"));
 await test("ambiguous extraction",()=>assert(C.errors(C.parse({ingredients:[{name:"?",strength:"?",unit:"?"}]})).length===3));
 await test("missing ingredient",async()=>assert(await rejects(()=>C.confirm({...C.fixture(),ingredients:[{name:"",strength:"400",unit:"mg"}]},true))));
 await test("missing strength",async()=>assert(await rejects(()=>C.confirm({...C.fixture(),ingredients:[{name:"A",strength:"",unit:"mg"}]},true))));
 await test("combination decimal",()=>assert(C.confirm({...C.fixture(),ingredients:[{name:"A",strength:"2,5",unit:"mg"},{name:"B",strength:"0.5",unit:"g"}]},true).ingredients[0].strength==="2.5"));
 await test("unsupported unit",async()=>assert(await rejects(()=>C.confirm({...C.fixture(),ingredients:[{name:"A",strength:"2",unit:"cucharada"}]},true))));
 await test("unsupported image",async()=>assert(await rejects(()=>C.recognize({file:{type:"text/plain",size:20}},C.demoAdapter))));
 await test("empty image",()=>assert(C.imageError({type:"image/jpeg",size:0})));
 await test("arbitrary photo never receives demo identity",async()=>assert(await rejects(()=>C.recognize({file:{type:"image/jpeg",size:200}},C.demoAdapter))));
 await test("correction preserves extraction",()=>{const d=C.parse(C.fixture());d.ingredients[0].strength="200";const a=C.confirm(d,true);assert(a.ingredients[0].strength==="200"&&a.originalExtraction.ingredients[0].strength==="400")});
 await test("duplicate",async()=>{const s=C.store(mem());C.save(s,C.fixture(),true);assert(await rejects(()=>C.save(s,C.fixture(),true)))});
 await test("cancel before",async()=>assert(await rejects(()=>C.recognize({demo:true,signal:{aborted:true}},C.demoAdapter))));
 await test("cancel during",async()=>{const signal={aborted:false};assert(await rejects(()=>C.recognize({demo:true,signal},async()=>{signal.aborted=true;return C.fixture()})))});
 await test("recognition failure",async()=>assert(await rejects(()=>C.recognize({demo:true},async()=>{throw Error("offline")}))));
 await test("safety failure",async()=>assert((await C.safety(C.fixture(),true,[],[],async()=>{throw Error("offline")})).status==="unavailable"));
 await test("unconfirmed never calls safety",async()=>{let called=false;assert(await rejects(()=>C.safety(C.fixture(),false,[],[],async()=>{called=true})));assert(!called)});
 await test("persistence and edit",()=>{const m=mem(),s=C.store(m),d=C.save(s,C.fixture(),true);C.save(C.store(m),{...d,notes:"nota"},true,d.id);assert(C.store(m).load().find(x=>x.id===d.id).notes==="nota")});
 await test("archive",()=>{const s=C.store(mem());const d=C.save(s,C.fixture(),true);s.archive(d.id);assert(s.load().find(x=>x.id===d.id).archived)});
 await test("refill",()=>assert(C.refill({...C.fixture(),remaining:"10",dailyUse:"2"},new Date("2026-12-10T12:00:00Z"))==="2026-12-15"));
 await test("no match distinct",async()=>assert((await C.safety(C.fixture(),true,[],[],async()=>({status:"no-match",findings:[]}))).status==="no-match"));
 await test("unsourced finding rejected",async()=>assert((await C.safety(C.fixture(),true,[],[],async()=>({status:"findings",findings:[{id:"x",type:"interaction",combination:"A+B",explanation:"x",question:"x"}]}))).status==="unavailable"));
 await test("patient isolation",()=>assert(C.store(mem(),"other-demo").load().length===0));
 class N{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.dataset={};this.textContent="";this.value="";this.disabled=false}
 append(...n){this.children.push(...n);n.forEach(x=>x.parent=this)} replaceChildren(...n){this.children=[];this.append(...n)} remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 setAttribute(k,v){this[k]=v} addEventListener(k,v){this.events[k]=v}
 all(){return [this,...this.children.flatMap(x=>x.all())]}
 querySelector(q){return this.all().find(x=>q[0]==="#"?x.id===q.slice(1):q[0]==="."?x.className===q.slice(1):x.tag===q)}
 click(){if(!this.disabled)return this.events.click?.()}
 }
 const make=()=>{const root=new N("root"),storage=mem(),doc={createElement:t=>new N(t)},nav={mediaDevices:{getUserMedia:async()=>{throw Error("permission denied")}}};
 const url=class{constructor(p){this.href=p}static createObjectURL(){return "blob:test"}static revokeObjectURL(){}};
 const abort=class{constructor(){this.signal={aborted:false}}abort(){this.signal.aborted=true}};
 const mount=new Function("C","document","navigator","URL","AbortController","setTimeout",('const recognizePhotos=async()=>{throw Error("Use real browser OCR test")}; const {clinical,verified,prominent,rose,label,reference,openSafetyWarning}=(()=>{'+readFileSync(new URL('./safety-presentation.mjs',import.meta.url),'utf8').replaceAll('export ','')+';return {clinical,verified,prominent,rose,label,reference,openSafetyWarning};})();\n'+uiSource.replace(/^import[^\n]*\n/gm,"")).replace("export function mountMedicationScanner","function mountMedicationScanner").replaceAll("import.meta.url","'http://localhost/ui.mjs'")+"\nreturn mountMedicationScanner;")(C,doc,nav,url,abort,f=>f());
 const find=s=>root.all().find(n=>n.tag==="button"&&(n.textContent===s||n['aria-label']===s));const contains=s=>root.all().some(n=>n.textContent.includes(s));
 return {root,storage,mount,find,contains}}
 await test("UI camera rejection and manual fallback",async()=>{const h=make();h.mount(h.root,{storage:h.storage});h.find("Escanear medicamento").click();await h.find("Abrir cámara").click();assert(h.contains("Revisa el permiso"));h.find("Capturar datos manualmente").click();assert(h.contains("Confirma tu medicamento"));h.find("Cancelar").click();assert(h.contains("Mis medicamentos"))});
 await test("UI demo confirmation, unavailable safety and reload",async()=>{const h=make();const app=h.mount(h.root,{storage:h.storage});h.find("Escanear medicamento").click();h.find("Usar muestra de demostración").click();await h.find("Analizar medicamento").click();assert(h.find("Revisar seguridad").disabled);assert(h.find("Guardar medicamento").disabled);const cb=h.root.querySelector("#ms-confirm");cb.checked=true;cb.events.change();assert(h.find("Guardar medicamento").disabled);await h.find("Revisar seguridad").click();assert(h.contains("No se realizó una revisión clínica"));assert(!h.find("Guardar medicamento").disabled);h.find("Guardar medicamento").click();assert(app.getMedications().length===2);app.destroy();h.mount(h.root,{storage:h.storage});assert(h.contains("Ibuprofeno Mi Salud"))});
 await test("UI structured voice handoff and confirmation invalidation",async()=>{const h=make();let sent;let called=0;const fixture={id:"test-only",type:"interaction",combination:"TEST A + TEST B",explanation:"Synthetic test text; no clinical finding.",question:"Synthetic question",reference:{title:"Synthetic test reference",url:"https://example.invalid/test",verifiedAt:"2026-12-10",section:"Test only"}};h.mount(h.root,{storage:h.storage,safetyAdapter:async request=>{called++;assert(request.candidate.confirmed&&request.medications.length===1);return {status:"findings",findings:[fixture]}},onExplain:f=>{sent=f}});h.find("Escanear medicamento").click();h.find("Usar muestra de demostración").click();await h.find("Analizar medicamento").click();const cb=h.root.querySelector("#ms-confirm");cb.checked=true;cb.events.change();await h.find("Revisar seguridad").click();h.find("Explícame esta alerta").click();assert(sent===fixture&&called===1);const ing=h.root.querySelector(".ms-ingredient");const input=ing.all().find(n=>n.tag==="input");input.value="Cambio";input.events.input();assert(h.find("Revisar seguridad").disabled&&h.find("Guardar medicamento").disabled&&!h.find("Explícame esta alerta"))});
 return tests;
}
const results=await runTests(medicationCore,readFileSync(new URL('./ui.mjs',import.meta.url),'utf8'));
for(const t of results) console.log((t.pass?'PASS ':'FAIL ')+t.name+(t.error?' '+t.error:''));
console.log(results.filter(t=>t.pass).length+'/'+results.length+' passed');
if(results.some(t=>!t.pass))process.exitCode=1;
