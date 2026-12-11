# Mi Salud — global visual standard
Consumer health, calm and personal. **Mantén el control de tu salud.** The dashboard establishes the visual language for every feature. This is a fictional Deskathon prototype; design never changes clinical classification or the underlying evidence.

## Canonical tokens
Use `design-system.css` as the last shared stylesheet (after legacy feature styles and `health.css`). `src/design.ts` owns the category-to-route mapping and stroke icons. Never hard-code a second brand palette.

| Category | Surface | Accent | Readable text |
| --- | --- | --- | --- |
| Brand | #F7F5EE | #32634F | #294C3D |
| Labs | #E3EDE5 | #527D68 | #375B49 |
| Appointments and consultation | #E5EDF5 | #5B7896 | #405D79 |
| Medication and prescriptions | #F2E9D7 | #96713B | #795A2B |
| Research / specialist studies | #EDE6F2 | #877297 | #635174 |
| Activity and sleep | #E2EEEE | #527F82 | #365F62 |
| Medical history | #EEE7DE | #927D69 | #685744 |

Use `--mi-*` tokens and `--category-bg`, `--category-accent`, `--category-ink` inherited from `data-category`. The app sets them on the main route; nested components may explicitly override a category, e.g. a laboratory provider in commercial services. Use deeper category text for contrast; the supplied accents are decorative, not default small text. Voice and profile use the sage/lab family. Commercial cards use the service category. 
Clinical attention is independent of navigation: `--mi-warning-*` and `--mi-danger-*` are reserved for actual findings or errors; use `alert(message, 'warning'|'danger')` only when warranted. The default alert is informative. A missing-data or simulated-data message is not proof of safety or a clinical warning. Always show status in text as well as colour.

## Components and layout
- Use `ui.el`, `card`, `button`, `field`, `alert`, `modal`, `trend`, `iconButton`, `categoryChip`, `portrait`, and `actionMenu`. `lineIcon` provides the common 24px SVG stroke language. Icons with actions have accessible names and visible keyboard focus.
- Inter for every heading, body, control and measurement; local WOFF2 only, with system sans fallback. Use restrained 18px cards, 11–14px controls, 12px gaps, 44px primary/action targets, soft borders, subtle shadows. No decorative warning colours.
- Use compact two-column mobile grids for metrics, small summary cards and medication list cards where space allows; keep dense forms, clinical explanations, calendars, long provider descriptions and detailed records full width. At <=330px simplify grids. Desktop sidebar and mobile menu remain available.
- Header search navigates sections; plus opens existing scan/document/appointment actions. Bell opens the existing notification centre. Do not duplicate data or create a second action handler.
- Keep primary tasks visible; use native details for filters, secondary menus and chronological history. Native dialog provides keyboard focus and desktop popup/mobile bottom sheet. Preserve all consent, evidence, confirmation and error messages.
- Use the bundled fictional Mariana portrait consistently; this asset is currently an illustration, not a photograph. Do not represent a real person as the patient.
- Charts show recorded data with units and accessible descriptions. Never assign clinical severity from a design colour or an upward/downward trend. Keep clinical alerts traceable and commercial actions optional.
- Mexican Spanish throughout. Respect reduced-motion preferences; no essential information depends on animation. No horizontal scrolling on ordinary mobile widths.

## Integration contract
Feature owners keep existing route IDs, services and shared Store. Prefer shared components and category-scoped CSS rather than duplicating global rules. New standalone feature CSS must consume the shared tokens or include a local fallback for standalone demos; avoid overriding global button, dialog and alert semantics. Coordinate changes to shared app/build files with the integration branch; do not replace the current build asset list. Preserve the original feature branches and master draft PR.

## Verification
`npm run check` includes unit, type, lint and build checks. `tests/design-system-browser.mjs` exercises route categories, accessible navigation, disclosures, and screenshots at mobile and desktop widths; the existing integrated browser tests verify the clinical, appointment, research and commercial handoffs. Review the current Cloudflare preview commit, not a stale cached deployment.

## Compact cross-app refinement
The sidebar uses the shared fictional portrait as its primary identity, linked to profile; the wordmark is secondary. Calendar days are borderless, near-square, with explicit selected state and accessible appointment/notice counts. The medical file groups recorded documents by month, with a compact row and optional capture/filter/action disclosures. Pharmacy defaults to a fictional local preference on first initialization only, never pre-authorizes sharing, and does not overwrite a removed or disconnected preference. Keep simulated provider, payment, source and clinical limitations near the relevant action; use the shell demo indicator for general fictional-data context. Use compact-actions for paired actions and retain full-width forms where needed.

## Editorial typography and clinical data
The chat design examples establish a restrained editorial hierarchy. Use contemporary sans-serif for every heading, including welcome and document titles. Use the shared system sans stack for ordinary card headings, medical warning titles, conversations, labels and controls. Use --mi-font-data (same sans stack) with tabular lining numerals, medium/semibold weight, and smaller distinct units for lab results, sleep duration, medication supply, calendar dates and trend values. Use tabular sans-serif numerals for clinical values. Prefer 23–28px summary values and 32–42px detailed laboratory values, with room for units and responsive wrapping. Body copy is normally 14px with 1.55 line-height; use 12px secondary text sparingly, not for essential warnings. Shared card padding is 16px desktop / 13px mobile with 8px internal rhythm. Maintain accessible touch targets and soft semantic category surfaces. Clinical warning title and icon must remain clear; contraindication versus interaction colors and clinical meaning are owned by the safety feature. Never introduce a conflicting safety classification through CSS. The integration owner should reconcile these tokens with any newer feature styles and verify mobile widths, three locales and browser-computed typography before deploying.

## MASTER layout correction
The user-facing page is not a form inside a card. The overview is flat, with two equal action tiles and compact current/history medication rows. Use one major editorial heading per view, sans-serif card titles, restrained status labels, a single semantic surface per clinical finding, and text actions for secondary navigation. Keep medication confirmation, all verified evidence and relevant uncertainty; no clinical meaning changes. The dashboard greeting and consultation card use compact proportions, and browser translation is discouraged because the app provides native ES/EN/FR translations. Verify visible hierarchy, not just successful navigation.

## Final founder correction (supersedes prior editorial guidance)
Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif everywhere. No serif. Page titles 30px desktop / 26px mobile, welcome 28px, section 19px, card 16px, body 14px. Borderless pastel cards, 20px radius, 14–16px padding. Rose warning #F5E2E2, accent #984B50; clinical classifications unchanged. Local Inter asset and photographic fictional portrait remain pending verification; system fallback currently applies.
