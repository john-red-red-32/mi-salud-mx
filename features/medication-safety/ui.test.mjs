import { safetyEngine as e } from './core.mjs';
import {renderSafety} from './ui.mjs';
function testUI(e,renderSafety){
 const doc={createElement(tag){return {tag,children:[],attrs:{},dataset:{},events:{},append(...nodes){this.children.push(...nodes)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,v){this.events[k]=v}}}};
 const flatten=node=>[node,...node.children.flatMap(flatten)];
 const med=(id,name)=>({id,confirmed:true,form:"Tabletas",ingredients:[{name,strength:"400",unit:"mg"}]});
 const history={conditionsReviewed:true,allergiesReviewed:true,conditions:[],allergies:[]};
 const result=e.evaluate({medications:[med("i","ibuprofeno"),med("w","warfarina")],history});
 let received=null;const root=renderSafety(result,{document:doc,voiceFinding:e.voiceFinding,onExplain:p=>{received=p}});
 const nodes=flatten(root),button=nodes.find(n=>n.tag==="button");button.events.click();
 const checks=[
 ["accessible region",root.attrs["aria-label"]==="Revisión de seguridad de medicamentos"],
 ["same explanation",nodes.some(n=>n.textContent===result.findings[0].explanation.split(" Consulta con")[0])],
 ["evidence source link",nodes.some(n=>n.href===result.findings[0].reference.url)],
 ["voice button exact payload",JSON.stringify(received.finding)===JSON.stringify(result.findings[0])],
 ["no-match does not show approval",flatten(renderSafety(e.evaluate({medications:[med("i","ibuprofeno")],history}),{document:doc,voiceFinding:e.voiceFinding})).some(n=>n.textContent===e.coverage)],
 ["no clinical voice for incomplete data",!flatten(renderSafety(e.evaluate({medications:[]}),{document:doc,voiceFinding:e.voiceFinding})).some(n=>n.tag==="button")]
 ];return checks.map(([name,pass])=>({name,pass}));
}
const checks=testUI(e,renderSafety);for(const c of checks)console.log((c.pass?'PASS ':'FAIL ')+c.name);if(checks.some(c=>!c.pass))process.exitCode=1;
