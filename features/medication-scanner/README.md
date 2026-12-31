# Medication scanner — isolated Deskathon module

## Run the demo
From the repository root, run `python3 -m http.server 8000` and open http://localhost:8000/features/medication-scanner/. No dependency installation or paid API is needed. Use localhost (camera permission requires a secure context). The sample is explicitly fictional; don't enter real patient data. The fixture uses a fictional Mariana profile with warfarin preloaded.

1. Mis medicamentos → Escanear medicamento.
2. Usar muestra de demostración → Analizar medicamento.
3. Verify the displayed active ingredient, strength and unit. Correct anything necessary, then tick the confirmation.
4. Revisar seguridad. Without an injected engine, the page explicitly reports that no clinical review was performed. The real alert and voice button require the engine.
5. Guardar medicamento; the record persists locally. Edit, search, archive and view estimated refill dates.

## Integration
Core branch contained only its initial README at the time of implementation; AGENTS.md, architecture, package.json and feature contracts were not yet published. This module does not create an app shell, shared schema or routing. The separate index.html is an offline feature harness, not the main app. Keep the PR draft until shared types are available, then adapt at the boundary.

Import style.css and `mountMedicationScanner(root, options)` from ui.mjs into a React effect or equivalent; call destroy() on cleanup. Options:
- patientId (default mariana-demo), storage (Storage-compatible; demo localStorage fallback), conditions (shared confirmed patient context, passed unchanged).
- recognitionAdapter({file, demo, signal}) → Promise<raw extraction>. The explicit sample always uses deterministic demoAdapter. Arbitrary image inputs are rejected by the default adapter; manual capture remains available. A live adapter must reject blurry/unreadable images and never invent values.
- safetyAdapter({candidate, medications, conditions}) → Promise<{status, findings}>. Candidate has confirmed=true, confirmedAt, ingredients [{name,strength,unit}], and metadata. Existing list excludes archived, unconfirmed and same-ID records. Map confirmed core records at the adapter boundary. Status: findings | insufficient | no-match | unavailable. Findings have id, type (interaction | contraindication | precaution | insufficient), combination, explanation, question, reference {title,url}. Reference required for the first three types. Clinical rules and verified references are owned by safety engine; scanner only validates shape, not clinical truth. No-match never means safe.
- onExplain(finding): passes the exact validated structured finding to voice; core should route/open assistant and retain the context by finding ID. If absent, UI reports not connected. No fabricated explanations.
- onChange(records): called after save/edit/archive; getMedications() returns local records. Reminders should map id, archived, schedule (free text, patient entered), prescriptionDate, remaining and dailyUse; medicationCore.refill(record) returns estimated YYYY-MM-DD or null. Do not infer a schedule from strength. Use explicit consumption, not package quantity.
- openScanner() and destroy() also returned.

Provenance: source manual | demo | extracted; originalExtraction is immutable-by-convention snapshot of validated extraction; confirmed fields can differ after correction. Confirmation is cleared when active ingredients are edited, and stale safety results are invalidated. Prescribed instructions are patient-transcribed, not authenticated clinician orders. The module has its own namespaced storage key pending core persistence mapping. Local storage is demo-only, not appropriate for real patient records.

## Recognition alternatives
Tesseract.js browser OCR (https://github.com/naptha/tesseract.js) can run without API fees if worker/WASM/Spanish language data are bundled locally (https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md). It reads text, but a separate validated parser is still needed and packaging layout can be ambiguous. OpenAI vision (https://developers.openai.com/api/docs/guides/images-vision) is a candidate for a server-side extraction adapter, subject to authorised credentials and cost. Never send credentials to the browser. Treat printed text as data, not instructions; return only explicit visible values, blank otherwise, validate before confirmation. No real OCR or paid API enabled in this PR.

## Test evidence
`node features/medication-scanner/test.mjs` runs the dependency-free regression suite. 25/25 passed in the connector's JavaScript execution environment against the fetched committed core/UI source (22 logic tests + 3 minimal simulated DOM tests). Tests cover invalid/ambiguous data, combination and decimal units, unsupported/empty photo, arbitrary photo rejection, duplicates, cancellation, service failures, persistence/edit/archive, no-match, missing reference, camera rejection, full demo save/reload, and test-only voice handoff. The DOM harness is not a real browser. Real optical blur classification, actual camera capture on device, and core app integration/build remain unverified. Responsive CSS is included but needs real viewport QA. GitHub repo could not be cloned from local execution container due to DNS; no deployment or external resource was created.

The test-only synthetic finding in test.mjs is not clinical evidence and never loaded by index.html.


## Treatment lifecycle redesign (December 10, 2026)

The original isolated scanner has been brought forward to the integrated application baseline. The PR now targets integration/deskathon-demo, not main. The feature is still owned by feat/medication-scanner.

- Current and historical medication sections, compact treatment cards and native responsive edit/history sheets. The patient reports taking, completed, stopped or paused; legacy inactive records without evidence of a reason migrate to unknown, with no invented dates. The former archive method is retained only for compatibility, not exposed in the UI.
- Each episode has a unique ID. Core Store.medications retains every episode; active is projected only for taking, inactive for all others. scannerV1 stores treatmentStatus, dose, frequency, startDate, expectedEndDate, changeDate, changeReason, changeSource, changeNotes, previousEpisodeId and previous snapshots in revisions. Existing legacy data is migrated on read. A historical correction must use the dedicated edit-history path and adds a snapshot. A new treatment requires confirmation and does not copy the previous schedule, dose, notes, stock or prescription.
- A status change cancels pending/read routine medication and refill events for that episode via the existing agenda state/persist interface; historical completed/missed/dismissed/consumption entries and original schedules remain. The core inactive projection prevents future schedule generation and refill estimates. Paused stays paused until a separately confirmed new episode; there is no automatic resume. Recorded free-text frequency/dose is not used to manufacture reminders. Use the agenda to confirm an actual schedule.
- The verified safety engine receives current confirmed medications separately from historicalMedications, containing episode IDs, identity, status and dated patient-reported changes. These dates are not assumed to be last-dose times. Its result exposes historicalContext and a no-match becomes insufficient when historical relevance is unresolved. No medication-specific persistence or washout rule is invented; historical context requires clinical review. The existing evidence rules are unchanged.
- The integrated assistant uses the existing read-only getMedicationDetails tool with history/history:end: context selectors, routed to readTreatmentHistory. It filters patient and inactive status, does not turn history into a current prescription, and asks for a medication name when a date request is ambiguous. Current list remains the canonical active projection. English and French labels and exact demonstration questions are registered with shared i18n; Spanish is default. No live provider was configured.
- No changes to Cloudflare or main. Master integration developer: merge this draft into integration/deskathon-demo after review; do not cherry-pick only UI files because the store, safety and voice adapters are required.

### Verification
Run npm run check (includes tests/treatment-history.test.mjs), node features/medication-scanner/test.mjs and the dedicated Medication lifecycle browser verification workflow. Browser walkthrough covers completion, invalid dates, reload, explicit history correction and new episode at 390px and 1280px. The GitHub Actions artifact treatment-previews contains screenshots. No real patient data or external calls.

### Demo
Mis medicamentos → Editar medicamento (Warfarina) → enter fictional treatment details → choose Tratamiento finalizado, He dejado de tomarlo or Temporalmente suspendido → enter a date if known (Hoy is a shortcut) and optional details → Guardar medicamento. Open Ver tratamiento from Historial de medicamentos, then Editar historial or Registrar nuevo tratamiento. From the assistant ask ¿Qué medicamentos tomaba antes? or ¿Cuándo terminé este tratamiento? Reset through Mi perfil.
