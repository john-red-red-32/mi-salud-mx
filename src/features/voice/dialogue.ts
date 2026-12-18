import type {Store} from '../../contracts.js';
import type {Card,Services} from './engine.js';
export type Role='user'|'agent';
export type Reveal='medications'|'interaction'|'question';
export const script=[
 {role:'user',text:'Hola, Mi Salud. Oye, mi doctor me acaba de recetar ibuprofeno. ¿Hay algún problema con los medicamentos que ya tomo?'},
 {role:'agent',text:'Hola, Mariana. Claro, déjame revisar. Veo que tienes registrada la warfarina. Hay algo importante: combinarla con ibuprofeno puede aumentar el riesgo de sangrado. ¿Para qué te lo recetaron? ¿Todo bien?'},
 {role:'user',text:'Sí, desde hace unos días me duele bastante la rodilla. Fui a consulta y me lo recetaron para el dolor.'},
 {role:'agent',text:'Ah, ya entiendo. ¿Tu doctor sabía que estás tomando warfarina?'},
 {role:'user',text:'Pues no estoy muy segura. La verdad es que se me olvidó mencionarlo.'},
 {role:'agent',text:'Entonces vale la pena confirmar esa combinación con tu médico o farmacéutico antes de empezar a tomar el ibuprofeno. ¿Quieres que te prepare una pregunta y tu lista de medicamentos para enseñárselas?'},
 {role:'user',text:'Ay, sí, por favor. Eso me ayudaría muchísimo.'},
 {role:'agent',text:'Claro. Aquí tienes tu lista y una pregunta: Estoy tomando warfarina. ¿Qué opciones tengo para aliviar el dolor sin aumentar el riesgo de sangrado? También puedes consultar la referencia médica que respalda esta alerta.'},
 {role:'user',text:'Perfecto, muchas gracias.'},
 {role:'agent',text:'Con gusto, Mariana.'}
] as const;
export type Cue={turn:number;start:number;end:number};
export type Manifest={version:1;provider:'elevenlabs';audio:string;duration:number;voices:{user:string;agent:string};cues:Cue[];reveals:{key:Reveal;at:number}[]};
const revealKeys:Reveal[]=['medications','interaction','question'];
export function validateManifest(raw:unknown):Manifest{
 if(!raw||typeof raw!=='object')throw Error('manifest');
 const m=raw as Manifest;
 if(m.version!==1||m.provider!=='elevenlabs'||!/^\/assets\/voice\/[a-z0-9_-]+\.(wav|mp3)$/.test(m.audio)||!Number.isFinite(m.duration)||m.duration<=0||m.duration>180||!m.voices?.user||!m.voices?.agent||m.voices.user===m.voices.agent||!Array.isArray(m.cues)||m.cues.length!==script.length||!Array.isArray(m.reveals)||m.reveals.length!==3)throw Error('manifest');
 let previous=0;
 for(const [i,c] of m.cues.entries()){if(c.turn!==i||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<previous||c.end<=c.start||c.end>m.duration+.05)throw Error('cue');previous=c.end;}
 let last=0;for(const [i,r] of m.reveals.entries()){if(r.key!==revealKeys[i]||!Number.isFinite(r.at)||r.at<last||r.at>m.duration)throw Error('reveal');last=r.at;}
 if(m.reveals[0].at<m.cues[1].start||m.reveals[0].at>m.cues[1].end||m.reveals[1].at<m.reveals[0].at||m.reveals[1].at>m.cues[1].end||m.reveals[2].at<m.cues[7].start||m.reveals[2].at>m.cues[7].end)throw Error('card timing');
 return m;
}
export function atTime(m:Manifest,time:number){const t=Math.max(0,time);return {visible:m.cues.filter(c=>c.start<=t).map(c=>c.turn),speaking:m.cues.find(c=>c.start<=t&&t<c.end)?.turn??null,reveals:m.reveals.filter(r=>r.at<=t).map(r=>r.key)};}
export function demoCards(data:Store,services:Services):Record<Reveal,Card>|null{
 if(data.patient.id!=='mariana-demo'||!data.patient.fictional)return null;
 const meds=data.medications.filter(m=>m.patientId===data.patient.id&&m.status==='active'&&m.ingredients.length&&m.ingredients.every(i=>i.confirmedAt&&Number.isFinite(i.strength)&&i.strength>0&&i.unit));
 const war=meds.find(m=>m.ingredients.some(i=>i.name.toLowerCase()==='warfarina'||i.name.toLowerCase()==='warfarin'));
 if(!war)return null;
 try{
 const finding=services.read('getMedicationSafetyFinding','MS-DDI-001'),question=services.read('preparePharmacistQuestion','MS-DDI-001');
 if(finding.status!=='ok'||!finding.card?.url||!/^https:\/\//.test(finding.card.url)||question.status!=='ok'||!question.card||question.card.url!==finding.card.url||!finding.text.includes('sangrado')||!question.card.body.includes('warfarina'))return null;
 const body=meds.map(m=>m.name+' · '+m.ingredients.map(i=>i.name+' '+i.strength+' '+i.unit).join(', ')+'\n'+(m.schedule?'Indicaciones registradas: '+m.schedule:'Sin indicaciones de receta registradas.')).join('\n\n');
 return {medications:{title:'Medicamentos registrados',body,source:'Expediente ficticio · principios activos confirmados'},interaction:finding.card,question:question.card};
 }catch{return null;}
}
