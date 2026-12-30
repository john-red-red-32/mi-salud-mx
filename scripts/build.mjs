import {copyFile, mkdir, cp, readFile, writeFile,readdir} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css','mariana.svg','mimo.svg','health.css','design-system.css','profile.css','clinical-shell.css']) await copyFile(file,`dist/${file}`);

for(const name of ['medication-scanner','medication-safety','wearable-insights'])await cp('features/'+name,'dist/features/'+name,{recursive:true,filter:p=>!p.endsWith('.test.mjs')&&!p.endsWith('/test.mjs')&&!p.endsWith('.md')&&!p.endsWith('.d.mts')&&!p.endsWith('.html')&&!p.endsWith('.html')});

await mkdir('dist/ocr',{recursive:true});
for(const f of ['tesseract.min.js','worker.min.js'])await copyFile('node_modules/tesseract.js/dist/'+f,'dist/ocr/'+f);
for(const f of await readdir('node_modules/tesseract.js-core'))if(/\.wasm(?:\.js)?$/.test(f))await copyFile('node_modules/tesseract.js-core/'+f,'dist/ocr/'+f);
for(const lang of ['spa','eng'])await copyFile('node_modules/@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz','dist/ocr/'+lang+'.traineddata.gz');
await copyFile('_headers','dist/_headers');
await cp('assets/voice','dist/assets/voice',{recursive:true});
await cp('assets/fonts','dist/assets/fonts',{recursive:true});
await writeFile('dist/assets/voice/diagnostic-es.ogg',Buffer.from((await readFile('assets/voice/diagnostic-es.base64','utf8')).trim(),'base64'));
import {voiceHeaders} from './voice-headers.mjs';

 // Deskathon preview privacy: no real uploads, no outbound data transfer.
 const html=await readFile('dist/index.html','utf8');
 await writeFile('dist/index.html',html.replace('</head>','<script defer src="./preview-privacy.js"></script></head>'));
 await writeFile('dist/preview-privacy.js',`(()=>{if(!location.hostname.endsWith('.pages.dev'))return;const lock=()=>document.querySelectorAll('input[type=file]:not([data-medication-photo])').forEach(x=>{x.disabled=true;x.title='Usa las muestras ficticias de esta demostración.';});new MutationObserver(lock).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['type']});document.addEventListener('DOMContentLoaded',lock);})();`);
 await writeFile('dist/_headers',voiceHeaders(process.env.CF_PAGES_BRANCH==='integration/deskathon-demo'));

await writeFile('dist/build-info.json',JSON.stringify({commit:process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||'local'}));

/* Cloudflare releases use immutable build-qualified module URLs. A desktop tab
 * must never mix the former private-demo JS with today's voice CSS. Local Node
 * tests retain their usual module identity. */
const release=process.env.CF_PAGES_COMMIT_SHA;
if(release&&/^[a-f0-9]{40}$/.test(release)){
 const version='?v='+release;
 const index=await readFile('dist/index.html','utf8');
 await writeFile('dist/index.html',index.replace(/(src|href)="(\.\/[^"?#]+\.(?:js|css))"/g,(_,attr,url)=>attr+'="'+url+version+'"'));
 async function versionModules(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
   const path=dir+'/'+entry.name;
   if(entry.isDirectory()){await versionModules(path);continue;}
   if(!/\.m?js$/.test(entry.name))continue;
   const code=await readFile(path,'utf8');
   const updated=code.replace(/(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(\.\.?\/[^'"\n]+\.m?js)\2/g,(_,prefix,quote,url)=>prefix+quote+url+version+quote)
    .replace(/(['"])\/assets\/voice\/experience\.css\1/g,(_,quote)=>quote+'/assets/voice/experience.css'+version+quote);
   if(updated!==code)await writeFile(path,updated);
  }
 }
 await versionModules('dist/src');
 for(const name of ['medication-scanner','medication-safety','wearable-insights'])await versionModules('dist/features/'+name);
}

await copyFile('landing/cercavia-logo.svg','dist/cercavia-logo.svg');

// Decode the reviewed product thumbnails once at build time. No runtime image calls.
const shopPhotos=JSON.parse(await readFile('assets/shop/reference-photos.json','utf8'));
await mkdir('dist/assets/shop',{recursive:true});
for(const photo of shopPhotos){if(!/^fg-reference-\d{3}$/.test(photo.id))throw Error('Invalid catalogue photo id');await writeFile('dist/assets/shop/'+photo.id+'.webp',Buffer.from(photo.b64,'base64'));}

await mkdir('dist/assets/pharmacies',{recursive:true});
const pharmacyLogos=JSON.parse(await readFile('assets/pharmacy-demo-logos.json','utf8'));
for(const [name,b64] of Object.entries(pharmacyLogos)){if(!/^similares-(full|icon)$/.test(name))throw Error('Invalid demo logo name');await writeFile('dist/assets/pharmacies/'+name+'.webp',Buffer.from(b64,'base64'));}
