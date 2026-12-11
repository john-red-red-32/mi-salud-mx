# Medication safety — isolated Deskathon feature

Version: 2026.12.10-1. Fictional patient data only. No network, AI, commerce or paid integration is required. This is a deliberately limited reference library, not clinical clearance or a production decision-support system.

## Run
From repository root:
```sh
node features/medication-safety/core.test.mjs
node features/medication-safety/ui.test.mjs
python3 -m http.server 8000
```
Open http://localhost:8000/features/medication-safety/demo.html. Select Mariana, then “Ver evidencia clínica” and “Explícame esta alerta”. The latter displays the exact structured voice payload, not a real phone call. The other menu entries demonstrate respiratory risk, duplicate paracetamol, contraindication, insufficient information and no matching rule. Do not expose this demonstration publicly as medical advice.

## Contracts
Framework-independent ESM implementation with TypeScript declarations (core.d.mts and ui.d.mts). No application foundation is recreated. Core branch initially contained only README. Its subsequent contracts and AGENTS.md were reviewed, the published baseline was merged into this feature branch, and PR #3 was retargeted to feat/core-platform. Scanner contract was inspected and tested against feat/medication-scanner.

```ts
import { safetyEngine } from './features/medication-safety/core.mjs';
import type { SafetyInput, SafetyProvider } from './features/medication-safety/core.mjs';
const input: SafetyInput = {
  medications: [
    {id:'war',confirmed:true,form:'Tabletas',ingredients:[{name:'Warfarina',strength:'5',unit:'mg'}]},
    {id:'ibu',confirmed:true,form:'Tabletas',ingredients:[{name:'Ibuprofeno',strength:'400',unit:'mg'}]}
  ],
  history:{conditionsReviewed:true,allergiesReviewed:true,conditions:[],allergies:[]}
};
const result = safetyEngine.evaluate(input);
const provider: SafetyProvider = safetyEngine;
const voice = safetyEngine.voiceFinding(result, 'MS-DDI-001');
```

Only set reviewed flags after explicit confirmation. Never derive them from an empty array. A condition requires a clinician-origin confirmed diagnosis, code 'copd' or 'nsaid-induced-asthma'. Recorded allergy may be explicitly confirmed by patient or clinician. Contradictory positive/negative records are not accepted as condition-specific evidence. Ordinary asthma, snoring, sleep data and fatigue do not establish these diagnoses. Unrecognised conditions/allergies result in incomplete coverage. Oral route is accepted explicitly or inferred from an unambiguous tablet/capsule form; other or unknown routes are not assessed. Strengths must be confirmed; mass units are normalised, not converted into equivalent salt dose or daily dosing. All active medication entries are assumed concurrent; archive inactive entries. A candidate under consideration is hypothetical concurrent use, not evidence it has already been taken. The same rule appears once, with matching records attached. No risk probabilities are calculated.

### Scanner v0
The inspected scanner core exposes safety(draft, checked, existing, conditions, adapter). Use safetyEngine.scannerAdapter as the adapter. Its expected candidate has confirmed:true and confirmed strength/unit; candidate ID is created if absent. It filters archived records and replaces candidate with matching record ID.
```ts
const report = await medicationCore.safety(draft, checked, existing, conditions, safetyEngine.scannerAdapter);
```
The legacy scanner only accepts interaction/contraindication/precaution/insufficient types and strips findings when status is not findings. Adapter preserves canonical results in allFindings and maps duplicate → precaution, unsupported → insufficient for that contract. The scanner itself drops metadata for non-findings outcomes; update scanner display to preserve message, limitation, and allFindings, and pass full reviewed history via a closure:
```ts
const adapter = (request: Parameters<typeof safetyEngine.scannerAdapter>[0]) =>
  safetyEngine.scannerAdapter({...request,history:reviewedHistory});
```
Until that integration lands, pass unconfirmed existing entries to the canonical engine directly: scanner v0 filters them before adapter. Do not make reviewed-history assumptions. Never pass a legacy mapped finding to the voice service without restoring canonical allFindings.

### Dashboard / voice
```ts
import {renderSafety} from './features/medication-safety/ui.mjs';
import './features/medication-safety/safety.css';
container.replaceChildren(renderSafety(result, {
  voiceFinding:safetyEngine.voiceFinding,
  onExplain:payload=>openVoiceExperience(payload)
}));
```
The voice endpoint should retrieve a server-side result belonging to the authenticated patient/session and call voiceFinding(result, id). Never accept user-supplied conclusions. The returned payload contains exact structured finding, confirmed medication details, original explanation/rationale, reference, question and limitations. An unavailable payload is not a clinical conclusion. Use the supplied policy as an additional guard, not the sole guard; render or speak the canonical explanation verbatim for the clinical determination. Do not let the LLM add rules or suggest prescription changes. The demo only shows the payload and does not configure ElevenLabs. The UI uses a real accessible details element, a labelled section, category labels, and neutral coverage messages. No green safety approval.

## Rules and source provenance
All rule objects include stable IDs, criteria, jurisdiction, source date, verification date, section, rationale, patient-facing Spanish and limitations. Review date 2026-12-10. No invented ordinal severity; sources describe possible outcomes rather than a comparable severity scale. The finite library is immutable; missing, altered or extra evidence causes unavailable status. A new provider needs independent validation; do not inject unreviewed rules into this library.

- MS-DDI-001: oral ibuprofen + warfarin; bleeding risk. DailyMed ibuprofen, Precautions / Drug Interactions / Warfarin-type anticoagulants; label updated 2025-10-27. https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4b75bd6f-5455-4237-991c-eacc0fdcf709
- MS-DDI-002/003: gabapentin or pregabalin + oral morphine, respiratory depression/sedation risk. FDA safety communication, Issue and Recommendation, 2019-12-19. https://www.fda.gov/safety/medical-product-safety-information/neurontin-gralise-horizant-gabapentin-and-lyrica-lyrica-cr-pregabalin-drug-safety-communication
- MS-PRE-001/002: gabapentin or pregabalin with clinician-confirmed COPD; FDA same communication. Precaution, not contraindication.
- MS-CON-001/002: ibuprofen with clinician-confirmed NSAID-induced asthma or confirmed ibuprofen allergy; DailyMed ibuprofen Contraindications. No inference from generic asthma.
- MS-DUP-001: confirmed oral paracetamol in two separate records; DailyMed acetaminophen 500 mg, Warnings / Do not use; label updated 2026-06-04. https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=537219ac-552a-a30e-e063-6394a90aa9d1

Normalisation reference trail: FDA acetaminophen/paracetamol synonym https://www.fda.gov/drugs/safe-use-over-counter-pain-relievers-and-fever-reducers/acetaminophen ; morphine sulfate identity https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=58476a6b-b54b-5491-e063-6394a90a38c6 ; warfarin sodium https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=b1bd0d02-eccb-4449-82b9-9b552835029e&type=display . Brand hints only for exact US presentations, not definitive Mexican mappings: Advil tablets https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3ca752d8-957c-21b4-e063-6294a90a5285 ; Tylenol Regular Strength https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1622f694-4d63-4c56-8737-fae31f0ecfb7 . Confirm actual ingredient and strength regardless. No fuzzy matching or automatic splitting of unconfirmed text.

Mexico: COFEPRIS provides registration listings and IPP guidance. https://www.gob.mx/cofepris/documentos/registros-sanitarios-medicamentos and https://www.gob.mx/cofepris/documentos/guia-para-estructurar-y-redactar-la-informacion-para-prescribir-e-instructivo . These sources establish the local framework, not the exact individual rules. Mexican product-specific IPPs for these cases were not verified; current rules are explicitly US references. A Mexican government consumer paracetamol guidance page surfaced but was not retrievable in full; not used as a rule source. Before clinical deployment obtain current Mexican IPPs and independent clinical/pharmacy review.

## Coverage and future providers
Six canonical ingredients. Only one duplicate rule (paracetamol). Other duplicate ingredients, other opioids and broad classes, sleep apnea, pregnancy, renal function, age, dosages, complex formulation/route and timing interactions are not covered. Unsupported drugs are explicitly marked; even two supported drugs with no match are not safe by implication. No-match does not mean reviewed comprehensively. complete is always false. Commercial services are neither input nor dependency.

Provider interface is structural and supports synchronous local or asynchronous future services. A production implementation should version source, taxonomy, country, coverage and updates, validate codes and evidence, preserve audited clinical results and explicit unavailable states, and keep licensed data server-side. Confirm patient-facing display, translations, redistribution, caching, geographic scope, update rights, clinical governance and commercial separation in contract. Candidates:
- PLM México/LatAm: local IPP-based product information, interaction engine, and consumer content; contact for API and licensing. https://www.medicamentosplm.com/faq and https://bisoft.serviciosplm.com/ . Commercial content exists: clinical selection must remain independent.
- DrugBank: interaction and product API, license-scoped regional coverage. Mexico product coverage and patient-facing rights require written confirmation. https://docs.drugbank.com/api-docs and https://go.drugbank.com/clinical/
- Medi-Span: embedded medication data and screening; ask about Mexico product catalogue, Spanish clinical content and rights. https://www.wolterskluwer.com/en/solutions/medi-span
No commercial contracts, data scraping, API keys, or fees incurred.

## Verification
47 core assertions executed against source in a JavaScript runtime; 6 UI assertions executed using a minimal DOM double (not a browser); cross-feature integration executed against fetched scanner source, and it returned findings with MS-DDI-001. No browser screenshot or full platform build was executed: direct git access from local container failed DNS, and platform was still being developed. Node test commands are provided for reproducible execution. Type declarations were authored, not compiler-checked in that initial runtime. No clinician sign-off. No production deployment.

## Core platform handover (after baseline publication)
Strict TypeScript adapter: `src/features/safety/adapter.ts`. It accepts the real CoreMedication shape and explicit supplemental route/form and history metadata, then calls a supplied SafetyProvider. No automatic route assumption for core records.

```ts
import {makeCoreSafetyAdapter} from './features/safety/adapter.js';
// Provide the locally packaged engine at composition time.
const service = makeCoreSafetyAdapter(safetyEngine);
const report = await service.evaluateDetailed({medications, medicationContext, history});
```

Core contract gaps for coordination: Medication currently lacks route/form; Store lacks confirmed conditions/allergies and reviewed flags; SafetyFinding.kind omits duplicate/unsupported and severity excludes not-graded; SafetyService returns only an array, losing unavailable/no-match status. Do not map unknown severity to moderate/high or strip statuses. Use evaluateDetailed until core expands the contract. The static core build currently copies only index.html and styles.css; copy features/medication-safety/core.mjs, ui.mjs and safety.css to dist/features/medication-safety at build time, or integrate via an agreed bundling approach. Do not independently change core-owned build or shared contracts. Adapter is injectable so this does not block isolated tests. Core UI still needs composition wiring; no core screen was overwritten.

Additional verification: strict TypeScript 5.8.3 compilation of the adapter with the relevant core contract excerpt and declaration file passed in a local temporary project. Four additional adapter assertions executed against compiled adapter logic, fetched actual core fixture and fetched actual engine: all passed. 47 core + 6 UI + 4 adapter = 57 assertions; separate scanner compatibility smoke test passed. Full application npm run check and browser checks not executed in this environment. A Node-native adapter test is committed under tests/ for the core CI. No full platform build claimed.

## Live scanner → voice handoff (cross-branch follow-up)
The scanner and voice branches are now published. `handoff.mjs` / `handoff.d.mts` implement a scoped in-memory bridge to the actual voice module's synchronous Services contract. No frozen snapshot is needed for scanner-origin alerts. The final integrator owns view composition:

```ts
const handoff = createSafetyHandoff(safetyEngine, {
  patientId: ctx.data.patient.id, fictional: ctx.data.patient.fictional,
  history: () => reviewedHistory,
  baseServices: makeDemoServices(ctx.data)
});
const scanner = mountMedicationScanner(root, {
  safetyAdapter: handoff.scannerAdapter,
  onExplain: finding => {
    const options = handoff.open(finding);
    if (options) openVoiceScreen(createVoiceView(options));
  },
  onChange: records => { handoff.clear(); syncRecords(records); }
});
// Clear on profile reset, session end, route disposal or changed medication/history.
```

The integration functions openVoiceScreen/syncRecords are composition placeholders, not existing core exports. The host must clear the bridge on relevant data changes and discard it at session end; never use it across patients. The bridge is intentionally restricted to Mariana's fictional profile and is not an authentication boundary. A scanner-origin alert is only accepted if the current report contains matching canonical clinical fields. Voice tool reads are bound to the selected finding ID and invalidated on subsequent review/reset. Base services cannot supply safety findings or pharmacist questions in place of the engine. The legacy scanner may display duplicate as precaution; canonical voice result preserves duplicate. For actual live ElevenLabs this is just the scoped data adapter; provider still unprovisioned.

Verification: 10 assertions passed against the actual fetched scanner and engine sources. 3 additional assertions passed using the actual voice response function (TypeScript annotations erased manually) and runtime bridge: exact explanation, exact pharmacist question, no clinical card after revocation. A standalone regression suite is included in handoff.test.mjs. Whole-platform build and real browser / live call not executed. No other branch edited.

## 2026-12-10 refinement — clinical history and warning cards

Version 2026.12.10-2 adds MS-CON-003: clinician-confirmed historical recurrent peptic ulceration, two independently identifiable episodes with distinct dates and source document IDs, confirmed on/after occurrence, and a confirmed 400 mg oral tablet. AEMPS CIMA https://cima.aemps.es/cima/dochtml/ft/83436/FT_83436.html sections 4.3/4.4, revision April 2025; corroborated by UK SmPC https://www.medicines.org.uk/emc/product/7020/smpc section 4.3, revised 26 June 2026. Mexican national compendium supports GI risk with ulcer history but equivalent exact product-specific contraindication not verified. Rule explicitly excludes other strengths/forms, a single historical episode, symptoms, anaemia, or unverified diagnoses; uncertainty retained. Active ulcer is a separate contraindication, not evaluated by this rule. US warfarin interaction retained unchanged.

`mariana-history.mjs` is the one fixture source. `src/features/safety/history.ts` initializes the shared Store once and links episodes to three clinician-origin fictional documents with recordsV1 shape compatible with records service; `src/demo.ts` seeds/reset/migrates saved demo state. Dates chosen for demonstration: 2024-03-18 and 2025-08-12; review 2026-12-01. Removing a source document removes its episode from safetyHistory; no automatic restoration after initialization. Reviewed allergies means no known allergies reported, not guaranteed absence.

### Scanner / master integration

In scanner bridge createSafetyHandoff options pass `history:()=>safetyHistory(ctx.data)` from src/features/safety/history.ts. Do not default other patients to reviewed history. Use the shared renderSafety(result,{voiceFinding:safetyEngine.voiceFinding,onExplainReview:()=>{const options=handoff.openReview();if(options)openVoice(options)},contacts:existingFictionalContacts,locale:currentLocale()}) in place of the legacy card loop. Pass canonical result (including allFindings), and keep canonical gaps on non-findings statuses. Load safety.css and package translations.mjs and mariana-history.mjs. Add safetyMessages (from translations.mjs) to the app translation catalogue or use translateSafety fallback with the existing translator. Do not translate machine IDs or alter canonical evidence.

For a new candidate, review it hypothetically as treatmentStatus:'proposed', regardless of whether intended saving status is pending. The scanner lifecycle currently has no pending-clarification option: add that status and exclude it from current/taking and historical exposure calculations; save newly scanned prescriptions as pending by default, especially after clinical findings or insufficient review. recordPendingMedication(data,medication) is a shared-store helper that writes inactive + explicit pending-clarification metadata and refuses overwriting active treatment. Preserve metadata in scannerV1, display a pending section, do not treat it as stopped or completed, and require separate explicit patient confirmation before recording an actual start. Scanner developer owns these lifecycle changes. No real dialing; only show provided fictional contacts. UI groups nonclinical notices in one details disclosure.

### Voice
handoff.openReview() returns a scoped Services adapter with entry id medication-safety-review, returns both unchanged findings and both references in data, and one combined consultation question. Use this instead of open(finding) from the consolidated button. Single-alert interface still available. Render both reference links from data.references if voice UI supports it; existing card URL is only first reference. Do not regenerate prerecorded audio. For medical-history questions use shared Store documents and established episode provenance, not lab inference.

### Verification
47 original core assertions and 32 new refinement assertions passed in JS runtime against source. New checks cover both findings, exact dates/IDs, duplicate/invalid episodes, incomplete history, pending existing medication exclusion, evidence, grouped DOM cards and EN/FR wording. GitHub Actions run 48689006567 passed dependency install, lint, typecheck, build and all 12 core Node tests (including 3 new shared history/pending tests). Browser layout, full scanner lifecycle wiring and actual voice view remain dependent on master/scanner integration. No deployment from this branch.
