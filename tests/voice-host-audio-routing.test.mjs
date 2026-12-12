import test from 'node:test';
import assert from 'node:assert/strict';
import {immutableVoiceRedirect,judgeVoiceHost} from '../dist/src/features/voice/session.js';
import {handleVoice} from '../functions/api/voice/[[route]].js';

const canonical='mi-salud-mx.pages.dev';
const frozen='4b302390.mi-salud-mx.pages.dev';
test('immutable Pages deployment voice route goes to canonical live host, other routes stay untouched',()=>{
 assert.equal(immutableVoiceRedirect(frozen,'/','','#/voice'),'https://mi-salud-mx.pages.dev/#/voice');
 assert.equal(immutableVoiceRedirect(frozen,'/','?test=1','#/voice?entry=safety'),'https://mi-salud-mx.pages.dev/?test=1#/voice?entry=safety');
 for(const [host,hash] of [[canonical,'#/voice'],[frozen,'#/labs'],['integration-deskathon-demo.mi-salud-mx.pages.dev','#/voice'],['my-example.invalid','#/voice'],['4b302390.evil.mi-salud-mx.pages.dev','#/voice'],['nothexzz.mi-salud-mx.pages.dev','#/voice']]){
  assert.equal(immutableVoiceRedirect(host,'/','',hash),null);
 }
 assert.equal(judgeVoiceHost(canonical),true);
 assert.equal(judgeVoiceHost(frozen),false);
});
test('voice capability policy is host-scoped: immutable URLs cannot make paid speech requests',async()=>{
 const env={VOICE_ENABLED:'true',VOICE_JUDGES_ENABLED:'true',VOICE_PRIVATE_HOST:canonical,VOICE_QUOTA:{prepare(){throw Error('must not access quota for caps')}},ELEVENLABS_API_KEY:'test-stub-not-real',MI_SALUD_VOICE_ID:'test_voice_123'};
 for(const host of [canonical,frozen]){
  const url='https://'+host+'/api/voice/capabilities?diagnostics=1';
  const result=await(await handleVoice(new Request(url),env,'capabilities')).json();
  assert.equal(result.speak,host===canonical);
  assert.equal(result.transcribe,host===canonical);
  assert.equal(result.reason,host===canonical?'configured_not_provider_verified':'host_not_authorised');
 }
});
