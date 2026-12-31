// Requires the medical-records feature in the same checkout.
import {wearableEngine as e} from "./core.mjs";
import {recordsBridge as b} from "./records-bridge.mjs";
import * as m from "../medical-records/records.mjs";
let state=m.seed();const a=b(m,state);let draft=await m.prepare([m.fixtureOriginal(3)]);state=m.commit(state,draft,draft.extracted,draft.suggested,"mariana-demo-3",m.fixtureDate(3)+"T12:00:00Z");const data=b(m,state);const i=e.contextualInsight({wearables:e.summarize(e.provider().read()),...data});
const checks={threeBefore:a.labs.length===3,fourAfter:data.labs.length===4,dates:data.labs.every(x=>x.date.endsWith("-08")),delta:i.trend.change===-2,reference:data.labs.every(x=>x.referenceInterval?.low===12),sources:data.labs.every(x=>x.source.includes("mariana-demo")),fullDemo:e.consultation(i).includes("11.2 g/dL")&&e.consultation(i).includes("7 h 42 min"),missingWithoutModule:b(null,null).labs.length===0};
for(const [k,v] of Object.entries(checks))console.log(v?"PASS":"FAIL",k);
if(Object.values(checks).some(x=>!x))throw Error("Integration test failed");
