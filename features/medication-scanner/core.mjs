/* Isolated feature core; no clinical rules. */
function createMedicationCore() {
  const units=["mg","g","µg","mL","UI","mg/mL","mg/5 mL","µg/dosis","UI/mL","%","mmol","mEq"];
  const clean=v=>typeof v==="string"?v.trim().slice(0,240):"";
  const key=v=>clean(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const statuses={"pending-clarification":"Pendiente de revisión",taking:"Actualmente lo tomo",completed:"Tratamiento finalizado",stopped:"He dejado de tomarlo",paused:"Temporalmente suspendido",unknown:"Estado sin confirmar"};
  const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Mexico_City",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const copy=x=>JSON.parse(JSON.stringify(x));
  const status=d=>Object.hasOwn(statuses,d.treatmentStatus)?d.treatmentStatus:d.treatmentStatus!==undefined||d.archived?"unknown":"taking";
  const migrate=d=>({...d,treatmentStatus:status(d),archived:status(d)!=="taking",dose:d.dose??"",frequency:d.frequency??"",startDate:d.startDate??"",expectedEndDate:d.expectedEndDate??"",changeDate:d.changeDate??"",changeReason:d.changeReason??"",changeSource:d.changeSource??"unknown",changeNotes:d.changeNotes??"",revisions:Array.isArray(d.revisions)?d.revisions:[]});
  const empty=()=>({treatmentStatus:"taking",dose:"",frequency:"",startDate:"",expectedEndDate:"",changeDate:"",changeReason:"",changeSource:"unknown",changeNotes:"",revisions:[],brand:"",generic:"",ingredients:[{name:"",strength:"",unit:"mg"}],form:"",manufacturer:"",quantity:"",expiry:"",source:"manual",prescribedInstructions:"",schedule:"",prescriptionDate:"",prescriber:"",remaining:"",dailyUse:"",notes:""});
  const fixture=()=>({...empty(),brand:"Ibuprofeno Mi Salud",generic:"Ibuprofeno",ingredients:[{name:"Ibuprofeno",strength:"400",unit:"mg"}],form:"Tabletas",manufacturer:"Laboratorio ficticio",quantity:"20",expiry:"2028-12",source:"demo"});
  function parse(raw) {
    if(!raw||typeof raw!=="object"||!Array.isArray(raw.ingredients)||raw.ingredients.length>12) throw Error("Datos de reconocimiento no válidos.");
    const result=empty();
    for(const k of ["brand","generic","form","manufacturer","quantity","expiry"]) result[k]=clean(raw[k]);
    result.ingredients=raw.ingredients.map(x=>({name:clean(x?.name),strength:clean(typeof x?.strength==="number"?String(x.strength):x?.strength),unit:units.includes(x?.unit)?x.unit:""}));
    if(!result.ingredients.length)result.ingredients=empty().ingredients;
    result.source=raw.source==="demo"?"demo":"extracted";
    for(const k of ["dose","frequency","duration","batch","route","prescribedInstructions","prescriber"])result[k]=clean(raw[k]);
    if(raw.source==="extracted"){result.uncertainty=Array.isArray(raw.uncertainty)?raw.uncertainty.map(clean).slice(0,24):[];result.ocrPages=Array.isArray(raw.ocrPages)?raw.ocrPages.slice(0,6).map(p=>({kind:p.kind,confidence:p.confidence,text:String(p.text||"").slice(0,5000)})):[];result.instructionsConfirmed=false;}
    result.originalExtraction=JSON.parse(JSON.stringify({brand:result.brand,generic:result.generic,ingredients:result.ingredients,form:result.form,manufacturer:result.manufacturer,quantity:result.quantity,expiry:result.expiry}));
    return result;
  }
  function errors(d) {
    const e=[];
    if(!d.ingredients?.length||d.ingredients.length>12)e.push("Agrega al menos un principio activo.");
    for(const [i,x] of (d.ingredients||[]).entries()){
      if(!clean(x.name)||/^(?:[?\s-]+|desconocido|ilegible|no identificado)$/i.test(clean(x.name)))e.push("Principio activo "+(i+1)+": falta el nombre.");
      if(!/^\d+(?:[.,]\d+)?$/.test(clean(x.strength))||!(Number(x.strength.replace(",","."))>0)||!Number.isFinite(Number(x.strength.replace(",","."))))e.push("Principio activo "+(i+1)+": concentración no válida.");
      if(!units.includes(x.unit))e.push("Principio activo "+(i+1)+": confirma la unidad.");
    }
    for(const k of ["remaining","dailyUse","quantity"]){if(d[k]!==""&&(!/^\d+(?:[.,]\d+)?$/.test(String(d[k]))||!Number.isFinite(Number(String(d[k]).replace(",",".")))||Number(String(d[k]).replace(",","."))<0))e.push("Revisa la cantidad: "+({remaining:"existencias",dailyUse:"consumo diario",quantity:"envase"}[k]));}
    const day=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+"T12:00:00Z"))&&new Date(v+"T12:00:00Z").toISOString().slice(0,10)===v;
    for(const k of ["startDate","expectedEndDate","changeDate","prescriptionDate"])if(d[k]&&!day(d[k]))e.push("Revisa las fechas del tratamiento.");
    if(d.startDate&&d.expectedEndDate&&d.expectedEndDate<d.startDate||d.startDate&&d.changeDate&&d.changeDate<d.startDate||d.startDate&&d.startDate>today()||d.changeDate&&d.changeDate>today())e.push("Las fechas del tratamiento no coinciden.");
    if(d.treatmentStatus&&!Object.hasOwn(statuses,d.treatmentStatus))e.push("Selecciona un estado de tratamiento válido.");
    if(d.changeSource&&!["unknown","patient","professional"].includes(d.changeSource))e.push("Selecciona quién indicó el cambio.");
    return e;
  }
  function confirm(d,checked) {
    if(checked!==true)throw Error("Confirma los principios activos y sus concentraciones.");
    const e=errors(d);if(e.length)throw Error(e.join(" "));
    const out=JSON.parse(JSON.stringify(d));out.ingredients=out.ingredients.map(x=>({name:clean(x.name),strength:clean(x.strength).replace(",","."),unit:x.unit}));
    return {...migrate(out),confirmed:true,confirmedAt:new Date().toISOString()};
  }
  function duplicate(a,b) {
    const signature=d=>d.ingredients.map(x=>[key(x.name),x.unit==="g"?"mg":x.unit==="µg"?"mg":x.unit,Number(x.strength)*(x.unit==="g"?1000:x.unit==="µg"?0.001:1)].join(":")).sort().join("|");
    return status(a)==="taking"&&status(b)==="taking"&&a.id!==b.id&&signature(a)===signature(b);
  }
  function sameIdentity(a,b){return JSON.stringify([a.brand,a.generic,a.form,a.ingredients])===JSON.stringify([b.brand,b.generic,b.form,b.ingredients]);}
  function save(store,d,checked,id,{historyCorrection=false}={}) {
    const list=store.load(),prior=list.find(x=>x.id===id);
    if(id&&!prior)throw Error("No se encontró el tratamiento.");
    if(prior&&!["taking","pending-clarification"].includes(status(prior))&&!historyCorrection)throw Error("Usa Editar historial para corregir este tratamiento.");
    if(prior&&!["taking","pending-clarification"].includes(status(prior))&&status(d)==="taking")throw Error("Registra un nuevo tratamiento para volver a tomarlo.");
    if(d.previousEpisodeId){const previous=list.find(x=>x.id===d.previousEpisodeId);if(!previous||status(previous)==="taking")throw Error("No se encontró el tratamiento anterior.");if(d.startDate&&previous.changeDate&&d.startDate<previous.changeDate)throw Error("El nuevo tratamiento no puede comenzar antes del cambio anterior.");}
    if(d.source==="extracted"&&!d.instructionsConfirmed&&(d.dose||d.frequency||d.prescribedInstructions||d.schedule||d.duration))throw Error("Confirma las indicaciones de la receta o deja esos campos vacíos.");
    const c=confirm(d,checked),record={...c,id:id||("med-"+Date.now()+"-"+Math.random().toString(36).slice(2))};
    if(prior&&sameIdentity(prior,c))record.confirmedAt=prior.confirmedAt;
    if(status(record)==="taking"){record.changeDate="";record.changeReason="";record.changeSource="unknown";record.changeNotes="";}
    if(prior){const {revisions,...snapshot}=copy(prior);record.revisions=[...(revisions||[]),{at:new Date().toISOString(),kind:historyCorrection?"correction":status(prior)!==status(record)?"status-change":"edit",snapshot}];}
    if(list.some(x=>duplicate(record,x)))throw Error("Ya tienes este medicamento registrado.");
    store.write([...list.filter(x=>x.id!==record.id),record]);return record;
  }
  function newEpisode(previous){if(status(previous)==="taking")throw Error("Este tratamiento sigue activo.");return {...empty(),brand:previous.brand,generic:previous.generic,form:previous.form,ingredients:copy(previous.ingredients),previousEpisodeId:previous.id};}
  const prescriptionFixture=kind=>{const d=fixture();return {...d,...(kind==="diazepam"?{brand:"Diazepam Mi Salud",generic:"Diazepam",ingredients:[{name:"Diazepam",strength:"5",unit:"mg"}],quantity:"30"}:{}),treatmentStatus:"pending-clarification",prescriptionDate:"2026-12-10",prescriber:"Consultorio Familiar Demo",dose:kind==="diazepam"?"5 mg":"400 mg",frequency:"Por la noche",duration:"3 días",prescribedInstructions:"Receta ficticia registrada para demostración; no es una indicación de tratamiento.",instructionsConfirmed:false,source:"demo"};};
  function safetyHistory(existing,exclude){return existing.filter(x=>x.confirmed&&x.id!==exclude&&!["taking","pending-clarification"].includes(status(x))).map(x=>({id:x.id,brand:x.brand,generic:x.generic,ingredients:copy(x.ingredients),form:x.form,treatmentStatus:status(x),startDate:x.startDate||null,changeDate:x.changeDate||null,changeSource:x.changeSource||"unknown",confirmedAt:x.confirmedAt||null}));}
  function store(storage,patientId="mariana-demo") {
    const k="mi-salud:medication-scanner:v1:"+patientId;
    const seed=()=>[{...confirm({...empty(),brand:"Warfarina",generic:"Warfarina",ingredients:[{name:"Warfarina",strength:"5",unit:"mg"}],source:"manual",form:"Tabletas"},true),id:"mariana-warfarina",archived:false}];
    return {load(){const v=storage.getItem(k);if(v===null)return patientId==="mariana-demo"?seed().map(migrate):[];const data=JSON.parse(v);if(!Array.isArray(data))throw Error("No se pudieron leer tus medicamentos.");return data.map(migrate);},write(v){storage.setItem(k,JSON.stringify(v));},archive(id){this.write(this.load().map(x=>x.id===id?{...x,archived:true,treatmentStatus:"unknown"}:x));}};
  }
  function refill(d,now=new Date()) {if(status(d)!=="taking")return null;const n=Number(String(d.remaining).replace(",",".")),rate=Number(String(d.dailyUse).replace(",","."));if(d.remaining===""||d.dailyUse===""||!Number.isFinite(n)||!Number.isFinite(rate)||n<0||rate<=0)return null;const date=new Date(now);date.setDate(date.getDate()+Math.floor(n/rate));return date.toISOString().slice(0,10);}
  function imageError(f){if(!f||!["image/jpeg","image/png","image/webp","image/heic","image/heif"].includes(f.type))return "Formato de imagen no compatible.";if(f.size<1||f.size>15*1024*1024)return "La imagen está vacía o supera 15 MB.";return null;}
  async function recognize(input,adapter) {
    if(input.signal?.aborted)throw Error("Escaneo cancelado.");
    if(!input.demo){for(const x of input.images||[{file:input.file}]){const e=imageError(x.file);if(e)throw Error(e);}}
    const raw=await adapter(input);if(input.signal?.aborted)throw Error("Escaneo cancelado.");
    return parse(raw);
  }
  async function demoAdapter(input){if(input.demo!==true)throw Error("No hay reconocimiento en vivo. Usa la muestra o captura los datos manualmente.");return fixture();}
  const unavailable=()=>({status:"unavailable",findings:[]});
  async function safety(d,checked,existing,conditions,adapter) {
    const confirmed=confirm(d,checked);
    if(!adapter)return unavailable();
    try{
      const raw=await adapter({candidate:{...confirmed,archived:false,treatmentStatus:status(confirmed)==="pending-clarification"?"proposed":status(confirmed)},medications:existing.filter(x=>x.confirmed&&status(x)==="taking"&&x.id!==confirmed.id),historicalMedications:safetyHistory(existing,confirmed.id),conditions});
      if(!raw||!["findings","insufficient","no-match","unavailable"].includes(raw.status)||!Array.isArray(raw.findings))return unavailable();
      if(raw.status!=="findings")return raw.findings.length?unavailable():{status:raw.status==="no-match"&&safetyHistory(existing,confirmed.id).length?"insufficient":raw.status,findings:[],...(Array.isArray(raw.allFindings)?{allFindings:raw.allFindings.filter(f=>["insufficient","unsupported"].includes(f.type)&&clean(f.explanation))}:{}),historicalContext:safetyHistory(existing,confirmed.id)};
      if(!raw.findings.length||raw.findings.some(f=>!["interaction","contraindication","precaution","contextual","insufficient"].includes(f.type)||!clean(f.id)||!clean(f.combination)||!clean(f.explanation)||!clean(f.question)||(f.type!=="insufficient"&&(!clean(f.reference?.title)||!/^https:\/\//.test(f.reference?.url||"")))))return unavailable();
      return {...raw,historicalContext:safetyHistory(existing,confirmed.id)};
    }catch{return unavailable();}
  }
  return {units,empty,fixture,prescriptionFixture,parse,errors,confirm,duplicate,save,store,refill,imageError,recognize,demoAdapter,safety,status,statuses,migrate,today,newEpisode,safetyHistory,sameIdentity};
}
export const medicationCore = createMedicationCore();
