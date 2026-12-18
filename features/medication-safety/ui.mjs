/* Dependency-free DOM view; pass canonical SafetyResult and the engine voiceFinding function. */
export function renderSafety(result,options={}){
  const doc=options.document||globalThis.document;
  const el=(tag,content,cls)=>{const e=doc.createElement(tag);if(content)e.textContent=content;if(cls)e.className=cls;return e;};
  const block=el("section",null,"ms-safety");block.setAttribute("aria-label","Revisión de medicamentos");block.setAttribute("aria-live","polite");
  const title=el("h2","Revisión de medicamentos");block.append(title,el("p",result.message,"ms-safety-message"));
  const canonical={...result,findings:result.allFindings||result.findings};
  const labels={interaction:"Posible interacción",contraindication:"Contraindicación documentada",precaution:"Precaución documentada",duplicate:"Principio activo repetido",insufficient:"Información insuficiente",unsupported:"Fuera de cobertura"};
  for(const f of canonical.findings){
    const article=el("article",null,"ms-safety-card");article.dataset.category=f.type;
    article.append(el("p",labels[f.type]||"Información por revisar","ms-safety-kind"),el("h3",f.combination),el("p",f.explanation));
    if(f.question){const q=el("div",null,"ms-safety-question");q.append(el("strong","Pregunta para tu médico o farmacéutico"),el("p",f.question));article.append(q);}
    if(f.reference){
      const details=el("details",null,"ms-safety-evidence");
      details.append(el("summary","Ver evidencia clínica"),el("p",f.rationale),el("p",f.reference.organisation+" · "+f.reference.jurisdiction),el("p",f.reference.section),el("p","Fecha de la fuente: "+f.reference.date+" · Verificada: "+f.reference.verifiedAt),el("p",f.reference.applicability),el("p",f.limitations));
      if(/^https:\/\/(?:dailymed\.nlm\.nih\.gov|www\.fda\.gov)\//.test(f.reference.url)){const link=el("a",f.reference.title);link.href=f.reference.url;link.target="_blank";link.rel="noopener noreferrer";details.append(link);}
      article.append(details);
      const payload=options.voiceFinding?.(canonical,f.id);
      if(payload?.available){const button=el("button","Explícame esta alerta","ms-safety-explain");button.type="button";button.addEventListener("click",()=>{if(options.onExplain)options.onExplain(payload);else details.open=!details.open;});article.append(button);}
    }
    block.append(article);
  }
  block.append(el("p",result.limitation,"ms-safety-coverage"));
  return block;
}
