import type {Store,Publication} from '../../contracts.js';
import {library} from './live.js';
import {state,mutateState,toggle,feed,followed,getPublication,usable,summary,regulatoryMX,stages,stageExplanation,consultation,timeline} from './service.js';
type Result={status:'ok';text:string;card?:{title:string;body:string;url?:string;source?:string};data?:unknown}|{status:'missing'|'unsupported'|'unavailable';text:string};
const owned=(data:Store)=>data.patient.fictional&&data.patient.id==='mariana-demo';
const missing:Result={status:'missing',text:'No tengo información verificada sobre esa publicación.'};
export function researchRead(data:Store,tool:string,id?:string):Result{
 const publications=library(data);
 if(!owned(data))return {status:'unavailable',text:'No hay acceso a este perfil.'};
 if(tool==='getResearchInterests'){const list=followed(data),papers=feed(publications,data).filter(usable);return {status:'ok',text:list.length?'Sigues '+list.map(x=>x.topic).join(', ')+'. Hay '+papers.length+' registros relacionados; consulta las fechas y el origen de cada ficha.':'Todavía no sigues temas de investigación.',data:{topics:list,publications:papers.map(p=>({...p,abstract:undefined})),saved:state(data).saved,timeline:list.flatMap(t=>timeline(publications,t.id))}};}
 if(tool!=='getResearchPublication')return {status:'unsupported',text:'Esta herramienta no corresponde al radar.'};
 const p=id?getPublication(publications,id):undefined;if(!p||!usable(p)||(!followed(data).some(t=>p.topicIds.includes(t.id))&&!state(data).saved.includes(p.id)))return missing;
 const body=summary(p)+' '+stageExplanation[p.stage]+' '+regulatoryMX(p);
 return {status:'ok',text:body,card:{title:p.titleEs,body,url:p.url,source:p.source+' · '+p.publishedAt+' · '+(p.mode==='live'?'Metadatos de Europe PMC':'Biblioteca en caché')},data:{publication:{...p,abstract:undefined},stage:stages[p.stage],stageExplanation:stageExplanation[p.stage],mexico:regulatoryMX(p)}};
}
export function markForConsultation(data:Store,id:string,questions:string){const p=getPublication(library(data),id);if(!owned(data)||!p||!usable(p))return false;mutateState(data,s=>{s.saved=toggle(s.saved,id,true);s.questions[id]=questions;});return true;}
export function consultationPublications(data:Store):Publication[]{if(!owned(data))return [];const s=state(data);return Object.keys(s.questions).filter(id=>s.saved.includes(id)).flatMap(id=>{const p=getPublication(library(data),id);if(!p||!usable(p))return [];return [{id:p.id,interestId:p.topicIds[0],title:consultation(p,s.questions[id]),url:p.url,publishedAt:p.publishedAt,source:p.source,summary:summary(p)}];});}
