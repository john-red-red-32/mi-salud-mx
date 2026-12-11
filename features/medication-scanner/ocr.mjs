// Local OCR: extracted text is a candidate, not a clinical fact.
const names=[['ibuprofeno',/ibuprofen(?:o)?\b/i],['paracetamol',/\b(?:paracetamol|acetaminof[eé]n|acetaminophen)\b/i],['amoxicilina',/\b(?:amoxicilina|amoxicillin|amoxycillin)\b/i],['ácido clavulánico',/(?:[aá]cido clavul[aá]nico|clavulanic acid|clavulanato)\b/i],['metformina',/\bmetformin(?:a)?\b/i],['loratadina',/\bloratadin[ae]?\b/i],['omeprazol',/\bomeprazol[e]?\b/i],['warfarina',/\bwarfarin[a]?\b/i],['naproxeno',/\bnaproxen[o]?\b/i],['cetirizina',/\bcetirizin[ae]\b/i],['diclofenaco',/\bdiclofenac[o]?\b/i],['ácido acetilsalicílico',/(?:\baspirin[a]?|[aá]cido acetilsalic[ií]lico)\b/i],['pregabalina',/\bpregabalin[a]?\b/i],['gabapentina',/\bgabapentin[a]?\b/i],['sulfametoxazol',/\b(?:sulfametoxazol|sulfamethoxazole)\b/i],['trimetoprima',/\b(?:trimetoprim[a]?|trimethoprim)\b/i],['salbutamol',/\bsalbutamol\b/i],['azitromicina',/\b(?:azitromicina|azithromycin)\b/i]];
const amounts=/(\d+(?:[.,]\d+)?)\s*(mg\s*\/\s*5\s*ml|mg\s*\/\s*ml|[µμu]g|mcg|mg|g|UI\s*\/\s*ml|UI|%)(?![\p{L}\d])/giu;
const unit=s=>s.replace(/\s/g,'').replace(/^(mcg|ug|μg)$/i,'µg').replace(/\/5ml$/i,'/5 mL').replace(/\/ml$/i,'/mL').replace(/^MG/i,'mg');
const uniq=a=>[...new Set(a.filter(Boolean))];
const lines=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
const strengths=s=>Array.from(s.matchAll(amounts),x=>x[1]+'|'+unit(x[2]));
// A formulation qualifier can separate the printed ingredient from its strength.
// Only traverse a small contiguous label block, never unrelated instructions or another ingredient.
const releaseQualifier=/^(?:[\s|\\—–\-:]*)(?:(?:sustained|extended|prolonged|controlled|modified|delayed|slow|immediate)\s+release|liberaci[oó]n\s+(?:prolongada|sostenida|controlada|modificada|retardada|inmediata)|(?:SR|XR|ER|CR|LP|MR|DR))[\s|\\—–\-:.]*$/i;
const dosageFormLine=/^[\s|\\—–\-:]*((?:film[\s-]+coated\s+)?(?:tabletas?|tablets?|comprimidos?|caplets?|capletas?|c[aá]psulas?|capsules?|suspensi[oó]n|suspension|soluci[oó]n|solution))\b/i;
function labelledBlockStrengths(ls,pattern){
 const values=[];
 for(let i=0;i<ls.length;i++){
  const l=ls[i];if(!pattern.test(l)||instructionLine.test(l))continue;
  const m=l.match(pattern),tail=l.slice(m.index+m[0].length);
  if(tail.trim()&&!releaseQualifier.test(tail))continue;
  let j=i+1;
  while(j<ls.length&&j<=i+3&&releaseQualifier.test(ls[j]))j++;
  if(j>i+3||j>=ls.length||instructionLine.test(ls[j]))continue;
  const next=ls[j];if(!dosageFormLine.test(next)||names.some(([,re])=>re.test(next)))continue;
  const printed=uniq(strengths(next));if(printed.length===1)values.push(printed[0]);
 }
 return uniq(values);
}
export function extractMedication(pages){
 const pack=pages.filter(p=>p.kind==='package'&&p.confidence>=45);const ls=pack.flatMap(p=>lines(p.text));const text=ls.join('\n');const uncertainty=[],ingredients=[];
 for(const [name,pattern] of names){
  const matches=ls.filter(l=>pattern.test(l));if(!matches.length)continue;
  const values=uniq(matches.flatMap(l=>{const m=l.match(pattern);let tail=l.slice(m.index+m[0].length);for(const [other,re] of names){if(other!==name){const next=tail.match(re);if(next)tail=tail.slice(0,next.index);}}return strengths(tail);}));
  if(!values.length)values.push(...labelledBlockStrengths(ls,pattern));
  if(!values.length&&names.filter(([,p])=>p.test(text)).length===1){const adjacent=ls.flatMap((l,i)=>pattern.test(l)?[ls[i-1]||'',ls[i+1]||'']:[]);const a=uniq(adjacent.flatMap(strengths));if(a.length===1)values.push(a[0]);}
  const [strength='',u='']=values.length===1?values[0].split('|'):[];if(!strength)uncertainty.push('Concentración de '+name+': confirma en el empaque.');
  ingredients.push({name,strength,unit:u});
 }
 if(!ingredients.length){for(const l of ls){const m=l.match(/(?:principio activo|sustancia activa|active ingredient)\s*[:\-]\s*([\p{L}][\p{L}\s\-]{2,45}?)\s+(\d+(?:[.,]\d+)?)\s*(mg|g|µg)\b/iu);if(m)ingredients.push({name:m[1].trim(),strength:m[2],unit:m[3]});}}
 if(!ingredients.length)uncertainty.push('No se identificó el principio activo con suficiente claridad. Captúralo manualmente.');
 const one=(items,key)=>{const vals=uniq(items);if(vals.length>1)uncertainty.push(key+': hay valores distintos; confirma el correcto.');return vals.length===1?vals[0]:''};
 const forms=uniq(ls.flatMap(l=>[/\b(?:tabletas?|tablets?|comprimidos?)\b/i.test(l)?'Tabletas':'',/\b(?:caplets?|capletas?)\b/i.test(l)?'Capletas':'',/\b(?:c[aá]psulas?|capsules?)\b/i.test(l)?'Cápsulas':'',/\b(?:suspensi[oó]n|suspension)\b/i.test(l)?'Suspensión':'',/\b(?:soluci[oó]n|solution)\b/i.test(l)?'Solución':'']));
 const rx=pages.filter(p=>p.kind==='prescription'&&p.confidence>=45).flatMap(p=>lines(p.text));
 const directions=rx.filter(l=>/\b(?:cada|tomar|dosis|durante|v[ií]a|oral|aplicar|veces al d[ií]a|si es necesario|alimentos|take|daily)\b/i.test(l));
 const dose=one(directions.flatMap(l=>[l.match(/\b(?:tomar|dosis\s*:?)\s+(\d+(?:[.,]\d+)?\s+(?:tabletas?|c[aá]psulas?|mL|mg))\b/i)?.[1]]),'Dosis');
 const frequency=one(directions.flatMap(l=>[l.match(/\b(?:cada\s+\d+\s+horas?|\d+\s+veces al d[ií]a|una vez al d[ií]a)\b/i)?.[0]]),'Frecuencia');
 const duration=one(directions.flatMap(l=>[l.match(/\bdurante\s+\d+\s+(?:d[ií]as?|semanas?|meses?)\b/i)?.[0]]),'Duración');
 const route=one(ls.flatMap(l=>[l.match(/\b(?:v[ií]a|route)\s*[:\-]?\s*(oral|intramuscular|intravenosa|t[oó]pica|subcut[aá]nea|inhalatoria)\b/i)?.[1]]),'Vía');
 const quantity=one(ls.flatMap(l=>Array.from(l.matchAll(/\b(\d{1,4})\s*(?:tabletas?|tablets?|comprimidos?|caplets?|capletas?|c[aá]psulas?|capsules?)\b/gi),m=>String(Number(m[1])))),'Cantidad del envase');
 const brand=one(ls.flatMap(l=>[l.match(/^(?:marca|nombre comercial|brand)\s*:\s*(.{2,60})$/i)?.[1],l.match(/\b(Panadol|Tempra|Advil|Motrin|Tylenol|Glucophage|Augmentin)\b/i)?.[1]]),'Marca');
 const manufacturer=one(ls.flatMap(l=>[l.match(/^(?:fabricado por|fabricante|manufactured by|laboratorio)\s*[:\-]?\s*(.{2,80})$/i)?.[1]]),'Fabricante');
 const expiry=one(ls.flatMap(l=>{const m=l.match(/(?:cad(?:ucidad)?|exp(?:iry)?)\.?\s*[:\-]?\s*(0[1-9]|1[0-2])[\/\-](20\d{2})/i);return m?[m[2]+'-'+m[1]]:[];}),'Caducidad');
 const batch=one(ls.flatMap(l=>[l.match(/\b(?:lote|batch|lot)\s*[:\-]\s*([A-Z0-9-]{3,30})/i)?.[1]]),'Lote');
 if(pages.some(p=>p.confidence<45))uncertainty.push('Una o más fotografías tienen texto poco legible. Retoma la foto o revisa manualmente.');
 if(rx.length&&!directions.length)uncertainty.push('No se identificaron indicaciones personalizadas con claridad.');
 return {brand,generic:ingredients.map(i=>i.name).join(' + '),ingredients,form:one(forms,'Presentación'),manufacturer,quantity,expiry,batch,route,source:'extracted',dose,frequency,duration,prescribedInstructions:directions.join('\n').slice(0,1000),prescriber:one(rx.flatMap(l=>[l.match(/^(?:m[eé]dico|prescriptor|Dr\.?|Dra\.?)\s*[:\-]?\s*(.{2,80})$/i)?.[1]]),'Profesional'),uncertainty,ocrPages:pages.map(p=>({kind:p.kind,confidence:Math.round(p.confidence),text:p.kind==='package'?p.text.slice(0,5000):lines(p.text).filter(l=>/\b(?:cada|tomar|dosis|durante|v[ií]a|oral|aplicar|veces|conservar|almacenar|storage|take|daily|alimentos)\b/i.test(l)).join('\n').slice(0,2000)}))};
}
// A clearly printed strength is a suggestion for patient confirmation, not a verified dose.
const formWords=/(?:\b(?:tabletas?|tablets?|comprimidos?|caplets?|capletas?|c[aá]psulas?|capsules?|suspensi[oó]n|suspension|soluci[oó]n|solution)\b)/i;
const instructionLine=/\b(?:take|tomar|dosis|dose|cada|every|daily|maximum|m[aá]xim[oa]|per day|al d[ií]a|adultos|adults|children|niños|contains|contiene|excipientes?|excipients?|equivalent(?:e)?|equivalente|sodium|sodio)\b/i;
const identity=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function resolvePrintedStrength(extracted,pages){
 for(const ingredient of extracted.ingredients){
  const votes=new Map();
  const record=(key,strong,confidence)=>{const v=votes.get(key)||{count:0,clear:false};v.count++;v.clear||=strong&&confidence>=60;votes.set(key,v);};
  for(const page of pages.filter(p=>p.kind==='package'&&p.confidence>=45)){
   const pageIngredients=extractMedication([{kind:'package',text:page.text,confidence:page.confidence}]).ingredients;
   const single=extracted.ingredients.length===1&&pageIngredients.length===1&&identity(pageIngredients[0].name)===identity(ingredient.name);
   const known=names.find(([n])=>identity(n)===identity(ingredient.name));
   for(const pass of page.passes||[{text:page.text,confidence:page.confidence}]){
    if(pass.confidence<45)continue;
    const ls=lines(pass.text),linked=new Set(),clear=new Set();
    const candidate=extractMedication([{kind:'package',text:ls.filter(l=>!instructionLine.test(l)).join('\n'),confidence:pass.confidence}]).ingredients.find(i=>identity(i.name)===identity(ingredient.name));
    if(candidate?.strength&&candidate.unit)linked.add(candidate.strength+'|'+candidate.unit);
    if(known){
     const pattern=known[1];
     for(const value of labelledBlockStrengths(ls,pattern)){linked.add(value);clear.add(value);}
     for(const l of ls){
      if(instructionLine.test(l)||!pattern.test(l))continue;
      const m=l.match(pattern);let tail=l.slice(m.index+m[0].length);
      for(const [other,re] of names){if(identity(other)!==identity(ingredient.name)){const next=tail.match(re);if(next)tail=tail.slice(0,next.index);}}
      // Only an explicit number + unit printed alongside the ingredient.
      for(const value of strengths(tail)){linked.add(value);clear.add(value);}
     }
    }
    // A separate OCR crop may read "500mg CAPLETS" without the name.
    // Link that only to a single identified ingredient on this same package photograph.
    // Never assign such a value to a combination product or read a dosing instruction.
    if(single){
     const values=uniq(ls.filter(l=>formWords.test(l)&&!instructionLine.test(l)).flatMap(l=>strengths(l)));
     if(values.length===1){linked.add(values[0]);clear.add(values[0]);}
     else for(const value of values)linked.add(value);
    }
    for(const key of linked)record(key,clear.has(key),pass.confidence);
   }
  }
  const accepted=[...votes.entries()].filter(([,v])=>v.count>=2||v.clear);
  if(votes.size===1&&accepted.length===1){
   [ingredient.strength,ingredient.unit]=accepted[0][0].split('|');
   // Remove stale missing-strength warning from preliminary extraction; add clear review cue.
   extracted.uncertainty=extracted.uncertainty.filter(s=>!s.startsWith('Concentración de '+ingredient.name+':'));
   if(accepted[0][1].count<2&&!extracted.uncertainty.includes('Verifica la concentración sugerida directamente en el envase.'))extracted.uncertainty.push('Verifica la concentración sugerida directamente en el envase.');
  }else{
   ingredient.strength='';ingredient.unit='';
   extracted.uncertainty.push('Concentración de '+ingredient.name+': no se confirmó la lectura en las fotografías.');
  }
 }
 return extracted;
}
let loading;
function library(){if(globalThis.Tesseract)return Promise.resolve(globalThis.Tesseract);if(!loading)loading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('../../ocr/tesseract.min.js',import.meta.url).href;s.onload=()=>resolve(globalThis.Tesseract);s.onerror=()=>{loading=null;s.remove();reject(Error('No pudimos cargar el lector local.'))};document.head.append(s)});return loading;}
async function scaled(file){const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;await image.decode();const ratio=Math.min(2.4,2400/Math.max(image.naturalWidth,image.naturalHeight));const cv=document.createElement('canvas');cv.width=Math.round(image.naturalWidth*ratio);cv.height=Math.round(image.naturalHeight*ratio);cv.getContext('2d').drawImage(image,0,0,cv.width,cv.height);return cv;}finally{URL.revokeObjectURL(url)}}
// Independent contrast passes recover text on dark and coloured labels. Never infer a strength from a brand.
function highContrast(src,mode){const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const ctx=c.getContext('2d');ctx.drawImage(src,0,0);const im=ctx.getImageData(0,0,c.width,c.height),a=im.data;for(let j=0;j<a.length;j+=4){const r=a[j],g=a[j+1],b=a[j+2];let v=mode==='white'?255-Math.min(r,g,b):mode==='yellow'?255-Math.min(r,g):.299*r+.587*g+.114*b;v=Math.max(0,Math.min(255,(v-110)*2.4+128));a[j]=a[j+1]=a[j+2]=v;}ctx.putImageData(im,0,0);return c;}
function tiltedLabel(src,degrees,channel,crop=false){
 const a=degrees*Math.PI/180,c=document.createElement('canvas'),cs=Math.cos(a),sn=Math.sin(a);
 c.width=Math.ceil(Math.abs(src.width*cs)+Math.abs(src.height*sn));c.height=Math.ceil(Math.abs(src.width*sn)+Math.abs(src.height*cs));
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.translate(c.width/2,c.height/2);ctx.rotate(a);ctx.drawImage(src,-src.width/2,-src.height/2);
 const out=document.createElement('canvas'),x=crop?Math.round(c.width*.16):0,y=crop?Math.round(c.height*.23):0;
 out.width=crop?Math.round(c.width*.70):c.width;out.height=crop?Math.round(c.height*.54):c.height;
 const oc=out.getContext('2d');oc.drawImage(c,x,y,out.width,out.height,0,0,out.width,out.height);
 const im=oc.getImageData(0,0,out.width,out.height),d=im.data;let min=255,max=0;
 for(let i=0;i<d.length;i+=4){const v=channel==='blue'?d[i+2]:255-d[i];d[i]=d[i+1]=d[i+2]=v;min=Math.min(min,v);max=Math.max(max,v);}
 if(max>min)for(let i=0;i<d.length;i+=4){const v=Math.round((d[i]-min)*255/(max-min));d[i]=d[i+1]=d[i+2]=v;}
 oc.putImageData(im,0,0);c.width=0;c.height=0;return out;
}
function score(s){const hits=names.filter(([,p])=>p.test(s)).length;return hits*5+Math.min(3,strengths(s).length)*4;}
function centreLabel(src){
 const c=document.createElement('canvas'),x=Math.round(src.width*.18),y=Math.round(src.height*.25);
 c.width=Math.round(src.width*.64);c.height=Math.round(src.height*.48);c.getContext('2d').drawImage(src,x,y,c.width,c.height,0,0,c.width,c.height);return c;
}
async function readImage(worker,canvas,kind,signal){
 const passes=[];
 async function pass(input,psm){if(signal?.aborted)throw Error('Escaneo cancelado.');await worker.setParameters({tessedit_pageseg_mode:String(psm)});const {data}=await worker.recognize(input);if(data.text.trim())passes.push({text:data.text,confidence:data.confidence,score:score(data.text)});}
 await pass(canvas,11);if(kind==='package'){
  await pass(canvas,6);
  for(const mode of ['white','yellow','gray']){const converted=highContrast(canvas,mode);try{await pass(converted,11)}finally{converted.width=0;converted.height=0}}
  // A photo of a package displayed on a screen often has unrelated text and glare around the label.
  // A central sparse-text pass reduces that interference; it is additional evidence, not a replacement.
  const centre=centreLabel(canvas);try{await pass(centre,11)}finally{centre.width=0;centre.height=0;}
  const initial=extractMedication(passes.filter(p=>p.confidence>=45).map(p=>({kind:'package',text:p.text,confidence:p.confidence})));
  const corroborated=initial.ingredients.length&&initial.ingredients.every(i=>i.strength&&passes.filter(p=>p.confidence>=45&&extractMedication([{kind,text:p.text,confidence:p.confidence}]).ingredients.some(j=>j.name===i.name&&j.strength===i.strength&&j.unit===i.unit)).length>=2);
  if(!initial.quantity||!corroborated){
   // Angled packaging: recover sloping, low-contrast print without guessing the label.
   for(const [angle,channel,crop,psm] of [[20,'blue',true,6],[16,'blue',true,6],[20,'red',false,11],[-20,'blue',true,6],[-16,'blue',true,6],[-20,'red',false,11]]){
    const converted=tiltedLabel(canvas,angle,channel,crop);try{await pass(converted,psm)}finally{converted.width=0;converted.height=0;}
   }
  }
 }else if(!passes.length||passes[0].confidence<65)await pass(canvas,6);
 const usable=passes.filter(p=>p.confidence>=45);const sorted=(usable.length?usable:passes).sort((a,b)=>b.score-a.score||b.confidence-a.confidence);
 // Preserve readable observations from independent passes, excluding low-confidence output from candidate extraction.
 const text=[...new Set(sorted.flatMap(p=>p.text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)))].join('\n');
 return {kind,text,passes:usable,confidence:usable.length?Math.max(...usable.map(p=>p.confidence)):Math.max(0,...passes.map(p=>p.confidence))};
}
export async function recognizePhotos({file,images,signal,onProgress}){
 const files=images?.length?images:[{file,kind:'package'}];if(files.length>6||!files.some(x=>x.kind==='package'))throw Error('Agrega una foto del medicamento (máximo seis fotos).');
 let worker;const abort=()=>{if(worker)void worker.terminate();};signal?.addEventListener('abort',abort,{once:true});
 try{if(signal?.aborted)throw Error('Escaneo cancelado.');const lib=await library();const root=new URL('../../ocr/',import.meta.url).href;worker=await lib.createWorker(['spa','eng'],1,{workerPath:root+'worker.min.js',corePath:root,langPath:root.replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none',logger:m=>onProgress?.(m.progress)});if(signal?.aborted)throw Error('Escaneo cancelado.');
 const pages=[];for(const x of files){if(signal?.aborted)throw Error('Escaneo cancelado.');const canvas=await scaled(x.file);pages.push(await readImage(worker,canvas,x.kind,signal));canvas.width=0;canvas.height=0;}
 const extracted=extractMedication(pages);
 resolvePrintedStrength(extracted,pages);
 // Capitalise only the human-facing OCR suggestion after canonical matching/voting.
 const capitalise=s=>s?s[0].toLocaleUpperCase('es-MX')+s.slice(1):s;
 for(const ingredient of extracted.ingredients)ingredient.name=capitalise(ingredient.name);
 extracted.generic=extracted.ingredients.map(i=>i.name).join(' + ');
 if(extracted.brand===extracted.brand.toLowerCase())extracted.brand=capitalise(extracted.brand);
 return extracted;
 }finally{signal?.removeEventListener('abort',abort);if(worker)await worker.terminate().catch(()=>{});}
}
