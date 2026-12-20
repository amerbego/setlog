# Setlog: bouwplan en brandbook

Setlog is een persoonlijke fitness-tracker die als webapp op het homescreen van een iPhone staat (PWA). Je logt oefeningen met kilo's, herhalingen en de rusttijd na elke set. De app laat progressie zien en zoekt uit wanneer je het best of het slechtst presteert, bijvoorbeeld een slechtere set na een korte rust.

Eén gebruiker. Alle data staat lokaal op het apparaat (de app werkt volledig offline) en synchroniseert op de achtergrond via Supabase, zodat dezelfde data op meerdere apparaten staat (zie sectie 6a).

Dit bestand is de bron van waarheid voor Claude Code. Lees het helemaal voordat je iets bouwt. Werk per fase (zie "Bouwplan") en ga pas door naar de volgende fase als de acceptatiecriteria van de huidige fase kloppen.

---

## 1. Werkafspraken voor Claude Code

- Alle tekst in de app is **Nederlands**. Code, variabelen en bestandsnamen zijn **Engels**.
- Houd het klein: zo min mogelijk dependencies. Geen UI-framework met eigen stijl (geen Tailwind, geen MUI). Alle styling volgt het brandbook hieronder.
- Mobiel eerst: ontwerp voor 390 × 844 (iPhone). Grotere schermen centreren de app op max 480 px breed.
- Na elke fase: `npm run build` slaagt zonder fouten, `npm test` is groen, en je test de flow in de browser met een mobiele viewport.
- Stop na elke fase, vat in een paar regels samen wat er gebouwd is en wacht op akkoord.
- Verzin nooit data in de echte app. Voorbeelddata alleen achter een "demo"-schakelaar in Instellingen, standaard uit.
- Ontwerpafbeeldingen staan in `design/` (export van ontwerp **V7 · Mono**). Volg die zo exact mogelijk.
- **Aanpasbaarheid gaat voor alles** (zie sectie 11): geen losse kleuren, maten of teksten in componenten.

---

## 2. Techniek

| Onderdeel | Keuze |
|---|---|
| Build | Vite + TypeScript |
| UI | Preact (klein, React-achtig) met `preact-router` of een eigen simpele router |
| Opslag | IndexedDB via `idb` |
| PWA | `vite-plugin-pwa` (manifest + service worker, offline werken) |
| Grafieken | Zelf getekende SVG-componenten (geen chartbibliotheek) |
| CSV | `papaparse` voor import |
| Tests | `vitest` voor de rekenfuncties (analyse, e1RM, import) |
| Hosting | GitHub Pages vanaf de branch `gh-pages` (`npm run deploy`: tests, build, dist pushen), publieke repo `amerbego/setlog` |
| Sync | Supabase (gratis plan) met `@supabase/supabase-js` (pas geladen als nodig), inloggen met e-mailcode |

Mapstructuur:

```
src/
  main.tsx
  app.tsx               router + menubalk
  config.ts             instelbare getallen (rustbuckets, drempels, stappen)
  i18n/
    nl.ts               alle teksten
  styles/
    tokens.css          kleuren, fonts, spacing (zie brandbook)
    base.css            reset, app-kolom, typografie-klassen (.t-hero … .t-label)
    components.css
    screens.css         indeling per scherm
  router/router.ts      eigen hash-router (#/progress), werkt op GitHub Pages
  lib/format.ts         Nederlandse getal- en tijdnotatie (82,5 · 18.240 · 1:48)
  dev/                  testpagina /dev + voorbeelddata (alleen voor /dev)
  sync/                 engine.ts (push/pull), supabase.ts (inloggen, Remote), index.ts (planner), fakeRemote.ts (tests)
supabase/schema.sql     tabel records, row level security, trigger (uitvoeren in de SQL Editor)
  db/
    schema.ts           types + IndexedDB setup, versie + migraties
    repo.ts             lezen/schrijven
    workout.ts          training starten, set loggen, timer, afronden
    persist.ts          navigator.storage.persist() bij eerste start
    importer.ts         importplan wegschrijven (één transactie)
    backup.ts           back-up maken/terugzetten, alles wissen
  hooks/                useLoad, useNow, useWakeLock
  logic/
    train.ts            pure rekenregels voor het loggen (rust, prefill, schema, weekvolume)
    e1rm.ts
    analytics.ts        rust-, tijdstip-, dag- en vermoeidheidsanalyse
    import.ts           CSV -> regels -> importplan (pure functies)
    backup.ts           back-upformaat, controle, samenvoegen, melding
  screens/
    Home.tsx
    Train.tsx           training loggen + rusttimer
    Progress.tsx
    Analyse.tsx
    Exercises.tsx       oefeningen beheren
    Templates.tsx       vaste trainingen (push/pull/legs)
    History.tsx         eerdere trainingen
    Profile.tsx         account (AccountSection.tsx), voorkeuren, beheren, back-up, import, demo-data
    Import.tsx          CSV plakken/kiezen -> voorbeeld -> importeren
    Restore.tsx         back-up kiezen -> samenvoegen of vervangen
  components/           PrimaryButton, TextButton, FilterTabs, PillNav, ValueRow,
                        SetRow, Stepper, WeekDots, DayDots, RestBars, Orb,
                        TimerRing, LineChart, MiniBars, Sparkline, TopBar,
                        InsightRow, Icon, Screen (schermkader + menubalk)
public/
  icons/                app-iconen 180/192/512 px
design/                 schermafbeeldingen van ontwerp V7 · Mono (home/train/progress/analyse.png)
CHANGELOG.md
```

---

## 3. Datamodel

```ts
type Exercise = {
  id: string;
  name: string;              // "Bench press"
  muscleGroup?: string;      // "Borst"
  defaultRestSec: number;    // doel-rust, standaard 150
  archived: boolean;
};

type Template = {             // vaste training, bijv. Push day
  id: string;
  name: string;
  order: number;              // plek in het schema; Home stelt de template na de vorige sessie voor
  items: { exerciseId: string; targetSets: number; targetReps: number }[];
};

type Session = {              // één training
  id: string;
  templateId?: string;
  name: string;               // "Push day"
  startedAt: string;          // ISO
  endedAt?: string;
  note?: string;
  source: 'app' | 'import';
  timeUnknown?: boolean;      // import zonder tijd (12:00 ingevuld): tijdstip-analyse slaat deze over
};

type SetEntry = {
  id: string;
  sessionId: string;
  exerciseId: string;
  order: number;              // setnummer binnen deze oefening in deze sessie: 1, 2, 3…
  kg: number;
  reps: number;
  completedAt?: string;       // ISO, moment van opslaan
  restAfterSec?: number;      // rust NA deze set (gevuld zodra volgende set start, of handmatig)
  note?: string;
  importHash?: string;        // hash van de CSV-regel (dubbel-detectie), index byImportHash (DB versie 2)
};
```

Lopende training: `ActiveWorkout` in de `meta`-store (sleutel `activeWorkout`): sessie-id, oefeningen in volgorde, huidige oefening, rusttimer (`setId`, `startedAt`, `targetSec`, `stoppedAt`) en de laatst ingestelde kilo/reps per oefening. Alles op tijdstempels, zodat sluiten en herladen niets kwijtraakt.

Regels:

- `restAfterSec` van een set = tijd tussen het opslaan van die set en het opslaan van de volgende set van dezelfde oefening, **min** de tijd die de volgende set zelf duurde. Simpel en goed genoeg: gebruik de rusttimer. De timer start bij opslaan en stopt bij het indrukken van "Set opslaan" van de volgende set. Die waarde gaat in `restAfterSec` van de vorige set. De laatste set van een oefening heeft geen rust.
- De gebruiker kan rusttijd handmatig aanpassen per set (tik op de set: kilo, reps, rust of verwijderen).
- STOP bij de timer zet het einde van de rust; zonder STOP telt het opslaan van de volgende set van dezelfde oefening.
- KLAAR zonder sets gooit de training weg.
- Vraag bij de eerste start `navigator.storage.persist()` aan, zodat iOS de data niet zomaar opruimt.

---

## 4. Rekenregels

**Geschat 1RM (e1RM)**: Epley, `kg * (1 + reps / 30)`. Alleen sets met 1–12 reps tellen mee. Per sessie de hoogste e1RM per oefening.

**Volume**: som van `kg * reps` over alle sets.

**Rust-analyse** ("rust → reps"):
1. Neem alle paren (set n, set n+1) van dezelfde oefening in dezelfde sessie met **hetzelfde gewicht** (verschil ≤ 2,5 kg).
2. Bucket op `restAfterSec` van set n: `< 60`, `60–119`, `120–179`, `≥ 180`.
3. Per bucket: gemiddeld aantal reps in set n+1, en gemiddeld verschil t.o.v. set n.
4. "Beste bucket" = hoogste gemiddelde reps. Advies-rusttijd = laagste bucket die binnen 0,3 rep van de beste zit.
5. Toon pas een conclusie bij **minstens 15 paren per bucket** die je vergelijkt, anders "Nog te weinig data".

**Tijdstip en dag**:
- Prestatie-index per sessie per oefening = e1RM van die sessie ÷ mediaan-e1RM van die oefening over de 8 weken ervoor.
- Gemiddelde index per dagdeel (ochtend 05–12, middag 12–17, avond 17–23) en per weekdag, als percentage boven/onder 1,00.
- Minimaal 5 sessies per dagdeel of dag, anders grijs met "te weinig data".

**Terugval per set**: bij gelijk gewicht, reps in set k ÷ reps in set 1, gemiddeld over alle sessies, voor k = 1…5.

**Opvallende sets**: sets waarvan de reps ≥ 2 afwijken van de verwachting (gemiddelde van die oefening, dat gewicht, dat setnummer). Toon de 3 meest negatieve en de beste positieve, met hun rusttijd.

Alle rekenfuncties krijgen unit tests met kleine nep-datasets.

---

## 5. Import van bestaande data

De gebruiker heeft oude trainingsdata in een ChatGPT-chat en zet die om naar CSV met deze kolommen:

```
datum,tijd,training,oefening,set,kg,reps,rust_sec,notitie
2026-11-04,18:30,Push day,Bench press,1,80,8,150,
```

Import-scherm (Instellingen → Data importeren):
1. Plakken in een tekstvak **of** bestand kiezen (.csv).
2. Parse met papaparse. Accepteer `,` en `;` als scheidingsteken, en `82,5` én `82.5` als kg.
3. **Voorbeeldscherm**: aantal trainingen, sets en oefeningen dat gevonden is, de eerste 10 regels, en een lijst met problemen (lege kg/reps, onbekende datum, rare waarden zoals kg > 400 of reps > 50).
4. Oefeningnamen koppelen: bestaande oefening met dezelfde naam (hoofdletterongevoelig, spaties genegeerd) wordt hergebruikt; nieuwe namen worden aangemaakt. Laat de gebruiker namen samenvoegen ("Bench" = "Bench press").
5. Sessies: één sessie per unieke combinatie (datum, training). Ontbrekende tijd: `12:00`, en markeer zodat de tijdstip-analyse deze sessies **overslaat**.
6. Dubbel importeren voorkomen: sla een hash per regel op en sla regels over die al bestaan.
7. Alles komt binnen met `source: 'import'`.

---

## 6. Back-up

- Instellingen → "Back-up maken": download één JSON-bestand met alle tabellen en een versienummer. Bestandsnaam `setlog-backup-JJJJ-MM-DD.json`. Op iOS: gebruik de deelknop (`navigator.share` met een File) zodat het in iCloud Drive kan.
- "Back-up terugzetten": JSON kiezen, voorbeeld tonen, dan kiezen tussen **samenvoegen** of **alles vervangen** (vervangen vraagt een extra bevestiging).
- Toon op Home een rustige melding als de laatste back-up ouder is dan 14 dagen.

---

## 6a. Synchronisatie

Lokaal eerst: IndexedDB blijft de bron waar de app uit leest en naar schrijft. Supabase is de gedeelde kopie tussen apparaten.

- **Inloggen**: e-mail + wachtwoord (Supabase Auth), één keer per apparaat, in Profiel → Account. Een code of inloglink werkt niet: het gratis plan staat geen eigen e-mailsjabloon toe, en een link uit de mail komt op iOS in Safari aan en niet in de homescreen-app. Wachtwoord instellen of vergeten: `resetPasswordForEmail`; de link opent de app in Safari (`handleAuthRedirect` in `sync/supabase.ts` leest `#access_token…&type=recovery`) en vraagt een nieuw wachtwoord. Daarna log je in de homescreen-app in met e-mail + wachtwoord. E-mailbevestiging staat aan. Een trigger (`setlog_private.only_one_account` op `auth.users`) staat maar één account toe. Zonder inloggen werkt de app gewoon lokaal; synchroniseren staat dan uit, ook in de demo-modus.
- **Eén tabel** `records` in Supabase: `user_id`, `kind` (exercises/templates/sessions/sets), `id`, `data` (jsonb met het hele record), `updated_at`, `deleted`, `server_updated_at`. Nieuwe velden in de app vragen zo geen databasewijziging. Row level security: een gebruiker ziet en schrijft alleen eigen rijen. De publieke (publishable) sleutel staat in de code; dat is zo bedoeld.
- **Wijzigingen bijhouden**: elk record krijgt `updatedAt` (ISO), `deleted` (tombstone) en `dirty: 1` zolang het nog niet gepusht is (index `byDirty`). Alle schrijfacties gaan via `stamp()`/`tombstone()` in `db/repo.ts`; lijsten filteren verwijderde records. IndexedDB versie 3; de migratie markeert bestaande data zodat de eerste sync alles meeneemt.
- **Sync-ronde** (`src/sync/engine.ts`, planner in `src/sync/index.ts`): bij openen, terugkomen in en weggaan uit de app, online komen, elke 5 minuten en na KLAAR/import/terugzetten/wissen. Eerst dirty records pushen (upsert), dan rijen met `server_updated_at` na de vorige ronde ophalen (met 5 s overlap). Conflict: nieuwste `updatedAt` wint, per record; de server-trigger negeert een oudere versie.
- **Niet gesynchroniseerd**: de lopende training (`meta.activeWorkout`) en apparaat-instellingen. Pas na KLAAR gaat een training naar de server.
- Het gratis Supabase-project pauzeert na ongeveer een week zonder gebruik. De app blijft dan lokaal werken en synchroniseert weer zodra het project actief is. Toon in Instellingen de laatste geslaagde sync.
- Projectgegevens (URL en publishable sleutel) in `src/config.ts`; de SQL voor tabel, policies en trigger in `supabase/schema.sql`.
- Uitloggen laat de data op het apparaat staan. Inloggen met een ander account markeert alle lokale data opnieuw om te pushen.

---

## 7. Brandbook

**Sinds versie 0.5 is het standaardthema `warm`**, volgens `design/brand-spec.md` en `design/brandbook.png` (crème achtergrond, antraciet tekst, oranje verloop, glas, kaarten, systeemletter, zinnen in gewone hoofdletters). Het V7-ontwerp hieronder leeft voort als thema `mono` (Profiel → Weergave). Beide thema's staan in `tokens.css` met dezelfde tokennamen; structurele verschillen (hoofdletters, kaarten, glas, bol of gloed, grafiekassen) zijn ook tokens (`--heading-transform`, `--card-*`, `--glass-*`, `--orb-*`, `--chart-axes-display`). De tekst hieronder beschrijft het mono-thema.

**Indeling (beide thema's)**: menubalk met vier iconen: Train (`#/`), Progressie (`#/progress`), Geschiedenis (`#/history`), Profiel (`#/profile`). Analyse (`#/analyse`) via de inzichten op Progressie en Home. Beheren (Oefeningen, Trainingen) via Profiel en het startscherm van een training. Demo-data (Profiel → Data) gebruikt een aparte database `setlog-demo`; je eigen data blijft staan. Apparaatvoorkeuren (thema, naam, doel per week, trillen, demo) staan in `localStorage` (`lib/prefs.ts`) en synchroniseren niet.

### 7.0 V7 · Mono (thema `mono`)

### 7.1 Karakter

Minimalistisch en zwart-wit. Veel lucht, grote vette letters in hoofdletters, dunne lijnen, geen kaartjes of gekleurde vlakken. Eén accentkleur, oranje, die je hier en daar ziet: voor de hoofdactie en voor wat opvalt (je beste waarde, te korte rust, vandaag). Eén sfeerelement per scherm: een korrelige grijze bol of een gloeiende ring.

### 7.2 Kleuren (tokens)

Alle kleuren staan **alleen** in `src/styles/tokens.css`. Componenten gebruiken uitsluitend deze variabelen.

```css
:root {
  /* basis */
  --color-bg:           #0A0B0D;
  --color-surface:      #141619;              /* menubalk */
  --color-surface-2:    #26292E;              /* actieve tab in menubalk */
  --color-line:         rgba(255,255,255,.07);
  --color-line-strong:  rgba(255,255,255,.16);

  /* tekst */
  --color-text:         #F4F6F8;
  --color-text-muted:   rgba(244,246,248,.5);
  --color-text-on-accent: #0A0B0D;

  /* accent (één kleur, overal hetzelfde token) */
  --color-accent:       #F76926;
  --color-accent-light: #FF8A4C;
  --color-accent-deep:  #D9480F;
  --color-accent-glow:  rgba(247,105,38,.25);

  /* grijstinten voor grafieken en bol */
  --gray-100: #FFFFFF;
  --gray-200: #D5D8DC;
  --gray-400: #9AA0A6;
  --gray-500: #7C8188;
  --gray-600: #5A5F66;
  --gray-800: #2A2D32;
}
```

Waar het accent wél mag (en nergens anders):

| Plek | Voorbeeld |
|---|---|
| Hoofdknop per scherm | START TRAINING, SET 4 OPSLAAN |
| Vandaag | Ring om de dag van vandaag in de weekstippen |
| Te korte rust | Rusttijd < 90 s in de setlijst (`1:22`) |
| Beste waarde | +7,5 kg, de beste rustbucket, beste dag, laatste punt van een grafiek, huidige week in staafjes |
| Achteruitgang die telt | Laatste set in "terugval per set" (84) |

Al het andere is wit, grijs of zwart.

Afgeleide accenttinten: `--color-accent-light`, `--color-accent-deep` en `--color-accent-glow` worden in `tokens.css` met `oklch(from var(--color-accent) …)` berekend (met de hexwaarden hierboven als fallback). Zo verandert het aanpassen van alleen `--color-accent` ook het verloop van de hoofdknop en de gloed.

### 7.3 Typografie

Font: **Outfit** (Google Fonts), gewichten 300–900, fallback `-apple-system, sans-serif`. Ook als token: `--font-sans`.

| Token | Grootte / gewicht | Gebruik |
|---|---|---|
| `--type-hero` | 84–150 px, 900, line-height .8–.88, letter-spacing −.04em | PUSH DAY, −2 |
| `--type-display` | 72–88 px, 800–900 | 1:48 (timer), 101,5 (e1RM) |
| `--type-h1` | 40 px, 800 | PROGRESSIE, ANALYSE, BENCH PRESS |
| `--type-h2` | 34–40 px, 800 | 18.240, DINSDAGAVOND |
| `--type-value` | 16–22 px, 800 | Waarden in lijsten (85 × 5, 82,5 KG) |
| `--type-label` | 11 px, 600, letter-spacing .18em | Alle kleine labels: VANDAAG, KILO, RUST → REPS, menubalk |
| `--type-body` | 15–16 px, 400 | Korte zinnen ("5 oefeningen · 55 min") |

Regels: koppen, waarden en labels in **hoofdletters** (`text-transform: uppercase`), lopende zinnen niet. Altijd `font-variant-numeric: tabular-nums` op cijfers.

### 7.4 Ruimte en vormen

- Schermmarge links/rechts **24 px**. Spacing in stappen van 4 (tokens `--space-1` t/m `--space-16`).
- Veel lucht tussen blokken: 32–96 px. Een scherm bevat liever minder dan meer.
- Scheiding: alleen 1 px `--color-line`. Geen kaartjes, geen achtergrondvlakken, geen schaduwen (behalve de gloed van de hoofdknop en het accentpunt).
- Hoeken: knoppen **12 px**, menubalk **28 px** (pil), stepper-knoppen rond.
- Tikdoelen minimaal **44 × 44 px**.

### 7.5 Effecten

**Korrelige bol** (component `<Orb>`): één per scherm, half buiten beeld, achter de kop of het grote getal.
```css
.orb { position:absolute; border-radius:50%; overflow:hidden; pointer-events:none;
  background: radial-gradient(circle at 32% 30%,
    var(--gray-100) 0%, var(--gray-200) 16%, var(--gray-500) 42%,
    var(--gray-800) 60%, transparent 72%); }
```
Met korrel erover:
```html
<svg class="grain" aria-hidden="true"><filter id="grain">
  <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
  <feColorMatrix type="saturate" values="0"/></filter>
  <rect width="100%" height="100%" filter="url(#grain)"/></svg>
```
```css
.grain { position:absolute; inset:0; width:100%; height:100%; opacity:.5; mix-blend-mode:overlay; }
```
Props: `size`, `top/right/bottom/left`. Tekst over de bol moet leesbaar blijven: zet de bol zo dat hij hooguit de rand van een kop raakt.

**Timer-ring**: cirkel r=104, achtergrondring 2 px `--color-line`, voortgang 3 px met verloop wit → `--gray-400` → `--gray-800`, plus dezelfde lijn 6 px geblurd (stdDeviation 5) op 35% als gloed.

**Hoofdknop**:
```css
background: linear-gradient(135deg, var(--color-accent-light), var(--color-accent) 55%, var(--color-accent-deep));
color: var(--color-text-on-accent); border-radius: 12px; height: 56px;
font: 800 15px/1 var(--font-sans); letter-spacing: .14em; text-transform: uppercase;
```

**Grafieklijn**: 2,5 px, verloop `--gray-600` → wit, vlak eronder wit 16% → transparant, laatste punt accent (r 5) met gloedcirkel (r 12, `--color-accent-glow`). Geen rasterlijnen, geen assen. De grafiek loopt van rand tot rand.

### 7.6 Componenten

| Component | Specificatie |
|---|---|
| **PrimaryButton** | Zie hoofdknop. Eén per scherm, onderaan boven de menubalk of als laatste element. |
| **TextButton** | Alleen tekst in label-stijl, wit of muted, 44 px hoog. (−15 S, +15 S, STOP, KLAAR) |
| **FilterTabs** | Tekstlabels naast elkaar (1M 3M 6M 1J, ALLES BENCH SQUAT). Actief: wit met een stip van 4 px eronder; inactief: muted. |
| **PillNav** | Zwevende pil onderaan, 28 px van de onderrand + safe-area. Achtergrond `--color-surface`, rand `--color-line`, padding 5 px, vier tabs van 44 px hoog in label-stijl (10 px). Actief: `--color-surface-2` + witte tekst. |
| **ValueRow** | Label links (label-stijl, muted), waarde rechts (`--type-value`), lijn erboven. |
| **SetRow** | Grid: `01` (muted label) · `82,5 KG` · `8` · rusttijd rechts. Rust < 90 s in accent, lopende set `nu`. |
| **Stepper** | Label erboven (KILO / REPS), rond − en + van 40–44 px met rand `--color-line-strong`, waarde 26 px/800 ertussen. Kilo-stap 2,5; lang indrukken = sneller. |
| **WeekDots** | 7 stippen van 8 px met letter eronder: getraind wit, niet getraind 14% wit, vandaag een accent-ring. |
| **RestBars** | Label · balk van 2 px · waarde. Beste bucket in accent, rest wit 55%. |
| **Orb**, **TimerRing**, **LineChart**, **MiniBars**, **Sparkline** | Zie 7.5. |

### 7.7 Toon en tekst

- Kort en direct, Nederlands, geen emoji, **geen uitlegregels onder koppen**.
- Inzichten in één zin: "Rust 2:30 tussen sets. Korter kost je **2 reps**."
- Getallen op z'n Nederlands: `82,5 kg`, `18.240 kg`, `1:48`.
- Lege staat: één regel + actie, bijv. "Nog geen trainingen." + START JE EERSTE TRAINING.
- Alle teksten staan in `src/i18n/nl.ts`, niet in componenten.

### 7.8 Toegankelijkheid

- Contrast minimaal 4,5:1 voor tekst, 3:1 voor grote tekst. Muted tekst (50% wit) alleen voor labels en bijzaken.
- Echte `<button>`, `<a>`, `<label>` + `<input>`; iconen zonder tekst krijgen `aria-label`.
- Respecteer `prefers-reduced-motion`.

---

## 8. Schermen

Elk scherm past op één iPhone-scherm (390 × 844), behalve Analyse (scrollt).

**Home**
- Bovenin: SETLOG (label, 900, letter-spacing .24em) links, datum rechts.
- Bol rechtsboven, half buiten beeld.
- VANDAAG (label) + hero "PUSH DAY" (volgende training uit het schema) + "5 oefeningen · 55 min".
- Volume deze week groot + DEZE WEEK, daaronder WeekDots.
- Eén inzichtregel met pijl (naar Analyse), lijn erboven. Alleen als er genoeg data is.
- PrimaryButton START TRAINING, daaronder PillNav.

**Train (training loggen)**, zonder menubalk:
- Terug-pijl · "PUSH DAY · 42:17" (label, muted) · KLAAR.
- Oefening als H1 + "Vorige keer 80 × 8 · 8 · 7 · 6". Wisselen van oefening: veeg horizontaal of tik op de titel voor een lijst.
- TimerRing met de rusttijd groot en "RUST · 2:30" eronder; TextButtons −15 S, +15 S, STOP. Trilt bij het doel (waar mogelijk).
- SetRows van deze oefening.
- Steppers KILO en REPS naast elkaar, vooraf ingevuld met de vorige set.
- PrimaryButton SET X OPSLAAN: slaat op, start de timer, vult de rust van de vorige set.
- Scherm blijft aan (Wake Lock); een lopende training overleeft het sluiten van de app.

**Progressie**
- H1 PROGRESSIE; oefening-keuze (label + pijltje) links, FilterTabs 1M/3M/6M/1J rechts.
- GESCHAT 1RM + display-getal + "KG" + verschil in accent.
- LineChart van rand tot rand.
- ValueRows: ZWAARST, MEESTE REPS, VOLUME / WEEK (met MiniBars, huidige week accent).
- PillNav.

**Analyse**
- H1 ANALYSE + aantal sets; FilterTabs per oefening.
- Bol rechts, half buiten beeld.
- Hero-getal van de grootste bevinding ("−2") + label eronder ("REPS PER SET BIJ MINDER DAN 2:00 RUST").
- RUST → REPS met RestBars.
- BESTE MOMENT: H2 ("DINSDAGAVOND") + verschil in accent + 7 stippen waarvan de grootte/helderheid de prestatie per dag toont (beste in accent).
- TERUGVAL PER SET: "100 · 97 · 91 · 84" (laatste in accent) + Sparkline.
- Te weinig data: blok gedempt met "Nog te weinig data. Log nog ~X sets."
- PillNav.

**Overig** (zelfde stijl, eenvoudige lijsten met ValueRows):
- Oefeningen: toevoegen, hernoemen, archiveren, doel-rust per oefening.
- Trainingen (templates): Push / Pull / Legs met oefeningen en doel-sets/reps.
- Geschiedenis: alle sessies, sets aanpassen of verwijderen.
- Beheren (Oefeningen, Trainingen, Instellingen) bereik je via het Train-tabblad als er geen training loopt.
- Instellingen: back-up maken/terugzetten, data importeren, doel trainingen per week, standaard rusttijd, demo-data, alles wissen (dubbele bevestiging).

---

## 9. Bouwplan

**Fase 1: Basis en design-systeem**
- Vite + Preact + TS, `tokens.css`, Outfit, alle componenten uit 7.6 op een testpagina `/dev`.
- PillNav + lege schermen met router.
- ✅ Klaar als: de testpagina overeenkomt met de afbeeldingen in `design/`, en het veranderen van `--color-accent` in `tokens.css` overal het accent verandert.

Testpagina: `#/dev` toont alle schermen naast `design/` en alle componenten; `#/dev?frame=home|train|progress|analyse` toont één scherm los, `#/dev?accent=test` zet een test-accent aan. Schermen zijn pure `…View`-componenten met props (Home/Train/Progress/Analyse); de route-componenten voeden ze straks uit de database.

**Fase 2: Data en loggen**
- IndexedDB-schema met versie en migraties, oefeningen + templates beheren.
- Train-scherm volledig: sets loggen, rusttimer, rust automatisch opslaan, training afronden, lopende training herstellen.
- ✅ Klaar als: een volledige training loggen werkt, na herladen staat alles er nog, rusttijden kloppen.

**Fase 3: Import en back-up**
- CSV-import met voorbeeldscherm, naamkoppeling en dubbel-detectie (sectie 5).
- JSON back-up maken en terugzetten (sectie 6).
- ✅ Klaar als: `import.csv` van de gebruiker zonder fouten binnenkomt, en back-up → wissen → terugzetten alles terugbrengt.

**Fase 4: Synchronisatie**
- Supabase-project (gebruiker maakt het aan), tabel + row level security, IndexedDB versie 3 met `updatedAt`/`deleted`/`dirty`.
- Inloggen met e-mailcode in Instellingen, sync-ronde (sectie 6a), status "laatste sync".
- ✅ Klaar als: een training gelogd op apparaat A verschijnt op apparaat B, een verwijderde set verdwijnt op beide, en de app offline gewoon blijft werken.

**Fase 5: Progressie** ✅ (0.5)
- e1RM, volume, records, grafiek, geschiedenis.
- ✅ Klaar als: de cijfers kloppen met handmatige berekening op 3 voorbeeldsessies (tests).

**Fase 6: Analyse** ✅ (0.6)
- Alle rekenregels uit sectie 4 met tests, Analyse-scherm, inzichtregel op Home.
- ✅ Klaar als: met te weinig data overal nette lege staten, met demo-data zinnige conclusies.

**Fase 7: PWA en online** ✅ (0.7: `npm run deploy` zet de build op `gh-pages`; een Actions-workflow vraagt een token met `workflow`-rechten)
- Manifest (naam Setlog, `display: standalone`, `theme_color` en `background_color` = `--color-bg`), iconen (zwart met witte S en oranje punt), `apple-touch-icon`, service worker voor offline.
- Safe areas (`env(safe-area-inset-*)`), invoervelden ≥ 16 px (geen zoom op iOS).
- GitHub Actions workflow naar GitHub Pages; `base` in de Vite-config op de repo-naam.
- ✅ Klaar als: de app via Safari → Delen → "Zet op beginscherm" fullscreen opent en offline werkt.

---

## 10. Online zetten (voor de gebruiker)

1. Maak een (gratis) GitHub-account en een nieuwe repository, bijv. `setlog`.
2. Laat Claude Code de code pushen en de Pages-workflow toevoegen (repo: `amerbego/setlog`).
3. GitHub → repository → Settings → Pages → Source: **GitHub Actions**.
4. Open `https://<gebruikersnaam>.github.io/setlog/` in Safari op de iPhone → Delen → **Zet op beginscherm**.
5. Maak na het importeren meteen een back-up en bewaar die in iCloud Drive.

---

## 11. Aanpasbaarheid

De gebruiker wil het design en de functies later makkelijk kunnen aanpassen. Bouw daarom zo:

- **Eén plek voor het uiterlijk.** Alle kleuren, fonts, groottes, ruimtes en hoeken staan als CSS-variabelen in `src/styles/tokens.css`. Componenten gebruiken nooit een losse hex-kleur of pixelmaat buiten die tokens. Een ander accent of een lichte versie is dan één bestand aanpassen.
- **Thema's.** Zet de tokens onder `:root[data-theme="mono"]`. Een nieuw thema (bijv. de blauwe V6-variant) is een extra blok met dezelfde namen, en een keuze in Instellingen.
- **Eén plek voor tekst.** Alle Nederlandse teksten in `src/i18n/nl.ts`.
- **Instellingen in plaats van vaste getallen.** Doel-rust, rustbuckets, minimum aantal sets voor een inzicht, kilo-stap en trainingsdoel per week staan in `src/config.ts` en waar zinnig in het Instellingen-scherm.
- **Kleine, losse componenten** (sectie 7.6), elk in een eigen bestand met duidelijke props. Een scherm is alleen een samenstelling van componenten.
- **Analyse los van de UI.** Elke analyse is een pure functie in `src/logic/analytics.ts` die data in krijgt en een resultaat teruggeeft, met tests. Een nieuwe analyse toevoegen raakt geen bestaande code.
- **Data met versie.** Het IndexedDB-schema en de back-up hebben een versienummer met migraties, zodat nieuwe velden later geen data breken.
- **Documenteer wijzigingen.** Houd `CHANGELOG.md` bij en werk dit bestand (CLAUDE.md) bij als het design of de structuur verandert.
