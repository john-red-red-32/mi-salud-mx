import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogue,catalogueSources,filterCatalogue,productPresentation,repeatPurchaseProducts} from '../dist/src/features/referrals/catalogue.js';
test('101 unique publicly listed reference products with traceable category and valid prices',()=>{
 assert.equal(catalogue.length,101);
 assert.equal(new Set(catalogue.map(p=>p.id)).size,101);
 assert.equal(new Set(catalogue.map(p=>p.name)).size,101);
 for(const p of catalogue){assert.ok(p.name&&p.brand);assert.ok(p.price>0&&Number.isFinite(p.price));assert.match(catalogueSources[p.category],/^https:/);assert.ok(Number.isInteger(p.local)&&Number.isInteger(p.nearby)&&p.local>=0&&p.nearby>=0);}
});
test('search is case and accent insensitive and category filters work',()=>{
 assert.equal(filterCatalogue(' luminous 630 ').length,1);
 assert.equal(filterCatalogue('PANAL','baby').length,13);
 assert.ok(filterCatalogue('AVENE').length>0);
 assert.equal(filterCatalogue('','medicine').length,7);
 assert.equal(filterCatalogue('no such product').length,0);
 assert.equal(filterCatalogue('').length,101);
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

test('photo records match cached assets and repeat purchase history is fictional and collection-eligible',async()=>{
 const {readFile}=await import('node:fs/promises');
 const photos=JSON.parse(await readFile(new URL('../assets/shop/reference-photos.json',import.meta.url),'utf8'));
 assert.equal(photos.length,94);assert.equal(catalogue.filter(p=>p.photo).length,photos.length);assert.equal(new Set(photos.map(p=>p.id)).size,photos.length);for(const id of ['019','020','022','062','101'])assert.ok(catalogue.find(p=>p.id==='fg-reference-'+id)?.photo);
 for(const photo of photos){const p=catalogue.find(x=>x.id===photo.id);assert.ok(p?.photo&&p.photoSource===photo.source);const bytes=await readFile(new URL('../dist/assets/shop/'+photo.id+'.webp',import.meta.url));assert.equal(bytes.toString('ascii',0,4),'RIFF');}
 assert.equal(repeatPurchaseProducts().length,5);assert.ok(repeatPurchaseProducts().every(p=>!p.referenceOnly&&p.photo));
 assert.ok(filterCatalogue('paracetamol','medicine')[0].referenceOnly);
});
