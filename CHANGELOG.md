# Changelog

## 0.1.0 · Fase 1: basis en design-systeem (2026-12-20)

- Vite 8 + Preact 11 + TypeScript, Vitest; Outfit lokaal via `@fontsource-variable/outfit` (werkt offline).
- `src/styles/tokens.css`: alle kleuren, typografie, ruimtes, hoeken en componentmaten; thema onder `:root[data-theme="mono"]`. Lichte/diepe accenttint en gloed afgeleid van `--color-accent`.
- Componenten: PrimaryButton, TextButton, FilterTabs, PillNav, ValueRow, SetRow, Stepper (lang indrukken = sneller), WeekDots, DayDots, RestBars, Orb, TimerRing, LineChart, MiniBars, Sparkline, TopBar, InsightRow, Icon, Screen.
- Schermen als pure views (HomeView, TrainView, ProgressView, AnalyseView); routes tonen lege staten tot er data is.
- Eigen hash-router; lege schermen voor Oefeningen, Trainingen, Geschiedenis, Instellingen.
- Alle teksten in `src/i18n/nl.ts`, instelbare getallen in `src/config.ts`.
- Testpagina `#/dev`: schermen naast de ontwerpbeelden, componentengalerij, accent-test.
- `lib/format.ts` met tests voor Nederlandse getal- en tijdnotatie.
