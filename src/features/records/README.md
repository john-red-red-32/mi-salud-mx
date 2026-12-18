# Records integration · core platform
This is the canonical application integration for feat/medical-records. The standalone feature at features/medical-records/ remains a separate earlier development preview, not the data source of the main application.

## Run and demonstrate
Node 22: npm install; npm run dev; open http://127.0.0.1:4173/#/records.
1. Choose **Preparar carga de diciembre**. The core's four unlinked placeholder values are replaced by three confirmed fictional source reports (Sept–Nov, on the first of each month as in src/demo.ts). No other modules' data are modified. Alternatively **Activar historial completo** prepares four confirmed reports for the fatigue demo.
2. Click **Cargar informe de Mariana**, or download the core-generated SVG from the same screen and upload its exact bytes. The integrated fixture is dated December 1 and uses canonical patient ID mariana-demo; the earlier standalone preview uses its own December 8/MARIANA-DEMO fixture and is not interchangeable.
3. Review the original report, 11.2 g/dL, the fictional per-report 12–16 g/dL reference interval and Hematología + Laboratorio suggestions. Confirm and save.
4. Open Mis análisis. Four confirmed rows (13.2, 12.5, 11.8, 11.2) and -2 g/dL delta; inspect source, filter dates, view report reference intervals.
5. Prepare consultation, select documents, add concerns/questions, copy or print.
6. Reset via Mi perfil; then choose the demo setup again. No direct storage key is used by the integrated module.

## Contract and ownership
src/features/records/service.ts is framework-independent and accepts the canonical Store. Existing src/contracts.ts and src/demo.ts are unchanged. Rich metadata is stored in typed optional recordsV1 extensions of existing medical documents and labs, plus a Store initialization marker. The existing shared repository serializes these fields, and core FeatureContext.update persists all writes. This is a proposed compatible extension; core should formalize schema types before production. The projection into Store.labs includes only confirmed, normalized numerical rows with valid date and unit. Qualitative, missing-unit and unknown-analyte readings remain in the confirmed document, not lost. Do not treat original legacy fixture rows as confirmed/source-backed; use confirmedLabs or initialize first. Archive preserves results; delete removes linked measurements.

```ts
import { confirmedLabs, trend, context, summary, provenance, initialize } from '../records/service.js';
const rows = confirmedLabs(data); // canonical Store, patient filtered
const hb = trend(data, 'Hemoglobina', 'g/dL');
const patientContext = context(data); // confirmed source refs; excludes original file bytes
const consultation = summary(data, selectedDocIds, concerns, questions);
```
- Wearable: replace the standalone records-bridge adapter with canonical trend(data,'Hemoglobina','g/dL'). Each row has documentId, measuredAt, value, unit, referenceRange; provenance(row) returns original name/value/unit, collection/report date, lab, confirmation time and conversion. Store.labs is also updated for the existing core dashboard. Do not mix dates/IDs from the standalone preview.
- Voice: getLaboratoryResults/Trend should query confirmedLabs/trend rather than a fixed voice fixture. getMedicalRecords can query context(data); conditions and medicines in documents are recorded, not active/established. No original binary is returned by context. Source IDs, confirmedAt and limitations included. Other feature branches are not modified by this PR.
- Appointments: summary(data, ids, concerns, questions) reads selected confirmed records and active medications with confirmed ingredients from the shared Store. The records page exposes its consultation dialog; appointment integration can call the service directly.
- Live extraction is not enabled. Exact synthetic SVG fixture matching only; other JPG/PNG/PDF files are preserved and manual entry is offered. Basic PDF signature checks, no embedded PDF renderer. Heuristic blur detection is not clinically validated; browser camera/printing and mobile/desktop visual checks remain outstanding. No external transmission or production storage. Existing core profile reset removes the extension.

## Checks
npm run check (existing GitHub Actions workflow). tests/records.test.mjs contains 13 integration tests including shared persistence, source provenance, fixture dates, no duplicate December, no unconfirmed data, unit conversion, qualitative/missing values, deletion, and consultation. No shared contracts or other feature code changed.
