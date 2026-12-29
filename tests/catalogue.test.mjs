import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogue,catalogueSources,filterCatalogue,productPresentation} from '../dist/src/features/referrals/catalogue.js';
test('100 unique publicly listed reference products with traceable category and valid prices',()=>{
 assert.equal(catalogue.length,100);
 assert.equal(new Set(catalogue.map(p=>p.id)).size,100);
 assert.equal(new Set(catalogue.map(p=>p.name)).size,100);
 for(const p of catalogue){assert.ok(p.name&&p.brand);assert.ok(p.price>0&&Number.isFinite(p.price));assert.match(catalogueSources[p.category],/^https:/);assert.ok(Number.isInteger(p.local)&&Number.isInteger(p.nearby)&&p.local>=0&&p.nearby>=0);}
});
test('search is case and accent insensitive and category filters work',()=>{
 assert.equal(filterCatalogue(' luminous 630 ').length,1);
 assert.equal(filterCatalogue('PANAL','baby').length,13);
 assert.ok(filterCatalogue('AVENE').length>0);
 assert.equal(filterCatalogue('','medicine').length,6);
 assert.equal(filterCatalogue('no such product').length,0);
 assert.equal(filterCatalogue('').length,100);
});
test('medicine and supplement items are reference only, first product demonstrates branch recovery',()=>{
 assert.ok(filterCatalogue('','medicine').every(p=>p.referenceOnly));
 assert.ok(filterCatalogue('','vitamins').every(p=>p.referenceOnly));
 assert.equal(catalogue[0].local,0);assert.equal(catalogue[0].nearby,5);
});

test('product cards show only sourced package sizes and retain full unsplit titles',()=>{
 assert.deepEqual(productPresentation('Protector Solar Nivea, 40 ml.'),{title:'Protector Solar Nivea',size:'40 ml'});
 assert.deepEqual(productPresentation('Cápsulas, 30 Cápsulas.'),{title:'Cápsulas',size:'30 Cápsulas'});
 assert.deepEqual(productPresentation('Bloqueador Protección Muy Alta FPS50+ 125gr Pharmalife'),{title:'Bloqueador Protección Muy Alta FPS50+ 125gr Pharmalife',size:''});
});
