/**
 * Instelbare getallen. Geen vaste waarden in componenten of logica:
 * pas ze hier aan (en later deels via Instellingen).
 */
export const config = {
  /** Doel-rust per oefening als standaard (seconden). */
  defaultRestSec: 150,
  /** Rust korter dan dit krijgt het accent in de setlijst (seconden). */
  shortRestSec: 90,
  /** Grenzen van de rustbuckets (seconden): < 60, 60–119, 120–179, ≥ 180. */
  restBucketEdgesSec: [60, 120, 180],
  /** Minimum aantal paren per bucket voor een rust-conclusie. */
  minPairsPerBucket: 15,
  /** Minimum aantal sessies per dagdeel of weekdag. */
  minSessionsPerSlot: 5,
  /** Stap van de kilo-stepper. */
  kgStep: 2.5,
  /** Startgewicht als een oefening nog nooit gelogd is. */
  defaultKg: 20,
  /** Standaard reps als er geen doel of eerdere set is. */
  defaultReps: 8,
  /** Standaard aantal sets en reps bij een nieuwe oefening in een training. */
  defaultTargetSets: 3,
  defaultTargetReps: 8,
  /** Geschatte duur van één set zelf (voor "55 min" op Home). */
  setWorkSec: 40,
  /** Stap waarmee de doel-rust per oefening wordt ingesteld (seconden). */
  restStepSec: 15,
  /** Kilo-grenzen van de stepper. */
  maxKg: 500,
  maxReps: 100,
  /** Import: waarden boven deze grenzen worden als vreemd gemeld. */
  importMaxKg: 400,
  importMaxReps: 50,
  /** Import: tijd als die ontbreekt (sessie telt dan niet mee in de tijdstip-analyse). */
  importDefaultTime: '12:00',
  /** Aantal regels in het importvoorbeeld. */
  importPreviewRows: 10,
  /** Melding op Home als de laatste back-up ouder is dan dit aantal dagen. */
  backupReminderDays: 14,
  /** Synchronisatie (CLAUDE.md §6a). URL en publieke sleutel mogen in de code staan. */
  supabase: {
    url: 'https://xkbzvxyjxlaatnwvdese.supabase.co',
    publishableKey: 'sb_publishable_u2NY6IbOUj8Pus-uEHvAhg_Zpc0Jyyv',
  },
  /** Automatisch synchroniseren zolang de app open is (ms). */
  syncIntervalMs: 5 * 60 * 1000,
  /** Bij ophalen een stukje terug in de tijd kijken, voor late commits (ms). */
  syncOverlapMs: 5000,
  /** Records per push- of ophaalronde. */
  syncBatchSize: 500,
  /** Stap van de reps-stepper. */
  repsStep: 1,
  /** Stap van −15 S / +15 S bij de rusttimer (seconden). */
  timerAdjustSec: 15,
  /** Doel aantal trainingen per week. */
  weeklyTarget: 4,
  /** Stepper: lang indrukken herhaalt. */
  stepperRepeat: { delayMs: 400, intervalMs: 120, fastIntervalMs: 50, fastAfterSteps: 8 },
  /** Thema's (moeten bestaan als :root[data-theme="…"] in tokens.css). */
  themes: ['warm', 'mono'] as const,
  defaultTheme: 'warm' as const,
  /** Weken in de frequentie- en volumegrafiek. */
  chartWeeks: 12,
  /** Weken terug voor de prestatie-index (mediaan e1RM). */
  baselineWeeks: 8,
  /** Weken voor het kracht-inzicht (+12,8 % over 8 weken). */
  strengthInsightWeeks: 8,
  /** Reps die meetellen voor e1RM. */
  e1rmMinReps: 1,
  e1rmMaxReps: 12,
  /** Max verschil in kg om twee sets als "hetzelfde gewicht" te zien. */
  sameWeightKg: 2.5,
  /** Opvallende set: afwijking in reps vanaf. */
  outlierReps: 2,
  /** Terugval per set: setnummers 1…n. */
  dropSets: 5,
  /** Dagdelen voor de tijdstip-analyse: [start, eind) in uren. */
  dayParts: { morning: [5, 12], afternoon: [12, 17], evening: [17, 23] } as const,
};

export type Config = typeof config;
