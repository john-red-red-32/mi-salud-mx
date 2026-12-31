# Samsung Health integration feasibility — 10 December 2026
## Recommendation
Use a native Android companion or Android wrapper with an explicit native plugin (Kotlin) reading Health Connect first. Galaxy Watch sends observations to Samsung Health on the phone; Samsung Health shares supported records with Health Connect when enabled. The web prototype cannot directly read this native store. Request per-type read permissions, identify source package/device, normalize records locally, synchronize only consented fields to the patient-scoped backend, and handle revocation and deletion. Keep direct Samsung SDK adapter optional for Samsung-specific fields. No native integration is implemented in this Deskathon branch.

| Measurement | Samsung Health Data SDK | Health Connect |
|---|---|---|
| Sleep duration, sessions, stages | SleepType includes duration and sessions/stages | SleepSessionRecord; use actual stages when available |
| Bedtime, waking time | Session timestamps | Session timestamps |
| Interruptions | Can represent recorded awake stages; not a guarantee every awakening recorded | Awake stages if present |
| Snoring counts, audio, duration | No documented public field or associated type found | No documented snoring record type |
| Heart rate | Heart rate data type | HeartRateRecord; Samsung documents sync |
| Resting heart rate | No separately listed public type; do not substitute generic heart rate | RestingHeartRateRecord exists; Samsung-specific sync not verified |
| Blood oxygen | Blood oxygen, including associated sleep observations | OxygenSaturationRecord; Samsung documents sync |
| Steps | Aggregate operation | StepsRecord |
| Exercise/activity | Exercise, activity summary aggregate | ExerciseSessionRecord; Samsung activity tracker summary not synced per its guide |
| Sleep score | SleepType field | No equivalent confirmed here |

Samsung also separately lists read access to Sleep apnea data in its SDK; that is not snoring data and is not equivalent to an established clinical diagnosis. Actual availability depends on device, app versions, region, permissions, recording settings and whether the data has synchronized. No device test has been performed.
Samsung's own sleep monitoring UI displays snoring and may record audio with the phone. Neither its public SleepType fields/associated types nor Health Connect's public type list document snoring access. Do not claim snoring is accessible programmatically through these routes. Export exists via Samsung Health settings, but official support does not establish a stable snoring archive schema or guarantee audio export; investigate with consented synthetic test data before building an import parser. Patient-entered snoring notes are an alternative and must be labeled patient-reported.
Samsung SDK needs Android 10+, Samsung Health installed, user permission for data types; production apps need partner registration with package name and SHA-256 signature. Development read testing can use developer mode. Read historical data by time range and use change queries for incremental sync; no guarantee of unlimited history. Health Connect is native Android (system component Android 14+, separate app on supported older versions). Health Connect permits historical access generally up to 30 days before first permission grant; request history permission for older records where available. Declare requested data types/permissions and comply with Play health data access requirements. Background reads require supported feature and explicit permission; do not treat them as guaranteed. Use read-only scopes for Mi Salud.
## Official sources
- Samsung SDK types: https://developer.samsung.com/health/data/guide/features/data-types.html
- SleepType: https://developer.samsung.com/health/data/api-reference/-shd/com.samsung.android.sdk.health.data.request/-data-type/-sleep-type/index.html
- Samsung FAQ: https://developer.samsung.com/health/data/faq.html
- Samsung data access: https://developer.samsung.com/health/data/guide/features/data-access.html
- Samsung Health Connect mapping: https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect
- Android types: https://developer.android.com/health-and-fitness/health-connect/data-types
- Android history: https://developer.android.com/health-and-fitness/health-connect/read-data
- Android sleep: https://developer.android.com/health-and-fitness/health-connect/experiences/sleep
- Samsung snoring UI: https://www.samsung.com/us/support/answer/ANS10003657/
- Samsung export: https://www.samsung.com/us/support/answer/ANS10001379/
