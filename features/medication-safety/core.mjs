const sleepReferences=Object.freeze([{"title":"Clinical Practice Guideline for Diagnostic Testing for Adult Obstructive Sleep Apnea","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC5337595/","section":"Recommendations 1–2; Good Practice Statements","date":"2017-03-15","organisation":"AASM","jurisdiction":"Estados Unidos","verifiedAt":"2026-12-11","applicability":"Guía de diagnóstico en adultos; no valida relojes como prueba diagnóstica."},{"title":"Is obstructive sleep apnea associated with erythrocytosis? A systematic review and meta-analysis","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9008149/","section":"Abstract — Results and Conclusion","date":"2022-02-02","organisation":"Laryngoscope Investigative Otolaryngology","jurisdiction":"Internacional","verifiedAt":"2026-12-11","applicability":"Revisión de asociaciones; los incrementos medios de hematocrito fueron modestos."},{"title":"Does untreated obstructive sleep apnea cause secondary erythrocytosis?","url":"https://pubmed.ncbi.nlm.nih.gov/29206630/","section":"Abstract — Results","date":"2017","organisation":"Respiratory Medicine","jurisdiction":"Estados Unidos","verifiedAt":"2026-12-11","applicability":"Estudio observacional de hipoxemia nocturna; no demuestra la causa de un resultado individual."}]);
function sleepContext(input){
 const raw=Array.isArray(input?.nights)?input.nights:[];
 const nights=raw.filter(n=>n&&n.source==="mock"&&typeof n.id==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(n.date)&&raw.filter(x=>x.id===n.id||x.date===n.date).length===1);
 const valid=nights.filter(n=>n.oxygen?.threshold===90&&Number.isFinite(n.sleepMinutes)&&n.sleepMinutes>0&&n.sleepMinutes<=1440&&Number.isFinite(n.oxygen.recordedMinutes)&&n.oxygen.recordedMinutes>0&&n.oxygen.recordedMinutes<=n.sleepMinutes&&Number.isFinite(n.oxygen.belowMinutes)&&n.oxygen.belowMinutes>=0&&n.oxygen.belowMinutes<=n.oxygen.recordedMinutes);
 const recordedMinutes=valid.reduce((s,n)=>s+n.oxygen.recordedMinutes,0),belowMinutes=valid.reduce((s,n)=>s+n.oxygen.belowMinutes,0),snoringKnown=nights.filter(n=>typeof n.snoringObserved==="boolean"),snoringNights=snoringKnown.filter(n=>n.snoringObserved).length;
 const pct=recordedMinutes?100*belowMinutes/recordedMinutes:null;
 const labs=(Array.isArray(input?.labs)?input.labs:[]).filter(l=>l.confirmed===true&&l.analyte==="Hematocrito"&&l.unit==="%"&&Number.isFinite(l.value)&&l.value>0&&l.value<=100&&Number.isFinite(l.referenceRange?.high)&&l.documentId&&l.id).sort((a,b)=>b.measuredAt.localeCompare(a.measuredAt));
 const hematocrit=labs[0]||null;
 // Demonstration-only trigger: repeated valid desaturation and snoring, no lab requirement and no diagnosis.
 return {relevant:valid.length>=3&&valid.filter(n=>n.oxygen.belowMinutes>0).length>=2&&pct>=20&&snoringNights>=3,recordedMinutes,belowMinutes,percentBelow:pct,validNights:valid.length,expectedNights:7,snoringNights,snoringObservedNights:snoringKnown.length,nightIds:nights.map(n=>n.id),dates:nights.map(n=>n.date),hematocrit,hematocritHigh:!!hematocrit&&hematocrit.value>hematocrit.referenceRange.high,symptoms:Array.isArray(input?.symptoms)?input.symptoms.filter(s=>s.source==="patient-reported"&&s.fictional===true):[],simulated:true};
}
/* Mi Salud isolated clinical engine. No network, AI or commercial dependency. */
function createEngine(){
  const version="2026.12.10-3";
  const coverage="No encontramos alertas relacionadas en las referencias disponibles. Esto no confirma que el medicamento sea seguro para ti.";
  const limitation="Biblioteca de demostración limitada a reglas seleccionadas. No sustituye una revisión completa de tus medicamentos.";
  const verifyDate="2026-12-10";
  const dm=(id)=>"https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid="+id;
  const ref=(title,url,section,date,organisation="Biblioteca Nacional de Medicina de EE. UU. (DailyMed)")=>({title,url,section,date,organisation,jurisdiction:"Estados Unidos",verifiedAt:verifyDate,applicability:"Referencia estadounidense; no confirma autorización ni formulación mexicana."});
  const ibu=dm("4b75bd6f-5455-4237-991c-eacc0fdcf709");
  const fda="https://www.fda.gov/safety/medical-product-safety-information/neurontin-gralise-horizant-gabapentin-and-lyrica-lyrica-cr-pregabalin-drug-safety-communication";
  const para=dm("537219ac-552a-a30e-e063-6394a90aa9d1");
  const rule=(id,type,ingredients,condition,allergy,combination,explanation,rationale,question,reference,limitations)=>({id,type,ingredients,condition,allergy,combination,explanation,rationale,question,reference,limitations,severity:"not-graded",criteria:{route:"oral",confirmedIngredients:true,distinctRecords:type==="duplicate",conditionSource:condition?"clinician":null,...(id==="MS-CON-003"?{minimumDistinctEpisodes:2,episodeCode:"peptic-ulcer",strengthMg:400,form:"tablet"}:{})}});
  const rules=[
    rule("MS-CON-004","contraindication",["diazepam"],"sleep-apnoea",null,"Diazepam y apnea del sueño documentada","La ficha técnica española contraindica el diazepam en personas con síndrome de apnea del sueño. Tu expediente contiene un diagnóstico confirmado. Consulta a tu médico antes de iniciar esta receta.","La sección 4.3 de AEMPS incluye el síndrome de apnea del sueño entre las contraindicaciones.","Tengo un diagnóstico registrado de apnea del sueño. ¿Podemos revisar esta receta antes de iniciarla?",{"title":"Diazepam Normon 5 mg comprimidos","url":"https://cima.aemps.es/cima/dochtml/ft/51208/FT_51208.html","section":"4.3 Contraindicaciones","date":"2022-09","organisation":"AEMPS (CIMA)","jurisdiction":"España","verifiedAt":"2026-12-11","applicability":"Ficha española de diazepam oral de 5 mg; no confirma autorización mexicana."},"Solo aplica a diazepam oral de 5 mg en tabletas y diagnóstico confirmado; no abarca otras presentaciones."),
    rule("MS-CTX-001","contextual",["diazepam"],null,null,"Conviene revisar este medicamento","El diazepam tiene una contraindicación documentada para la apnea del sueño. Tus observaciones de sueño justifican una revisión, pero no hay un diagnóstico confirmado en tu expediente. Coméntalo con tu médico antes de iniciar esta receta.","Los ronquidos y las desaturaciones nocturnas pueden justificar una evaluación del sueño. Los relojes no diagnostican apnea; se requiere evaluación clínica y una prueba objetiva apropiada. El hematocrito elevado tiene múltiples causas y requiere evaluación independiente.","¿Podemos revisar mi receta de diazepam, mis registros de sueño y, si está elevado, mi hematocrito antes de iniciar el tratamiento?",{"title":"Diazepam Normon 5 mg comprimidos","url":"https://cima.aemps.es/cima/dochtml/ft/51208/FT_51208.html","section":"4.3 Contraindicaciones","date":"2022-09","organisation":"AEMPS (CIMA)","jurisdiction":"España","verifiedAt":"2026-12-11","applicability":"Ficha española de diazepam oral de 5 mg; no confirma autorización mexicana."},"Regla contextual de demostración, no modelo diagnóstico validado. Los datos simulados y los valores registrados no establecen apnea ni su causa."),

    rule("MS-CON-003","contraindication",["ibuprofen"],"recurrent-peptic-ulcer",null,"Antecedentes de úlcera péptica","Tienes dos episodios distintos de úlcera péptica confirmados en tu expediente. La ficha técnica de ibuprofeno oral identifica este antecedente como una contraindicación por el riesgo de úlcera y sangrado.","La ficha técnica AEMPS, sección 4.3, contraindica el uso con antecedentes recurrentes: al menos dos episodios distintos de ulceración o hemorragia comprobados.","Tengo antecedentes de úlceras pépticas recurrentes. ¿Cómo podemos revisar este medicamento?",{title:"Ibuprofeno Aurovitas Spain 400 mg comprimidos recubiertos con película",url:"https://cima.aemps.es/cima/dochtml/ft/83436/FT_83436.html",section:"4.3 Contraindicaciones; 4.4 Advertencias",date:"2025-04",organisation:"AEMPS (CIMA)",jurisdiction:"España",verifiedAt:verifyDate,applicability:"Ficha española de comprimidos orales de 400 mg; no confirma la autorización ni la ficha mexicana."},"Regla limitada a dos episodios históricos de úlcera confirmados y distintos, no a síntomas, anemia ni una sola úlcera. La úlcera activa es una contraindicación distinta que esta regla no evalúa."),
    rule("MS-DDI-001","interaction",["ibuprofen","warfarin"],null,null,"Ibuprofeno y warfarina","Esta combinación puede aumentar el riesgo de sangrado, especialmente en el estómago o intestino. Consulta con tu médico o farmacéutico antes de tomar el nuevo medicamento.","La información de prescripción describe un mayor riesgo de hemorragia gastrointestinal con el uso concomitante.","Estoy tomando warfarina. ¿Qué opciones tengo para aliviar el dolor sin aumentar el riesgo de sangrado?",ref("Ibuprofen tablets",ibu,"Precautions — Drug interactions — Warfarin-type anticoagulants","2025-10-27"),"No estima riesgo individual ni dosis; aplica a uso oral concomitante."),
    ...["gabapentin","pregabalin"].map((g,i)=>rule("MS-DDI-00"+(i+2),"interaction",[g,"morphine"],null,null,(i?"Pregabalina":"Gabapentina")+" y morfina","Esta combinación puede causar somnolencia intensa y problemas graves de respiración. Coméntala con tu médico o farmacéutico.","La FDA identifica a los opioides como factor de riesgo de depresión respiratoria durante el uso de gabapentinoides.","¿Cómo podemos revisar el riesgo de somnolencia y problemas para respirar con mis medicamentos?",ref("FDA: Serious breathing problems",fda,"Issue; Recommendation","2019-12-19","FDA"),"Solo morfina oral en esta demostración; otros opioides no están cubiertos.")),
    ...["gabapentin","pregabalin"].map((g,i)=>rule("MS-PRE-00"+(i+1),"precaution",[g],"copd",null,(i?"Pregabalina":"Gabapentina")+" y EPOC","Si tienes EPOC, este medicamento puede aumentar el riesgo de problemas graves de respiración. Coméntalo con tu médico o farmacéutico.","La FDA identifica la EPOC como factor de riesgo de problemas respiratorios con gabapentinoides.","¿Cómo afecta mi EPOC al uso de este medicamento?",ref("FDA: Serious breathing problems",fda,"Issue; Recommendation","2019-12-19","FDA"),"Solo diagnóstico de EPOC registrado por profesional; no incluye ronquidos ni inferencias de relojes.")),
    rule("MS-CON-001","contraindication",["ibuprofen"],"nsaid-induced-asthma",null,"Ibuprofeno y asma desencadenada por AINE","La referencia indica una contraindicación si has tenido asma provocada por aspirina u otros antiinflamatorios no esteroideos. Revisa esta alerta con tu médico o farmacéutico antes de tomar el nuevo medicamento.","Se han descrito reacciones graves de hipersensibilidad en pacientes con asma desencadenada por AINE.","Tengo antecedentes de asma provocada por antiinflamatorios. ¿Cómo revisamos este medicamento?",ref("Ibuprofen tablets",ibu,"Contraindications","2025-10-27"),"No se activa por asma común ni por cirugía previa."),
    rule("MS-CON-002","contraindication",["ibuprofen"],null,"ibuprofen","Ibuprofeno y alergia registrada","La referencia indica una contraindicación si tienes alergia conocida al ibuprofeno. Consulta esta alerta antes de tomar el nuevo medicamento.","La hipersensibilidad conocida al ibuprofeno está contraindicada en la ficha de referencia.","Tengo registrada una alergia al ibuprofeno. ¿Podemos revisar este medicamento?",ref("Ibuprofen tablets",ibu,"Contraindications","2025-10-27"),"Solo alergia confirmada al principio activo; no interpreta síntomas ni excipientes."),
    rule("MS-DUP-001","duplicate",["acetaminophen"],null,null,"Paracetamol repetido","Dos productos registrados contienen paracetamol. Usarlos juntos puede aumentar el riesgo de daño al hígado. Revisa tus productos con tu farmacéutico.","El etiquetado advierte contra el uso simultáneo de otros productos que contienen acetaminofén.","¿Estos productos contienen el mismo principio activo y cómo revisamos su uso?",ref("Acetaminophen 500 mg",para,"Drug Facts — Warnings; Do not use","2026-06-04"),"Detecta presencia repetida, no calcula dosis diaria ni confirma sobredosis.")
  ];
  const aliases=Object.freeze({diazepam:"diazepam",ibuprofen:"ibuprofen",ibuprofeno:"ibuprofen",warfarin:"warfarin",warfarina:"warfarin","warfarin sodium":"warfarin","warfarina sodica":"warfarin",gabapentin:"gabapentin",gabapentina:"gabapentin",pregabalin:"pregabalin",pregabalina:"pregabalin",morphine:"morphine",morfina:"morphine","morphine sulfate":"morphine","sulfato de morfina":"morphine",acetaminophen:"acetaminophen",acetaminofen:"acetaminophen",paracetamol:"acetaminophen"});
  const key=v=>typeof v==="string"?v.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," "):"";
  const normalize=name=>Object.hasOwn(aliases,key(name))?aliases[key(name)]:null;
  const brandHints=Object.freeze({"advil tablets":{ingredient:"ibuprofen",reference:dm("3ca752d8-957c-21b4-e063-6294a90a5285")},"tylenol regular strength":{ingredient:"acetaminophen",reference:dm("1622f694-4d63-4c56-8737-fae31f0ecfb7")}});
  function suggestBrand(brand){const hint=Object.hasOwn(brandHints,key(brand))?brandHints[key(brand)]:null;return hint?{...hint,requiresConfirmation:true,jurisdiction:"Estados Unidos"}:null;}
  function strength(value,unit){
    const v=String(value??"").trim().replace(",",".");const u=String(unit??"").trim().replace(/μ/g,"µ");
    if(!/^\d+(?:\.\d+)?$/.test(v)||!Number.isFinite(Number(v))||Number(v)<=0||!["mg","g","µg","mcg","mg/mL","mg/5 mL","mL","UI","µg/dosis","UI/mL","%","mmol","mEq"].includes(u))return null;
    const factor=u==="g"?1000:u==="µg"||u==="mcg"?0.001:1;if(!Number.isFinite(Number(v)*factor))return null;return {value:Number(v),unit:u,normalizedValue:Number(v)*factor,normalizedUnit:factor!==1?"mg":u};
  }
  // RxNorm Oral Tablet (Caplet): https://www.nlm.nih.gov/research/umls/rxnorm/docs/2016/appendix2.html
  const tabletForms=new Set(["tableta","tabletas","tablet","tablets","comprimido","comprimidos","comprimido recubierto","comprimidos recubiertos","film-coated tablet","film-coated tablets","caplet","caplets","capleta","capletas","comprime","comprimes","comprimes oblongs"]);
  function route(m){const k=key(m.route);if(k)return ["oral","via oral","by mouth","voie orale"].includes(k)?"oral":"other";return tabletForms.has(key(m.form))||["capsula","capsulas","capsule","capsules","gelule","gelules"].includes(key(m.form))?"oral":"unknown";}
  const supported=new Set(Object.values(aliases));
  const referenceKeys=new Set(rules.map(x=>JSON.stringify(x)));
  function validRule(x){return !!x&&referenceKeys.has(JSON.stringify(x))&&!!x.reference?.section&&/^https:\/\//.test(x.reference.url)&&/^\d{4}-\d{2}-\d{2}$/.test(x.reference.verifiedAt);}
  function evaluate(input,library=rules){
    try{
      if(!input||!Array.isArray(input.medications)||!Array.isArray(library)||library.length!==rules.length||new Set(library.map(x=>x.id)).size!==rules.length||!library.every(validRule))throw Error("invalid reference or request");
      const findings=[],seen=new Set(), meds=[], active=input.medications.filter(x=>x?.archived!==true&&(!x?.treatmentStatus||x.treatmentStatus==="taking"||x.treatmentStatus==="proposed")), ids=new Set();
      const add=f=>{if(!seen.has(f.id)){seen.add(f.id);findings.push(f);}};
      const info=(id,type,explanation)=>add({id,type,combination:type==="unsupported"?"Medicamento fuera de cobertura":"Información por confirmar",explanation,rationale:"La biblioteca no permite completar esta parte de la revisión.",question:"¿Podemos revisar los datos de mis medicamentos y antecedentes?",reference:null,limitations:limitation,severity:"not-graded",medications:[]});
      for(const m of active){
        if(!m||typeof m.id!=="string"||!m.id.trim()||ids.has(m.id))throw Error("invalid or duplicate medication ID");
        ids.add(m.id);
        if(m.confirmed!==true||!Array.isArray(m.ingredients)||!m.ingredients.length){info("unconfirmed:"+m.id,"insufficient","Confirma los principios activos y sus concentraciones.");continue;}
        const r=route(m);if(r!=="oral")info("route:"+m.id,"insufficient","Confirma la vía de administración; esta biblioteca solo cubre uso oral.");
        const entries=[];
        for(const [i,a] of m.ingredients.entries()){
          const n=normalize(a?.name), s=strength(a?.strength,a?.unit);
          if(!s){info("strength:"+m.id+":"+i,"insufficient","Falta confirmar una concentración y unidad válidas.");}
          if(!n||!supported.has(n)){info("unsupported:"+m.id+":"+i,"unsupported","Este principio activo no está cubierto por las referencias disponibles.");continue;}
          if(a.confirmed===false){info("ingredient:"+m.id+":"+i,"insufficient","Confirma el principio activo.");continue;}
          if(s&&r==="oral")entries.push({ingredient:n,originalName:a.name,strength:s});
        }
        if(new Set(entries.map(e=>e.ingredient)).size!==entries.length){info("conflict:"+m.id,"insufficient","Hay principios activos repetidos dentro del mismo registro. Revisa la captura.");continue;}
        meds.push({id:m.id,brand:typeof m.brand==="string"?m.brand:"",route:r,form:key(m.form),ingredients:entries});
      }
      if(!active.length)info("medications:missing","insufficient","Agrega y confirma tus medicamentos.");
      const history=input.history;
      const conditions=Array.isArray(history?.conditions)?history.conditions:[];
      const allergies=Array.isArray(history?.allergies)?history.allergies:[];
      const acceptedCondition=c=>c&&c.source==="clinician"&&c.confirmed===true&&c.present!==false&&typeof c.code==="string"&&!!c.code.trim()&&!conditions.some(other=>other?.code===c.code&&other.source==="clinician"&&other.present===false);
      const dateValid=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d&&d<=verifyDate;
      const validEpisode=e=>e&&e.code==="peptic-ulcer"&&e.source==="clinician"&&e.confirmed===true&&e.status==="resolved"&&typeof e.episodeId==="string"&&!!e.episodeId.trim()&&typeof e.documentId==="string"&&!!e.documentId.trim()&&dateValid(e.occurredAt)&&dateValid(e.confirmedAt)&&e.confirmedAt>=e.occurredAt;
      const episodes=Array.isArray(history?.episodes)?history.episodes:[];
      const ulcerEpisodes=episodes.filter(validEpisode);
      const distinctUlcers=[];for(const ep of ulcerEpisodes){if(!distinctUlcers.some(x=>x.episodeId===ep.episodeId||x.documentId===ep.documentId||x.occurredAt===ep.occurredAt))distinctUlcers.push(ep);}
      const recurrent=distinctUlcers.length>=2&&!conditions.some(x=>x?.code==="recurrent-peptic-ulcer"&&x.source==="clinician"&&x.present===false);
      if(episodes.some(x=>!validEpisode(x))||(conditions.some(x=>x?.code==="recurrent-peptic-ulcer")&&!recurrent))info("history:episodes","insufficient","Los episodios de úlcera registrados requieren revisión de sus fechas y fuentes.");
      if(ulcerEpisodes.length===1||conditions.some(x=>x?.code==="peptic-ulcer"&&acceptedCondition(x)))info("history:ulcer","insufficient","El antecedente de úlcera requiere revisión clínica; esta regla solo evalúa episodios recurrentes confirmados.");
      const acceptedAllergy=a=>a&&a.confirmed===true&&a.present!==false&&["clinician","patient"].includes(a.source)&&typeof a.ingredient==="string"&&!!a.ingredient.trim()&&!allergies.some(other=>other?.ingredient&&key(other.ingredient)===key(a.ingredient)&&["clinician","patient"].includes(other.source)&&other.present===false);
      if(history?.conditionsReviewed!==true||!Array.isArray(history.conditions)||conditions.some(c=>!acceptedCondition(c)))info("history:conditions","insufficient","Los antecedentes médicos están incompletos o requieren confirmación.");
      if(history?.medicationsReviewed===false)info("history:medications","insufficient","Falta revisar la lista actual de medicamentos.");
      if(history?.allergiesReviewed!==true||!Array.isArray(history.allergies)||allergies.some(a=>!acceptedAllergy(a)))info("history:allergies","insufficient","Falta confirmar los antecedentes de alergias.");
      const sleepConfirmed=conditions.some(c=>acceptedCondition(c)&&c.code==="sleep-apnoea");
      const contextEvidence=sleepContext(history?.context);
      const candidates=n=>meds.filter(m=>m.ingredients.some(a=>a.ingredient===n));
      for(const x of library){
        const a=candidates(x.ingredients[0]);if(!a.length)continue;
        let match=[];
        if(x.type==="interaction"){
          const b=candidates(x.ingredients[1]);const pairs=a.flatMap(m=>b.filter(n=>n.id!==m.id).map(n=>[m,n]));
          // One confirmed combination product also establishes concurrent ingredients.
          const same=a.filter(m=>b.some(n=>n.id===m.id));if(pairs.length||same.length)match=[...a,...b];
        }else if(x.type==="duplicate"){if(a.length>1)match=a;}
        else if(x.id==="MS-CON-004"||x.id==="MS-CTX-001"){const applicable=a.filter(m=>tabletForms.has(m.form)&&m.ingredients.some(i=>i.ingredient==="diazepam"&&i.strength.normalizedUnit==="mg"&&i.strength.normalizedValue===5));if(x.id==="MS-CON-004"&&sleepConfirmed)match=applicable;if(x.id==="MS-CTX-001"&&!sleepConfirmed&&contextEvidence.relevant)match=applicable;if(x.id==="MS-CTX-001"&&!sleepConfirmed&&!contextEvidence.relevant&&contextEvidence.validNights<3)info("context:sleep","insufficient","Los registros de sueño disponibles son insuficientes para esta revisión contextual.");if(!applicable.length)info("context:diazepam-form","insufficient","La referencia de diazepam verificada corresponde a tabletas orales de 5 mg.");}
        else if(x.id==="MS-CON-003"){if(recurrent)match=a.filter(m=>tabletForms.has(m.form)&&m.ingredients.some(i=>i.ingredient==="ibuprofen"&&i.strength.normalizedUnit==="mg"&&i.strength.normalizedValue===400));if(recurrent&&!match.length)info("history:ulcer-form","insufficient","El antecedente de úlcera requiere revisión para esta presentación; la ficha verificada corresponde a comprimidos orales de 400 mg.");}
        else if(x.condition&&conditions.some(c=>acceptedCondition(c)&&c.code===x.condition))match=a;
        else if(x.allergy&&allergies.some(a=>acceptedAllergy(a)&&normalize(a.ingredient)===x.allergy))match=a;
        if(match.length)add({...x,...(x.id==="MS-CON-003"?{conditionEvidence:distinctUlcers.map(ep=>({...ep}))}:{}),...(x.id==="MS-CTX-001"?{contextEvidence,additionalReferences:sleepReferences}:{}),medications:[...new Map(match.map(m=>[m.id,m])).values()].sort((a,b)=>a.id.localeCompare(b.id))});
      }
      const priority={contraindication:0,interaction:1,contextual:2,precaution:3,duplicate:4,insufficient:5,unsupported:5};findings.sort((a,b)=>priority[a.type]-priority[b.type]);
      const clinical=findings.some(f=>["interaction","precaution","contraindication","duplicate","contextual"].includes(f.type));
      const status=clinical?"findings":findings.length?"insufficient":"no-match";
      return {status,findings,version,limitation,message:status==="no-match"?coverage:status==="insufficient"?"No se pudo completar la revisión con los datos y referencias disponibles.": "Encontramos información que conviene revisar.",complete:false};
    }catch{return {status:"unavailable",findings:[],version,limitation,message:"No pudimos revisar tus medicamentos en este momento. Inténtalo de nuevo o consulta a tu farmacéutico.",complete:false};}
  }
  function scannerAdapter({candidate,medications,conditions,history,historicalMedications=[]}){
    if(!candidate||!Array.isArray(medications))return evaluate(null); let candidateId=candidate.id||"scanner-candidate"; if(!candidate.id)while(medications.some(m=>m.id===candidateId))candidateId+="-new"; const historicalContext=Array.isArray(historicalMedications)?historicalMedications.filter(m=>m&&typeof m.id==='string'&&['completed','stopped','paused','unknown'].includes(m.treatmentStatus)).map(m=>JSON.parse(JSON.stringify(m))):[]; const evaluated=evaluate({medications:[...medications.filter(m=>m.id!==candidateId),{...candidate,id:candidateId}],history:history||{conditions,conditionsReviewed:false,allergiesReviewed:false}});const result={...evaluated,historicalContext,...(historicalContext.length&&evaluated.status==='no-match'?{status:'insufficient',message:'Hay tratamientos anteriores o pausados cuya relevancia clínica requiere revisión.'}:{})};
    // Scanner v0 accepts only four types and empty findings on non-findings states.
    return {...result,allFindings:result.findings,findings:result.status==="findings"?result.findings.map(f=>({...f,clinicalType:f.type,type:f.type==="duplicate"?"precaution":f.type==="unsupported"?"insufficient":f.type})):[]};
  }
  function voiceFinding(result,id){
    if(!result||result.version!==version||result.status!=="findings")return {available:false,message:result?.message||"No hay una alerta verificada para explicar.",limitation};
    const f=result.findings.find(f=>f.id===id&&validRule(Object.fromEntries(Object.keys(rules[0]).map(k=>[k,f[k]]))));
    if(!f)return {available:false,message:"No hay una alerta verificada para explicar.",limitation};
    return {available:true,finding:JSON.parse(JSON.stringify(f)),limitation,policy:"Explica solo esta alerta; no cambies su clasificación, no agregues hallazgos ni recomiendes iniciar, suspender o ajustar medicamentos."};
  }
  // Freeze source objects to prevent accidental modifications by consuming UI.
  function freeze(o){if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
  rules.forEach(freeze);freeze(rules);
  return {version,coverage,limitation,rules,normalize,strength,suggestBrand,evaluate,scannerAdapter,voiceFinding};
}
export const safetyEngine = createEngine();
