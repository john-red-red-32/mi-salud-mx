# Voice V3 — presentation and i18n handover
Feature branch only. Preserve integrated engine.ts/runtime.ts and shared data contracts; merge V2/V3 voice index + config + consent + presentation + cards + dialogue + demo bridge and CSS, not the old integration voice screen. The adapter accepts the existing integratedVoiceServices and canonical safety handoff. Configure on bootstrap:
```ts
configureVoiceExperience({
  locale: () => language(currentLocale()),
  translate: (source, l) => translate(source, l === 'en' ? 'en-GB' : l === 'fr' ? 'fr-FR' : 'es-MX'),
  avatarUrl: '/mariana.svg',
  services: (data, entry) => integratedVoiceServices(data),
  demoServices: /* canonical scanner safety adapter as VOICE_V2.md */,
  terms: /* optional central application terms page */
});
```
The language event mi-salud-language remounts the voice view and terminates the old session; view-owned localized nodes opt out of the global text-mutating observer. No user text is auto-translated. The new local intent adapter supports common Spanish/English/French intents; not a general multilingual LLM. Spanish audio is explicitly unavailable in the other two languages until matching recordings exist. Live provider must honor selected locale at token service; not provisioned.
First-use audio consent stored only as versioned boolean, revocable via overflow. This is an acknowledgement specifically for fictional audio/context with ElevenLabs, not blanket health-data permission. No consent for prerecorded or local text. Prototype terms modal can be used by master as central page or replaced with shared terms callback. No server-side policy enforcement or retention implementation.
The presentation adapter captures the actual Result.data from existing services; supports runtime insight.trend.records + insight.wearables and legacy fixture shapes. No clinical rule reimplementation. Reference status derived only from recorded reference interval; no default normal range. The summary contains natural dates, observations and questions, no raw IDs; copy, print and plain text export. The UI suppresses duplicate cards by category and alert reference. Use the actual integration test in voice-canonical.yml to prove confirmed records; synthetic standalone browser fixtures are for layout only.
Current integration browser tests must use Empezar conversación -> first-use Aceptar e iniciar llamada or Continuar por escrito, then fallback; or overflow -> Conversar por escrito. Keep public preview mic and outbound restrictions. Real ElevenLabs recording still requires voice selection/approval; no credits spent. 
