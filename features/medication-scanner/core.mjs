/* Isolated feature core; no clinical rules. */
function createMedicationCore() {
  const units=["mg","g","µg","mL","UI","mg/mL","mg/5 mL","µg/dosis","UI/mL","%","mmol","mEq"];
  const clean=v=>typeof v==="string"?v.trim().slice(0,240):"";
  const key=v=>clean(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const empty=()=>({brand:"",generic:"",ingredients:[{name:"",strength:"",unit:"mg"}],form:"",manufacturer:"",quantity:"",expiry:"",source:"manual",prescribedInstructions:"",schedule:"",prescriptionDate:"",prescriber:"",remaining:"",dailyUse:"",notes:""});
  const fixture=()=>({...empty(),brand:"Ibuprofeno Mi Salud",generic:"Ibuprofeno",ingredients:[{name:"Ibuprofeno",strength:"400",unit:"mg"}],form:"Tabletas",manufacturer:"Laboratorio ficticio",quantity:"20",expiry:"2028-12",source:"demo"});
  function parse(raw) {
    if(!raw||typeof raw!=="object"||!Array.isArray(raw.ingredients)||raw.ingredients.length>12) throw Error("Datos de reconocimiento no válidos.");
    const result=empty();
    for(const k of ["brand","generic","form","manufacturer","quantity","expiry"]) result[k]=clean(raw[k]);
    result.ingredients=raw.ingredients.map(x=>({name:clean(x?.name),strength:clean(typeof x?.strength==="number"?String(x.strength):x?.strength),unit:units.includes(x?.unit)?x.unit:""}));
    if(!result.ingredients.length)result.ingredients=empty().ingredients;
    result.source=raw.source==="demo"?"demo":"extracted";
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
    return e;
  }
  function confirm(d,checked) {
    if(checked!==true)throw Error("Confirma los principios activos y sus concentraciones.");
    const e=errors(d);if(e.length)throw Error(e.join(" "));
    const out=JSON.parse(JSON.stringify(d));out.ingredients=out.ingredients.map(x=>({name:clean(x.name),strength:clean(x.strength).replace(",","."),unit:x.unit}));
    return {...out,confirmed:true,confirmedAt:new Date().toISOString()};
  }
  function duplicate(a,b) {
    const signature=d=>d.ingredients.map(x=>[key(x.name),x.unit==="g"?"mg":x.unit==="µg"?"mg":x.unit,Number(x.strength)*(x.unit==="g"?1000:x.unit==="µg"?0.001:1)].join(":")).sort().join("|");
    return !b.archived&&a.id!==b.id&&signature(a)===signature(b);
  }
  function save(store,d,checked,id) {
    const c=confirm(d,checked), record={...c,id:id||("med-"+Date.now()+"-"+Math.random().toString(36).slice(2)),archived:!!d.archived};
    const list=store.load();if(list.some(x=>duplicate(record,x)))throw Error("Ya tienes este medicamento registrado.");
    store.write([...list.filter(x=>x.id!==record.id),record]);return record;
  }
  function store(storage,patientId="mariana-demo") {
    const k="mi-salud:medication-scanner:v1:"+patientId;
    const seed=()=>[{...confirm({...empty(),brand:"Warfarina",generic:"Warfarina",ingredients:[{name:"Warfarina",strength:"5",unit:"mg"}],source:"manual",form:"Tabletas"},true),id:"mariana-warfarina",archived:false}];
    return {load(){const v=storage.getItem(k);if(v===null)return patientId==="mariana-demo"?seed():[];const data=JSON.parse(v);if(!Array.isArray(data))throw Error("No se pudieron leer tus medicamentos.");return data;},write(v){storage.setItem(k,JSON.stringify(v));},archive(id){this.write(this.load().map(x=>x.id===id?{...x,archived:true}:x));}};
  }
  function refill(d,now=new Date()) {const n=Number(String(d.remaining).replace(",",".")),rate=Number(String(d.dailyUse).replace(",","."));if(d.remaining===""||d.dailyUse===""||!Number.isFinite(n)||!Number.isFinite(rate)||n<0||rate<=0)return null;const date=new Date(now);date.setDate(date.getDate()+Math.floor(n/rate));return date.toISOString().slice(0,10);}
  function imageError(f){if(!f||!["image/jpeg","image/png","image/webp","image/heic","image/heif"].includes(f.type))return "Formato de imagen no compatible.";if(f.size<1||f.size>15*1024*1024)return "La imagen está vacía o supera 15 MB.";return null;}
  async function recognize(input,adapter) {
    if(input.signal?.aborted)throw Error("Escaneo cancelado.");
    if(!input.demo){const e=imageError(input.file);if(e)throw Error(e);}
    const raw=await adapter(input);if(input.signal?.aborted)throw Error("Escaneo cancelado.");
    return parse(raw);
  }
  async function demoAdapter(input){if(input.demo!==true)throw Error("No hay reconocimiento en vivo. Usa la muestra o captura los datos manualmente.");return fixture();}
  const unavailable=()=>({status:"unavailable",findings:[]});
  async function safety(d,checked,existing,conditions,adapter) {
    const confirmed=confirm(d,checked);
    if(!adapter)return unavailable();
    try{
      const raw=await adapter({candidate:confirmed,medications:existing.filter(x=>x.confirmed&&!x.archived&&x.id!==confirmed.id),conditions});
      if(!raw||!["findings","insufficient","no-match","unavailable"].includes(raw.status)||!Array.isArray(raw.findings))return unavailable();
      if(raw.status!=="findings")return raw.findings.length?unavailable():{status:raw.status,findings:[]};
      if(!raw.findings.length||raw.findings.some(f=>!["interaction","contraindication","precaution","insufficient"].includes(f.type)||!clean(f.id)||!clean(f.combination)||!clean(f.explanation)||!clean(f.question)||(f.type!=="insufficient"&&(!clean(f.reference?.title)||!/^https:\/\//.test(f.reference?.url||"")))))return unavailable();
      return raw;
    }catch{return unavailable();}
  }
  return {units,empty,fixture,parse,errors,confirm,duplicate,save,store,refill,imageError,recognize,demoAdapter,safety};
}
export const medicationCore = createMedicationCore();
