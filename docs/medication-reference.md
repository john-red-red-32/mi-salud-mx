# Medication references

The authenticated same-origin POST /api/medication-reference accepts {ingredient} from the canonical candidate list. Only that name goes to openFDA. A hit returns found, external, source_url, jurisdiction, checked_at (epoch milliseconds), review_status and payload with product, route and available SPL sections. Missing fields are unknown. No automatic clinical verification. Raw US labelling may differ from the Mexican product. The safety engine remains independent.

The cercavia-medication-refresh Worker uses medication-refresh.js and reference.js, binding DB to the same database as Pages VOICE_QUOTA and CLOCK to SQLite Durable Object ReferenceClock. GET / initialises one alarm once. Keep the object name stable between updates. Batches of ten recheck after 30 days, with an hourly retry on transport errors. Count candidates by status, and references by review_status. Compare source identity and full payload before clinical review. no_match means no acceptable single ingredient result in a bounded search. It does not establish absence of a product or risk.

The IMSS paracetamol note and COFEPRIS historical Tempra example are manually maintained links. Check formulation separately. The browser tests stub reference responses. Run npm run check and tests/voice-filming-browser.mjs against the local server.
