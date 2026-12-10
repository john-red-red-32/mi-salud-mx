import {readFile} from "node:fs/promises";
import {fixtureSvg} from "./records.mjs";
async function smoke(html,run){
class El{
constructor(tag="div"){this.tagName=tag;this.children=[];this._text="";this._value="";this.checked=false;this.hidden=false;this.attrs={};}
append(...kids){for(let k of kids){k.parent=this;this.children.push(k);}if(this.tagName==="select"&&!this._value&&this.children.length)this._value=this.children[0].value;}
replaceChildren(...kids){this.children=[];this._text="";this.append(...kids);}
set textContent(t){this._text=String(t);this.children=[];}
get textContent(){return this._text+this.children.map(c=>c.textContent).join("");}
get value(){return this._value;}set value(v){this._value=String(v??"");}
get options(){return this.children;}
setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,fn){this["on"+k]=fn;}
remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
scrollIntoView(){} showModal(){this.open=true;}close(){this.open=false;}click(){return this.onclick?.({target:this});}
}
const nodes=new Map([...html.matchAll(/<(\w+)[^>]*\bid="([^"]+)"/g)].map(m=>[m[2],new El(m[1])]));
const doc={querySelector:s=>nodes.get(s.slice(1)),createElement:t=>new El(t),createElementNS:(_,t)=>new El(t)};
const data={};const storage={getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=v;}};
class MockFile{constructor(parts,name,opts){this.parts=parts;this.name=name;this.type=opts.type;this.size=parts.join("").length;}}
class MockReader{readAsDataURL(file){const a="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";let s=file.parts.join(""),out="";for(let i=0;i<s.length;i+=3){let x=s.charCodeAt(i),y=s.charCodeAt(i+1)||0,z=s.charCodeAt(i+2)||0;out+=a[x>>2]+a[((x&3)<<4)|(y>>4)]+(i+1<s.length?a[((y&15)<<2)|(z>>6)]:"=")+(i+2<s.length?a[z&63]:"=");}this.result="data:"+file.type+";base64,"+out;this.onload();}}
let copied="",printed=false;const env={document:doc,localStorage:storage,crypto:{randomUUID:()=>"ui-smoke-dec"},File:MockFile,FileReader:MockReader,navigator:{clipboard:{writeText:async t=>{copied=t;}}},confirm:()=>true,window:{print:()=>{printed=true;}}};
await run(env);let results=[];function check(name,ok){if(!ok)throw Error(name);results.push(name);}
let $=id=>nodes.get(id.replace(/^#/,""));
check("initial three records",$("#record-list").children.length===3);
await $("#demo-upload").click();
check("demo extraction appears",$("#review").hidden===false&&$("#review-mode").textContent.includes("simulada"));
check("one result review row",$("#measurement-rows").children.length===1);
$("#confirm-record").click();
check("confirmation persists four measurements",JSON.parse(storage.getItem("mi-salud-medical-records-v1")).measurements.length===4);
check("four visible documents",$("#record-list").children.length===4);
$("#nav-labs").click();
check("chart observation 13.2 to 11.2",$("#observation").textContent.includes("13.2 a 11.2"));
check("chart SVG created",$("#chart").children[0].tagName==="svg");
$("#nav-consult").click();$("#concerns").value="Cansancio";$("#concerns").oninput();
check("consultation summary references",$("#summary").textContent.includes("Cansancio")&&$("#summary").textContent.includes("Cambio observado: -2 g/dL"));
await $("#copy").click();check("copy summary",copied.includes("Cansancio"));$("#print").click();check("print action",printed);
$("#nav-records").click();await $("#demo-upload").click();check("duplicate blocked",$("#notice").textContent.includes("ya está guardado"));
$("#reset").click();check("reset back to three",JSON.parse(storage.getItem("mi-salud-medical-records-v1")).measurements.length===3);
return results;
}
const html=await readFile(new URL("./index.html",import.meta.url),"utf8");
if(await readFile(new URL("./fixtures/mariana-12.svg",import.meta.url),"utf8")!==fixtureSvg(3))throw Error("fixture mismatch");
const checks=await smoke(html,async env=>{for(const [k,v] of Object.entries(env))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});await import("./app.mjs");});
console.log("Simulated DOM checks:",checks.length,checks);
