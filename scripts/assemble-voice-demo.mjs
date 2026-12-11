// Offline assembly only. Supply previously generated, approved ElevenLabs timestamp JSON files.
// Usage: npm run build && node scripts/assemble-voice-demo.mjs /private/turns VOICE_USER VOICE_AGENT
// Each turn file is 00.json through 09.json, original API response + voice_id + text.
// This script never calls a provider or spends credits. Requires ffmpeg and ffprobe.
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {script,validateManifest} from '../dist/src/features/voice/dialogue.js';
const [dir,user,agent]=process.argv.slice(2);
if(!dir||!user||!agent||user===agent)throw Error('Supply approved distinct voice IDs and private turn directory.');
const tmp=await mkdtemp(join(tmpdir(),'mi-salud-audio-'));
const call=(name,args)=>execFileSync(name,args,{stdio:['ignore','pipe','pipe']});
const length=p=>Number(call('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',p]).toString().trim());
const cues=[],reveals=[],list=[];let offset=0;
try{
 for(const [i,turn] of script.entries()){
  const t=JSON.parse(await readFile(join(resolve(dir),String(i).padStart(2,'0')+'.json'),'utf8'));
  if(t.voice_id!==(turn.role==='user'?user:agent)||t.text!==turn.text||typeof t.audio_base64!=='string')throw Error('Voice or text mismatch at turn '+i);
  const a=t.alignment;if(!a||a.characters.join('')!==turn.text||a.character_start_times_seconds.length!==a.characters.length||a.character_end_times_seconds.length!==a.characters.length)throw Error('Missing original alignment at turn '+i);
  const raw=join(tmp,i+'.mp3'),wav=join(tmp,i+'.wav');await writeFile(raw,Buffer.from(t.audio_base64,'base64'));
  call('ffmpeg',['-v','error','-y','-i',raw,'-af','loudnorm=I=-19:TP=-2:LRA=7','-ar','24000','-ac','1','-c:a','pcm_s16le',wav]);
  const d=length(wav),start=a.character_start_times_seconds[0],end=a.character_end_times_seconds.at(-1);if(!Number.isFinite(d)||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>d+.1||start>=end)throw Error('Alignment exceeds media at turn '+i);
  cues.push({turn:i,start:offset+start,end:offset+Math.min(end,d)});
  const mark=(key,phrase)=>{const p=turn.text.indexOf(phrase);if(p<0)throw Error('Missing cue phrase');const index=Array.from(turn.text.slice(0,p)).length;reveals.push({key,at:offset+a.character_start_times_seconds[index]});};
  if(i===1){mark('medications','warfarina');mark('interaction','combinarla');}if(i===7)mark('question','Estoy tomando warfarina');
  list.push("file '"+wav+"'");offset+=d;
  if(i<script.length-1){const gap=[.32,.38,.25,.30,.35,.30,.24,.32,.23][i];const silence=join(tmp,'gap-'+i+'.wav');call('ffmpeg',['-v','error','-y','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t',String(gap),'-c:a','pcm_s16le',silence]);list.push("file '"+silence+"'");offset+=length(silence);}
 }
 await writeFile(join(tmp,'concat.txt'),list.join('\n')+'\n');
 const out=join(tmp,'medication.wav');call('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',join(tmp,'concat.txt'),'-c','copy',out]);
 const duration=length(out),m=validateManifest({version:1,provider:'elevenlabs',audio:'/assets/voice/medication.wav',duration,voices:{user,agent},cues,reveals});
 // Writes outside public assets until a human has listened and approved exact pronunciations and license.
 const output=resolve(dir,'review-output');await mkdir(output,{recursive:true});await writeFile(join(output,'medication.wav'),await readFile(out));await writeFile(join(output,'medication.json'),JSON.stringify(m,null,2)+'\n');
 console.log('Review output:',output,'duration:',duration.toFixed(2),'seconds. Listen and confirm terms before copying the two files into assets/voice.');
}finally{await rm(tmp,{recursive:true,force:true});}
