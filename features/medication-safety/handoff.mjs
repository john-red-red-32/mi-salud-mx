import {localizedFinding,field,safetyText} from './localization.mjs';
/* Per-view fictional scanner → canonical safety engine → voice Services adapter. */
export function createSafetyHandoff(engine,{patientId,fictional,history,baseServices}={}){
  if(patientId!=="mariana-demo"||fictional!==true)throw Error("Solo se permite el perfil ficticio de Mariana.");
  let report=null,revision=0;
  const unavailable=(status="missing")=>({status,text:safetyText(status==="unavailable"?"handoff.unavailable":status==="unsupported"?"handoff.unsupported":"ui.missing")});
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
      const local=localizedFinding(f);
      if(tool==="prepareConsultationSummary"&&f.contextEvidence){const e=f.contextEvidence;const localized=localizedFinding(f);const body=[localized.title,localized.body,localized.question,...localized.references.map(r=>r.title+" — "+r.url)].join("\n");return {status:"ok",text:safetyText("ui.summaryReady"),card:{title:safetyText("ui.summary"),body,url:f.reference.url,source:f.reference.title},data:{finding:f,summary:body}};}
      if(tool==="prepareConsultationSummary")return baseServices?.read(tool,requestedId)??unavailable("unsupported");
      if(tool==="preparePharmacistQuestion")return {status:"ok",text:safetyText("handoff.questionReady"),card:{title:safetyText("ui.question"),body:localizedFinding(f).question,url:f.reference.url,source:f.reference.title},data:{finding:f}};
      return {status:"ok",text:field(f,"explanation")+(f.contextEvidence?" "+field(f,"rationale"):""),card:{title:field(f,"combination")+" · "+safetyText("handoff."+f.type),body:f.contextEvidence?local.body:field(f,"explanation")+" "+field(f,"limitations")+" "+(safetyText(f.id+".reference.applicability")||f.reference.applicability),url:f.reference.url,source:f.reference.title+" · "+(safetyText(f.id+".reference.section")||f.reference.section)+" · "+f.reference.verifiedAt},data:{finding:f,confirmation:"confirmed-fictional",source:"medication-safety",version:engine.version,limitations:current.limitation,policy:current.policy}};
    };
    return {entry:{kind:"safety",id},services:{read}};
  }
  return {scannerAdapter,open,clear};
}
