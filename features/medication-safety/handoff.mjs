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
      // Dated inactive episodes are contextual only: the current verified library has no persistence/washout rules.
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
      if(tool!=="getMedicationSafetyFinding"&&tool!=="preparePharmacistQuestion"&&tool!=="prepareConsultationSummary")return baseServices?.read(tool,requestedId)??unavailable("unsupported");
      if(requestedId!==id)return unavailable();
      const current=engine.voiceFinding(report,id);
      if(!current.available)return unavailable(report.status==="unavailable"?"unavailable":"missing");
      const f=current.finding;
      const labels={interaction:"Interacción",contraindication:"Contraindicación",precaution:"Precaución",contextual:"Revisión contextual",duplicate:"Principio activo repetido"};
      if(tool==="prepareConsultationSummary"&&f.contextEvidence){const e=f.contextEvidence;const body=[f.combination,f.explanation,"SpO₂ < 90%: "+e.belowMinutes+"/"+e.recordedMinutes+" min ("+e.percentBelow+"%); "+e.validNights+"/7 noches.", "Ronquidos: "+e.snoringNights+"/"+e.snoringObservedNights+" noches.",e.hematocrit?"Hematocrito: "+e.hematocrit.value+"% · "+e.hematocrit.measuredAt+" · "+e.hematocrit.documentId:"Hematocrito: sin resultado confirmado.",f.rationale,f.limitations,f.question,...[f.reference,...f.additionalReferences].map(r=>r.title+" — "+r.url)].join("\n");return {status:"ok",text:"Te preparé un resumen para llevar a tu consulta.",card:{title:"Resumen para consulta",body,url:f.reference.url,source:f.reference.title},data:{finding:f,summary:body}};}
      if(tool==="prepareConsultationSummary")return baseServices?.read(tool,requestedId)??unavailable("unsupported");
      if(tool==="preparePharmacistQuestion")return {status:"ok",text:"Claro. Te preparé una pregunta.",card:{title:"Pregunta para tu farmacéutico",body:f.question,url:f.reference.url,source:f.reference.title}};
      return {status:"ok",text:f.explanation+(f.contextEvidence?" "+f.rationale:""),card:{title:f.combination+" · "+labels[f.type],body:f.explanation+" "+(f.contextEvidence?f.rationale+" ":"")+f.limitations+" "+f.reference.applicability,url:f.reference.url,source:f.reference.title+" · "+f.reference.section+" · "+f.reference.verifiedAt},data:{finding:f,confirmation:"confirmed-fictional",source:"medication-safety",version:engine.version,limitations:current.limitation,policy:current.policy}};
    };
    return {entry:{kind:"safety",id},services:{read}};
  }
  return {scannerAdapter,open,clear};
}
