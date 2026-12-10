# Mi Salud · medical records / Mis documentos
Isolated Deskathon feature (not a second application foundation). All patient information is fictional. No third-party calls, dependencies, accounts or deployment. Use the static preview only for demonstration; it is not production medical storage.

## Run the demo
From repository root, with this branch checked out:
```sh
python3 -m http.server 8000
```
Open http://localhost:8000/features/medical-records/ in a browser. For Node tests (Node 20+):
```sh
node features/medical-records/records.test.mjs
node features/medical-records/ui-smoke.test.mjs
```
No package installation or build step required. The UI uses standards-based browser ES modules and CSS until the shared React/core contracts exist. The service can be imported into React directly. The preview has its own demo-only localStorage namespace; the core app must replace this with its shared persistence adapter before integration.

## Demo flow
1. Click Reiniciar demostración if needed. September–November documents and their results are confirmed fictional seed data.
2. Click Cargar informe de Mariana, or download fixtures/mariana-12.svg and select it with Elegir archivos. The fixture adapter matches the entire original bytes, not the filename. A screenshot or modified image will correctly fall back to manual entry.
3. Review the original and extracted fields; Hemoglobina 11.2 g/dL, 2026-12-08, simulated report-specific reference 12.0–16.0 g/dL. Suggested folders Laboratorio and Hematología. Click Confirmar y guardar.
4. Open Mis análisis. Expected 13.2, 12.5, 11.8, 11.2 g/dL with observed delta -2.0 g/dL; per-result reference bars and source cards. Change dates, open source, inspect original.
5. Open Preparar mi consulta. Select records, enter concerns/questions, copy or use browser print/Save as PDF. Re-uploading the identical original is blocked. Reset returns to exactly three records.
6. For other files use JPG/PNG camera/photo or PDF; the original remains unchanged and the manual form is offered. Multiple files (up to eight) may represent pages of one document. Manual entry is also available with no original file.

## Service contract (records.mjs)
All service functions are framework independent. Use one state per patient or filter by patient ID.
```js
import { seed, prepare, commit, trend, context, summary, confirmedMeasurements, removeDocument } from './records.mjs';
const patient = 'MARIANA-DEMO';
const state = seed(); // 3 confirmed fictional source documents
// adapter consumes [{name, mime, base64}] and returns {mode, fields, warning?}.
// prepare never commits. UI review/correction and explicit confirmation are required.
const draft = await prepare([original]);
const confirmed = commit(state, draft, reviewedFields, chosenTags, uniqueId);
const hb = trend(confirmed, patient, 'hb', 'g/dL', '2026-09-01', '2026-12-31');
const patientContext = context(confirmed, patient);
const text = summary(confirmed, patient, chosenDocIds, hb, concerns, questions, confirmedMedicationNames);
```
- `state = {documents, measurements}`. `prepare(originals, adapter?, quality?)` returns draft: original files as base64, separately extracted fields, suggested categories, mode, warning, createdAt. The adapter is trusted code; document text is untrusted data. Unrecognized/malformed extraction returns manual fallback. A live adapter must enforce the same structured allowlist and explicit consent; do not execute instructions embedded in documents.
- `fields` shape: `{type,title,patient,date,provider,professional,text,conditions:string[],medications:string[],followup,notes,measurements:[]}`. Measurement draft fields: `{name,value,unit,lower,upper,collectionDate,reportDate,lab,kind:'numeric'|'qualitative',page?}`. Missing strings are blank; numeric parser accepts decimal period/comma and rejects unsupported representations. Unknown analytes are retained but excluded from trends.
- `commit` produces new state, with original and extracted values preserved, patient-confirmed fields, source ID, timestamps and tags. No diagnoses are inferred. UI corrections keep previous confirmed snapshots in revisions. Document deletion removes linked measurements. Archiving hides records from the main folder but intentionally preserves confirmed measurements. Exact file duplicates and same patient/date/lab/analyte/value/unit measurement duplicates are rejected; same-day matching results without specimen IDs may require manual review.
- `confirmedMeasurements(state,patient)` yields original name/value/unit/reference, normalized analyte/unit/value where compatible, dates, lab, sourceDocumentId, page, confirmationStatus and confirmedAt. Missing values/units/reference/date and qualitative results are preserved, not plotted as numerical results. The only cross-unit conversion is haemoglobin g/L to g/dL (1/10, dimensional metric conversion); identical unit strings otherwise form separate series. No global reference interval is supplied. Sample type/fasting status and full LOINC/UCUM mapping are not implemented; do not generalize this limited dictionary to clinical-grade equivalence.
- `trend(state,patient,analyte,unit,from?,to?)` returns chronological measurement objects, delta and limitations. Values are observed measurements; no clinical interpretation. Source-specific reference intervals are retained and converted alongside the value.
- `context(state,patient)` returns confirmed document summaries, measurements, recordedConditions, recorded medications and notes with document IDs and dates, and **establishedConditions: []**. Wearables and voice should consume only confirmed results; recorded conditions are not established clinical conditions and must never be automatically forwarded to medication safety. Voice should quote source/date/unit, explain observed change only, and mention limitations. Appointment integration can call `summary` with selected IDs and confirmed medications supplied by the medication module.
- `save(storage,state)` / `load(storage)`: Storage-like object, isolated demo key. Never store real medical data here. Reset uses seed(). No shared schema files changed.

## OCR decision and limitations
Deterministic adapter only. No real OCR/AI extraction or external transmission. For later local OCR investigate Tesseract.js (image OCR, no native PDF support) and Mozilla PDF.js (PDF rendering/text extraction, not OCR); use pinned local assets/language data, page-by-page extraction, field provenance/confidence and explicit review. https://github.com/naptha/tesseract.js and https://github.com/mozilla/pdf.js.
PDF validation is basic signature/EOF/startxref checks only, not a full parser; internally malformed PDFs may pass. PDF originals can be saved/opened in the device's native viewer, no in-app PDF page renderer. JPEG/PNG checks combine signatures and browser image decoding; image blur detection is an uncalibrated resolution/edge-variance heuristic and can misclassify. Maximum 2 MiB total/8 originals; browser localStorage quota may limit accumulated records. No true OCR confidence scores. Type, name, unit, sample and reference-interval equivalence need further clinical validation. PDF export uses browser print rather than a dedicated generator. No production authentication/encryption/access control. No external service integration, no costs or public deployment.

## Validation
35 service assertions executed against connector-retrieved source in a JavaScript isolate; 12 additional UI handler smoke checks executed with a simulated DOM against committed browser code; synthetic SVG bytes verified equal to the fixture. Static selector and JavaScript syntax checks passed. This is not a native browser or CSS visual test. Run the two Node commands above and verify at mobile/desktop widths before presentation. Node CLI execution and real-browser camera/PDF/layout/print testing not verified in the development runtime because direct GitHub network access was unavailable. No build artifacts or screenshots are claimed.
