/* Per-view fictional scanner → canonical safety engine → voice Services adapter. */
export function createSafetyHandoff(engine,{patientId,fictional,history,baseServices}={}){
  if(patientId!=="mariana-demo"||fictional!==true)throw Error("Solo se permite el perfil ficticio de Mariana.");
  let report=null,revision=0;
  const unavailable=(status="missing")=>({status,text:status==="unavailable"?"No pude consultar esa alerta por ahora.":status==="unsupported"?"Esa función aún no está disponible.":"No tengo una alerta verificada para explicar."});
  const clone=x=>JSON.parse(JSON.stringify(x));
  function clear(){report=null;revision++;}
  function accept(result){
    clear();
    if(!result||result.version!==engine.version||!Array.isArray(result.allFindings||result.findings))return;
    report=clone({...result,findings:result.allFindings||result.findings});
  }
  function scannerAdapter(request){
    clear();
    try{
      const result=engine.scannerAdapter({...request,history:typeof history==="function"?history():history??request.history});
      accept(result);
      return result;
    }catch{return engine.evaluate(null);}
  }
  function open(finding){
    if(!report||typeof finding?.id!=="string")return null;
    const payload=engine.voiceFinding(report,finding.id);
    if(!payload.available)return null;
    // Only an exact result from this review may open a voice session. Legacy scanner
    // maps duplicate → precaution; its clinicalType preserves the original category.
    const canonical=payload.finding;
    if((finding.clinicalType||finding.type)!==canonical.type||finding.explanation!==canonical.explanation||finding.question!==canonical.question||finding.reference?.url!==canonical.reference?.url||JSON.stringify(finding.medications)!==JSON.stringify(canonical.medications))return null;
    const id=canonical.id,issuedRevision=revision;
    const read=(tool,requestedId)=>{
      if(revision!==issuedRevision||!report)return unavailable("unavailable");
      if(tool!=="getMedicationSafetyFinding"&&tool!=="preparePharmacistQuestion")return baseServices?.read(tool,requestedId)??unavailable("unsupported");
      if(requestedId!==id)return unavailable();
      const current=engine.voiceFinding(report,id);
      if(!current.available)return unavailable(report.status==="unavailable"?"unavailable":"missing");
      const f=current.finding;
      const labels={interaction:"Interacción",contraindication:"Contraindicación",precaution:"Precaución",duplicate:"Principio activo repetido"};
      if(tool==="preparePharmacistQuestion")return {status:"ok",text:"Claro. Te preparé una pregunta.",card:{title:"Pregunta para tu farmacéutico",body:f.question,url:f.reference.url,source:f.reference.title}};
      return {status:"ok",text:f.explanation,card:{title:f.combination+" · "+labels[f.type],body:f.explanation+" "+f.limitations+" "+f.reference.applicability,url:f.reference.url,source:f.reference.title+" · "+f.reference.section+" · "+f.reference.verifiedAt},data:{finding:f,confirmation:"confirmed-fictional",source:"medication-safety",version:engine.version,limitations:current.limitation,policy:current.policy}};
    };
    return {entry:{kind:"safety",id},services:{read}};
  }
  function openReview(){
    if(!report||report.status!=="findings")return null;
    const ids=report.findings.map(f=>f.id).filter(id=>engine.voiceFinding(report,id).available);
    if(!ids.length)return null;
    const revisionAtOpen=revision,id="medication-safety-review";
    const read=(tool,requestedId)=>{
      if(revision!==revisionAtOpen||!report)return unavailable("unavailable");
      if(tool!=="getMedicationSafetyFinding"&&tool!=="preparePharmacistQuestion")return baseServices?.read(tool,requestedId)??unavailable("unsupported");
      if(requestedId!==id)return unavailable();
      const findings=ids.map(id=>engine.voiceFinding(report,id)).filter(p=>p.available).map(p=>p.finding);
      if(findings.length!==ids.length)return unavailable("unavailable");
      const question=findings.length===2&&findings.some(f=>f.id==="MS-CON-003")&&findings.some(f=>f.id==="MS-DDI-001")?"Estoy tomando warfarina y tengo antecedentes de dos úlceras pépticas confirmadas. ¿Podemos revisar qué opciones tengo para aliviar el dolor considerando ambos riesgos?":findings.map(f=>f.question).join("\n");
      if(tool==="preparePharmacistQuestion")return {status:"ok",text:"Claro. Te preparé una pregunta.",card:{title:"Pregunta para tu médico o farmacéutico",body:question},data:{findings,question}};
      const body=findings.map(f=>f.combination+": "+f.explanation).join("\n\n");
      return {status:"ok",text:body,card:{title:"Revisión de seguridad de medicamentos",body:body+"\n\n"+engine.limitation,source:findings.map(f=>f.reference.organisation+" · "+f.reference.verifiedAt).join("\n"),url:findings[0].reference.url},data:{findings,question,references:findings.map(f=>f.reference),version:engine.version,limitation:engine.limitation}};
    };
    return {entry:{kind:"safety",id},services:{read}};
  }
  return {scannerAdapter,open,openReview,clear};
}
