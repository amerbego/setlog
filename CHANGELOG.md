# Changelog

## 0.7.0 · Fase 7: PWA en online (2026-12-20)

- `vite-plugin-pwa`: manifest (Setlog, standalone, crème thema-kleur), service worker die alles offline klaarzet, `base: '/setlog/'`.
- Iconen (oranje verloop met het S-teken), `apple-touch-icon`, favicon, safe areas, invoervelden van 16 px.
- `npm run deploy`: tests + build, daarna `dist/` naar de branch `gh-pages` voor GitHub Pages (`https://amerbego.github.io/setlog/`).

## 0.6.0 · Fase 6: analyse en demo-data (2026-12-20)

- `logic/analytics.ts` met tests: rust → reps (buckets, beste, advies), kosten van korte rust, prestatie-index per dagdeel en weekdag, terugval per set, opvallende sets.
- Analyse-scherm: filters per oefening, grootste bevinding, rust → reps, beste moment, terugval per set, opvallende sets; nette lege staten ("Nog te weinig data …").
- Demo-data: deterministische generator (Push/Pull/Legs, 6 maanden) in een aparte database, aan/uit in Profiel.

## 0.5.0 · Fase 5: progressie, geschiedenis en nieuw brandbook (2026-12-20)

- Nieuw standaardthema `warm` volgens het brandbook (kaarten, glas, oranje verloop); V7 blijft beschikbaar als `mono`.
- Nieuwe indeling: Train · Progressie · Geschiedenis · Profiel (iconen). Profiel vervangt Instellingen.
- Inloggen met e-mail + wachtwoord (wachtwoord instellen via de mail); maximaal één account.
- Progressie: Kracht (geschat 1RM met grafiek en records), Volume (per week, per spiergroep), Frequentie (per week, consistentie, kalender), inzichten.
- Geschiedenis: alle trainingen per maand; detail met sets aanpassen/verwijderen en training verwijderen.
- `logic/e1rm.ts` en `logic/progress.ts` met tests (3 voorbeeldsessies met de hand nagerekend).

## 0.4.0 · Fase 4: synchronisatie (2026-12-20)

- Supabase-project gekoppeld (`src/config.ts`); SQL voor tabel `records`, row level security en trigger in `supabase/schema.sql`.
- IndexedDB versie 3: `updatedAt`, `deleted` (tombstones) en `dirty` op alle records; migratie markeert bestaande data voor de eerste sync. Verwijderen en wissen worden tombstones.
- Sync-motor: dirty records pushen, wijzigingen sinds de vorige ronde ophalen, nieuwste wijziging wint; een lopende training gaat pas na KLAAR mee.
- Planner: bij openen, terugkomen, weggaan, online komen, elke 5 minuten en na KLAAR/import/terugzetten/wissen. Schermen herladen als er iets binnenkomt.
- Instellingen → Synchroniseren: inloggen met een 6-cijferige e-mailcode, status (laatste sync, offline, fout), nu synchroniseren, uitloggen.
- Supabase ingericht (tabel, RLS, trigger; rechten aangescherpt) en getest. Gratis plan: geen eigen e-mailsjabloon, dus inloggen door de link uit de mail te kopiëren en in de app te plakken (code werkt ook).
- Tests met twee nep-apparaten en een nep-server: overdracht, verwijderen, lopende training, conflicten, migratie.

## 0.3.0 · Fase 3: import en back-up (2026-12-20)

- Plan bijgewerkt: synchronisatie via Supabase wordt fase 4 (CLAUDE.md §6a); Progressie, Analyse en PWA schuiven op.
- IndexedDB versie 2: `sets.importHash` met index, `sessions.timeUnknown`.
- CSV-import (Instellingen → Data importeren): plakken of bestand kiezen; `,`/`;` en `82,5`/`82.5`; voorbeeld met aantallen, problemen (lege kg/reps, onbekende datum, rare tijd, kg > 400, reps > 50, dubbele regels) en de eerste 10 regels; oefeningnamen koppelen (hoofdletter- en spatie-ongevoelig) en samenvoegen; één sessie per (datum, training), ontbrekende tijd 12:00 met markering; dubbel importeren voorkomen via een hash per regel; alles met `source: 'import'`.
- Back-up: JSON met versie, `setlog-backup-JJJJ-MM-DD.json`, via de deelknop op iOS of als download; terugzetten met voorbeeld en samenvoegen of alles vervangen (extra bevestiging); alles wissen met dubbele bevestiging.
- Home: rustige melding als er nog nooit of meer dan 14 dagen geen back-up is gemaakt; lege staat houdt rekening met geïmporteerde trainingen.
- Tests: import, back-up en een acceptatietest op `import.csv` (alleen lokaal, het bestand staat niet in git).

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
