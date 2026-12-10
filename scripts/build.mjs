import {copyFile, mkdir, cp} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css']) await copyFile(file,`dist/${file}`);

for(const name of ['medication-scanner','medication-safety','wearable-insights'])await cp('features/'+name,'dist/features/'+name,{recursive:true,filter:p=>!p.endsWith('.test.mjs')&&!p.endsWith('/test.mjs')&&!p.endsWith('.md')&&!p.endsWith('.d.mts')&&!p.endsWith('.html')});

await copyFile('_headers','dist/_headers');
