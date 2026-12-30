import test from 'node:test';
import assert from 'node:assert/strict';
import {branchLabel,chainBranches} from '../dist/src/features/pharmacy-context.js';
const context={id:'partner',name:'Pharmacy Partner',branded:true,mode:'demo',address:'Centro, 48300 Puerto Vallarta',branches:[{id:'p1',name:'Sucursal Centro',address:'Centro, 48300 Puerto Vallarta'},{id:'p2',name:'Sucursal Norte',address:'Norte, 48312 Puerto Vallarta'}]};
test('branch selection only offers configured branches, with distinct recorded postcodes',()=>{const options=chainBranches(context,'p1');assert.deepEqual(options.map(b=>b.id),['p1','p2']);assert.equal(branchLabel(options[0].name,options[0].address),'Sucursal Centro, 48300');assert.equal(branchLabel(options[1].name,options[1].address),'Sucursal Norte, 48312');});
test('unknown branch postcode remains absent rather than borrowing the root address',()=>{const b=chainBranches({...context,branches:[{id:'p2',name:'Sucursal Norte'}]},'p2')[0];assert.equal(branchLabel(b.name,b.address,b.postalCode),'Sucursal Norte');assert.equal(branchLabel('Sucursal Centro',undefined,'48300'),'Sucursal Centro, 48300');assert.deepEqual(chainBranches(undefined,'p1'),[]);});
