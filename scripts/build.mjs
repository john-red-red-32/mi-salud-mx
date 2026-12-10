import {copyFile, mkdir, cp, readFile, writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css','mariana.svg','health.css','design-system.css']) await copyFile(file,`dist/${file}`);

for(const name of ['medication-scanner','medication-safety','wearable-insights'])await cp('features/'+name,'dist/features/'+name,{recursive:true,filter:p=>!p.endsWith('.test.mjs')&&!p.endsWith('/test.mjs')&&!p.endsWith('.md')&&!p.endsWith('.d.mts')&&!p.endsWith('.html')&&!p.endsWith('.html')});

await copyFile('_headers','dist/_headers');

 // Deskathon preview privacy: no real uploads, no outbound data transfer.
 const html=await readFile('dist/index.html','utf8');
 await writeFile('dist/index.html',html.replace('</head>','<script defer src="./preview-privacy.js"></script></head>'));
 await writeFile('dist/preview-privacy.js',`(()=>{if(!location.hostname.endsWith('.pages.dev'))return;const lock=()=>document.querySelectorAll('input[type=file]').forEach(x=>{x.disabled=true;x.title='Usa las muestras ficticias de esta demostración.';});new MutationObserver(lock).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['type']});document.addEventListener('DOMContentLoaded',lock);})();`);
 await writeFile('dist/_headers',`/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'
`);

await writeFile('dist/build-info.json',JSON.stringify({commit:process.env.CF_PAGES_COMMIT_SHA||process.env.GITHUB_SHA||'local'}));
