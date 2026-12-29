import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8');
const dashboard=readFileSync(new URL('../src/dashboard.ts',import.meta.url),'utf8');
test('appointments immediately follow medications in route order',()=>{
 const routes=app.match(/export const routes=\[(.*?)\] as const;/s)[1];
 const ids=[...routes.matchAll(/\['([^']+)'/g)].map(m=>m[1]);
 assert.equal(ids[ids.indexOf('medications')+1],'appointments');
 assert.ok(ids.includes('research'),'retain research route for future use');
});
test('research is hidden from navigation, search and dashboard notices',()=>{
 assert.ok(app.includes("if(id==='partnerDemo'||id==='research')continue;"));
 assert.ok(app.includes("if(key==='partnerDemo'||key==='research')continue;"));
 assert.ok(!dashboard.includes("ctx.go('research')"));
});
