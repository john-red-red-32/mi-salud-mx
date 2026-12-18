# Feature contracts
Canonical types and async services: src/contracts.ts. Demo Repository: src/demo.ts. Views: src/features/shared.ts, FeatureView(ctx) -> HTMLElement. ISO 8601 dates, appointment times include offsets, displayed America/Mexico_City. Stable string IDs; records linked to fictional patient. Store aggregates profile, medication, labs, documents, appointments, reminders, wearable and interests. Repository read/save/reset clones snapshots; versioned localStorage mi-salud-demo-v1, shallow guard, not production validation. Use FeatureContext.update(draft => ...) for queued mutations and re-render; snapshot is cloned. Coordinate schema changes and migration with core.

- MedicationService: scan Blob -> candidates needing confirmation; confirm explicit Ingredient name/strength/unit/confirmedAt -> Medication.
- SafetyService: evaluate confirmed meds -> kind/severity/explanation/verified references; insufficient information distinct; no commercial dependencies.
- RecordsService: classify Blob -> suggested or confirmed specialty; measurements(documentId) -> typed results.
- WearableService: observations -> source-tagged sleep/snoring; insights(Store) -> evidence IDs and limitations.
- VoiceService: start/end -> status and adapter; mock or ElevenLabs.
- ResearchService: publications(interest) -> real source URL/date/title, never fabricated.
- AppointmentService: list/save/reminders; explicit times.
- ReferralService: list optional referrals with disclosure, no input to safety.

Core fixture/repository and empty referral adapter functional; other service interfaces are stubs. Views labelled integration pending. Call simulates state only, no mic; scan dialog no images yet. No clinical findings generated. Warfarin strength is fictional, not a recommendation. Patient messages es-MX.
