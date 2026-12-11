import {copyFile, mkdir, cp, readFile, writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css','mariana.svg','health.css','design-system.css','profile.css']) await copyFile(file,`dist/${file}`);

for(const name of ['medication-scanner','medication-safety','wearable-insights'])await cp('features/'+name,'dist/features/'+name,{recursive:true,filter:p=>!p.endsWith('.test.mjs')&&!p.endsWith('/test.mjs')&&!p.endsWith('.md')&&!p.endsWith('.d.mts')&&!p.endsWith('.html')&&!p.endsWith('.html')});

await copyFile('_headers','dist/_headers');
await cp('assets/voice','dist/assets/voice',{recursive:true});
await cp('assets/fonts','dist/assets/fonts',{recursive:true});
await writeFile('dist/assets/voice/diagnostic-es.ogg',Buffer.from((await readFile('assets/voice/diagnostic-es.base64','utf8')).trim(),'base64'));
import {voiceHeaders} from './voice-headers.mjs';

 // Deskathon preview privacy: no real uploads, no outbound data transfer.
 const html=await readFile('dist/index.html','utf8');
 await writeFile('dist/index.html',html.replace('</head>','<script defer src="./preview-privacy.js"></script></head>'));
 await writeFile('dist/preview-privacy.js',`(()=>{if(!location.hostname.endsWith('.pages.dev'))return;const lock=()=>document.querySelectorAll('input[type=file]').forEach(x=>{x.disabled=true;x.title='Usa las muestras ficticias de esta demostración.';});new MutationObserver(lock).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['type']});document.addEventListener('DOMContentLoaded',lock);})();`);
 await writeFile('dist/_headers',voiceHeaders(['feat/voice-final-activation','feat/voice-judges-live'].includes(process.env.CF_PAGES_BRANCH)));

await writeFile('dist/build-info.json',JSON.stringify({commit:process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||'local'}));
