# Changelog

## 0.2.0 · Fase 2: data en loggen (2026-12-20)

- IndexedDB via `idb`: stores `exercises`, `templates`, `sessions`, `sets`, `meta`; versie 1 met migratielijst.
- Template heeft een `order`-veld (plek in het schema).
- Oefeningen beheren: toevoegen (zelfde naam wordt hergebruikt), hernoemen, spiergroep, doel-rust, archiveren.
- Trainingen beheren: oefeningen met doel-sets/reps, volgorde, plek in het schema, verwijderen.
- Train: starten vanaf Home (volgende training uit het schema) of het Train-tabblad (template of lege training); sets loggen met steppers die de vorige set overnemen; rusttimer op tijdstempels met −15 s, +15 s, STOP en trillen bij het doel; rust van de vorige set wordt automatisch opgeslagen; set tikken = kilo/reps/rust aanpassen of verwijderen; wisselen door te vegen of via de titel; Wake Lock; lopende training overleeft herladen; KLAAR rondt af.
- Home: volgende training, "Training hervatten" als er een loopt, volume en weekstippen van deze week.
- `navigator.storage.persist()` bij de eerste start.
- Tests: rekenregels (`logic/train.test.ts`) en een volledige training tegen een nep-IndexedDB (`db/workout.test.ts`).

## 0.1.0 · Fase 1: basis en design-systeem (2026-12-20)

- Vite 8 + Preact 11 + TypeScript, Vitest; Outfit lokaal via `@fontsource-variable/outfit` (werkt offline).
- `src/styles/tokens.css`: alle kleuren, typografie, ruimtes, hoeken en componentmaten; thema onder `:root[data-theme="mono"]`. Lichte/diepe accenttint en gloed afgeleid van `--color-accent`.
- Componenten: PrimaryButton, TextButton, FilterTabs, PillNav, ValueRow, SetRow, Stepper (lang indrukken = sneller), WeekDots, DayDots, RestBars, Orb, TimerRing, LineChart, MiniBars, Sparkline, TopBar, InsightRow, Icon, Screen.
- Schermen als pure views (HomeView, TrainView, ProgressView, AnalyseView); routes tonen lege staten tot er data is.
- Eigen hash-router; lege schermen voor Oefeningen, Trainingen, Geschiedenis, Instellingen.
- Alle teksten in `src/i18n/nl.ts`, instelbare getallen in `src/config.ts`.
- Testpagina `#/dev`: schermen naast de ontwerpbeelden, componentengalerij, accent-test.
- `lib/format.ts` met tests voor Nederlandse getal- en tijdnotatie.
