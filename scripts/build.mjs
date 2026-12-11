import {copyFile, mkdir} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css']) await copyFile(file,`dist/${file}`);

await mkdir('dist/features/medication-safety',{recursive:true});for(const name of ['mariana-history.mjs','core.mjs','handoff.mjs','ui.mjs','translations.mjs','safety.css'])await copyFile('features/medication-safety/'+name,'dist/features/medication-safety/'+name);
