import {copyFile, mkdir, cp, writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','styles.css']) await copyFile(file,`dist/${file}`);
await cp('assets/voice','dist/assets/voice',{recursive:true});
import {voiceHeaders} from './voice-headers.mjs';
await writeFile('dist/_headers',voiceHeaders(process.env.MI_SALUD_PRIVATE_VOICE_BUILD==='1'));
