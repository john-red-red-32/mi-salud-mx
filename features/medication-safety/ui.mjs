import {translateSafety} from './translations.mjs';
export function renderSafety(result,options={}){
 const doc=options.document||globalThis.document,t=options.translate||((x)=>translateSafety(x,options.locale));
 const el=(tag,content,cls)=>{const e=doc.createElement(tag);if(content)e.textContent=t(content);if(cls)e.className=cls;return e;};
 const block=el("section",null,"ms-safety");block.setAttribute("aria-label",t("Revisión de seguridad de medicamentos"));block.setAttribute("aria-live","polite");
 const canonical={...result,findings:result.allFindings||result.findings||[]};
 const labels={interaction:"Interacción documentada",contraindication:"Contraindicación",precaution:"Precaución documentada",duplicate:"Principio activo repetido"};
 const order={contraindication:0,interaction:1,precaution:2,duplicate:3};
 const clinical=canonical.findings.filter(f=>Object.hasOwn(labels,f.type)).sort((a,b)=>order[a.type]-order[b.type]);
 const gaps=canonical.findings.filter(f=>!Object.hasOwn(labels,f.type));
 block.append(el("h2","Revisión de seguridad de medicamentos"),el("p",clinical.length===2&&clinical.some(f=>f.id==="MS-CON-003")&&clinical.some(f=>f.id==="MS-DDI-001")?"Encontramos dos aspectos importantes relacionados con tus medicamentos y tu historial médico.":result.message,"ms-safety-message"));
 for(const f of clinical){
  const article=el("article",null,"ms-safety-card");article.dataset.category=f.type;
  const icon=el("span","!", "ms-safety-icon");icon.setAttribute("aria-hidden","true");
  article.append(icon,el("p",labels[f.type],"ms-safety-kind"),el("h3",f.combination),el("p",f.id==="MS-DDI-001"?f.explanation.split(" Consulta con")[0]:f.explanation),el("p",f.type==="contraindication"?"De tu historial médico":"De tus medicamentos registrados","ms-safety-origin"));
  if(f.reference){
   const details=el("details",null,"ms-safety-evidence");
   details.append(el("summary","Consultar evidencia clínica"),el("p",f.rationale),el("p",f.reference.organisation),el("p",f.reference.jurisdiction),el("p",f.reference.section),el("p",f.reference.date+" · "+f.reference.verifiedAt),el("p",f.reference.applicability),el("p",f.limitations));
   if(/^https:\/\/(?:dailymed\.nlm\.nih\.gov|www\.fda\.gov|cima\.aemps\.es)\//.test(f.reference.url)){const a=el("a","Consultar referencia original");a.href=f.reference.url;a.target="_blank";a.rel="noopener noreferrer";details.append(a);}
   article.append(details);
  }
  block.append(article);
 }
 if(gaps.length){const details=el("details",null,"ms-safety-gaps");details.append(el("summary","Información pendiente de revisar"));for(const f of gaps){details.append(el("p",f.explanation));}block.append(details);}
 if(clinical.length){const next=el("div",null,"ms-safety-next");next.append(el("h3","Próximo paso"),el("p",clinical.some(f=>f.id==="MS-CON-003"||f.id==="MS-DDI-001")?"Consulta con tu médico o farmacéutico antes de empezar a tomar el ibuprofeno.":"Comenta estos hallazgos con tu médico o farmacéutico."));
  const payloads=clinical.map(f=>options.voiceFinding?.(canonical,f.id)).filter(p=>p?.available);
  if(payloads.length&&(options.onExplainReview||options.onExplain)){const b=el("button","Hablar con Mi Salud","ms-safety-explain");b.type="button";b.addEventListener("click",()=>{if(options.onExplainReview)options.onExplainReview();else if(payloads.length===1)options.onExplain(payloads[0]);});if(options.onExplainReview||payloads.length===1)next.append(b);}
  if(options.contacts?.length){const status=el("p",null,"ms-safety-contact-status");status.setAttribute("role","status");for(const c of options.contacts){if(!["doctor","pharmacy"].includes(c.kind)||c.fictional!==true)continue;const b=el("button",c.kind==="doctor"?"Llamar a mi médico":"Llamar a mi farmacia","ms-safety-contact");b.type="button";b.addEventListener("click",()=>{status.textContent=t("Contacto ficticio · no se realizará una llamada.")+" "+c.name;});next.append(b);}next.append(status);}
  block.append(next);
 }
 block.append(el("p",result.limitation,"ms-safety-coverage"));return block;
}
