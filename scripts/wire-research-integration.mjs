// Run once in a combined checkout of research, voice and agenda branches.
// No branch merges, commits or external requests; fails closed on changed anchors.
import {readFile,writeFile} from 'node:fs/promises';
const files=new Map();
async function change(path,old,next){
 const s=files.get(path)??await readFile(path,'utf8');
 if(s.includes(next))return;
 if(s.split(old).length!==2)throw Error('Integration anchor changed: '+path+' / '+old.slice(0,80));
 files.set(path,s.replace(old,next));
}
const engine='src/features/voice/engine.ts',voice='src/features/voice/index.ts',sdk='src/features/voice/elevenlabs.ts',agenda='src/features/appointments/index.ts',radar='src/features/research/index.ts';
await change(engine,"import {fixture} from './fixture.js';","import {fixture} from './fixture.js';\nimport {researchRead} from '../research/integration.js';");
await change(engine,"|'getResearchInterests'|'preparePharmacistQuestion'","|'getResearchInterests'|'getResearchPublication'|'preparePharmacistQuestion'");
await change(engine,"case 'getResearchInterests':return noData('unsupported');","case 'getResearchInterests':\n case 'getResearchPublication':return researchRead(data,tool,id);");
await change(engine,"if(/investigacion|celiac|publicacion/.test(s))return retrieve('getResearchInterests');","if(entry.kind==='research'&&entry.id&&/investigacion|estudio|encontr|fase|disponib|mexico|explica|tratamiento|publicacion|significa/.test(s))return retrieve('getResearchPublication',entry.id);\n if(/investigacion|celiac|publicacion/.test(s))return retrieve('getResearchInterests');");
await change(sdk,"'getResearchInterests','preparePharmacistQuestion'","'getResearchInterests','getResearchPublication','preparePharmacistQuestion'");
await change(sdk,"getUpcomingAppointments:['appointment']","getUpcomingAppointments:['appointment'],getResearchPublication:['research']");
await change(sdk,"'preparePharmacistQuestion','getMedicationDetails'].includes(tool)","'preparePharmacistQuestion','getMedicationDetails','getResearchPublication'].includes(tool)");
await change(voice,"import type {FeatureView} from '../shared.js';","import type {FeatureView} from '../shared.js';\nimport {takeResearchVoiceEntry} from '../research/index.js';");
await change(voice,"export const view=createVoiceView();","export const view:FeatureView=ctx=>{const entry=takeResearchVoiceEntry();return entry?createVoiceView({entry,services:makeDemoServices(ctx.data)})(ctx):createVoiceView()(ctx);};");
await change(voice,"const questions=scenario.value==='safety'","const questions=options.entry?.kind==='research'?['¿Qué encontraron en este estudio?','¿Qué significa esta fase?','¿Está disponible en México?']:scenario.value==='safety'");
await change(agenda,"import * as agenda from './service.js';","import * as agenda from './service.js';\nimport {consultationPublications} from '../research/integration.js';");
await change(agenda,"items=agenda.consultationItems(ctx.data)","items=agenda.consultationItems(ctx.data,{research:consultationPublications(ctx.data)})");
await change(radar,"alert('La conexión directa con la voz está pendiente de integración.')","alert('Explicación de demostración; la voz externa aún no está configurada.')");
await change(radar,"button('Ir a Habla con Mi Salud',()=>{close();ctx.go('voice');})","button('Ir a Habla con Mi Salud',()=>{close();pendingVoice={kind:'research',id:p.id};ctx.go('voice');})");
await change(radar,"close();pendingVoice={kind:'research',id:p.id};const info","close();const info");
for(const [path,content] of files)await writeFile(path,content);
console.log('Research handoffs applied to combined checkout: '+files.size+' files.');
