import { useMemo, useState } from 'preact/hooks';
import { FileButton } from '../components/FileButton';
import { ListRow } from '../components/ListRow';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { Sheet } from '../components/Sheet';
import { TextArea } from '../components/TextArea';
import { TextButton } from '../components/TextButton';
import { TopBar } from '../components/TopBar';
import { ValueRow } from '../components/ValueRow';
import { config } from '../config';
import { applyImport, existingImportHashes } from '../db/importer';
import { listExercises, listSessions } from '../db/repo';
import type { Exercise, Session } from '../db/schema';
import { t } from '../i18n/nl';
import { formatInt, formatKg } from '../lib/format';
import { parseCsv, planImport, type ExerciseMapping, type ImportProblem, type ParseResult } from '../logic/import';
import { normalizeName } from '../logic/train';
import { href, routes } from '../router/router';
import { syncNow } from '../sync';

type Existing = { exercises: Exercise[]; sessions: Session[]; hashes: Set<string> };
type Step =
  | { step: 'input' }
  | { step: 'preview'; parsed: ParseResult; existing: Existing }
  | { step: 'done'; sets: number; sessions: number };

export function Import() {
  const [text, setText] = useState('');
  const [state, setState] = useState<Step>({ step: 'input' });

  const preview = async (csv: string) => {
    const [exercises, sessions, hashes] = await Promise.all([listExercises(), listSessions(), existingImportHashes()]);
    setState({ step: 'preview', parsed: parseCsv(csv), existing: { exercises, sessions, hashes } });
  };

  return (
    <Screen>
      <TopBar title="" backHref={routes.settings} />
      <h1 class="t-h1 mt-6">{t.importer.title}</h1>
      {state.step === 'input' ? (
        <>
          <div class="mt-8">
            <TextArea label={t.importer.paste} value={text} onInput={setText} placeholder={t.importer.pastePlaceholder} />
          </div>
          <div class="mt-4">
            <FileButton label={t.importer.chooseFile} accept=".csv,text/csv,text/plain" onFile={async (f) => {
              const content = await f.text();
              setText(content);
              await preview(content);
            }} />
          </div>
          <div class="spacer" />
          <div class="mt-8">
            <PrimaryButton label={t.importer.preview} disabled={!text.trim()} onClick={() => preview(text)} />
          </div>
        </>
      ) : null}
      {state.step === 'preview' ? (
        <Preview
          parsed={state.parsed}
          existing={state.existing}
          onBack={() => setState({ step: 'input' })}
          onDone={(sets, sessions) => setState({ step: 'done', sets, sessions })}
        />
      ) : null}
      {state.step === 'done' ? (
        <>
          <p class="t-body mt-8">{t.importer.done(state.sets, state.sessions)}</p>
          <div class="spacer" />
          <div class="sheet__actions mt-8">
            <PrimaryButton label={t.importer.toHome} href={href(routes.home)} />
            <TextButton label={t.importer.again} muted onClick={() => { setText(''); setState({ step: 'input' }); }} />
          </div>
        </>
      ) : null}
    </Screen>
  );
}

function problemText(p: ImportProblem): string {
  const base = t.importer.codes[p.code];
  const detail = p.detail ? ` (${p.detail})` : '';
  return `${base}${detail}${p.kind === 'error' ? ` · ${t.importer.skipped}` : ''}`;
}

function Preview({ parsed, existing, onBack, onDone }: {
  parsed: ParseResult;
  existing: Existing;
  onBack: () => void;
  onDone: (sets: number, sessions: number) => void;
}) {
  const [merges, setMerges] = useState<Record<string, string>>({});
  const [mergeFor, setMergeFor] = useState<ExerciseMapping | null>(null);
  const [busy, setBusy] = useState(false);
  const plan = useMemo(() => planImport(parsed.rows, existing, merges, t.train.emptyWorkoutName), [parsed, existing, merges]);

  const status = (m: ExerciseMapping) => {
    if (normalizeName(m.targetName) !== m.key) return t.importer.mergedInto(m.targetName);
    return m.existingId ? t.importer.statusExisting : t.importer.statusNew;
  };
  // Samenvoegen kan met bestaande oefeningen en met andere namen uit het bestand.
  const mergeOptions = mergeFor
    ? [...new Set([
      ...existing.exercises.map((e) => e.name),
      ...plan.exercises.filter((m) => m.key !== mergeFor.key && !merges[m.key]).map((m) => m.name),
    ])].filter((n) => normalizeName(n) !== mergeFor.key).sort((a, b) => a.localeCompare(b, 'nl'))
    : [];

  const run = async () => {
    setBusy(true);
    try {
      const r = await applyImport(plan);
      void syncNow();
      onDone(r.sets, plan.sessions.length);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div class="mt-8">
        <ValueRow label={t.importer.sessions} value={formatInt(plan.sessions.length)} />
        <ValueRow label={t.importer.sets} value={formatInt(plan.rows.length)} />
        <ValueRow label={t.importer.exercises} value={`${plan.exercises.length} · ${t.importer.newCount(plan.newExercises.length)}`} />
        {plan.duplicates ? <ValueRow label={t.importer.duplicates} value={formatInt(plan.duplicates)} /> : null}
      </div>

      <h2 class="t-label t-label-strong c-muted mt-12">{t.importer.problems}</h2>
      <div class="mt-3">
        {parsed.problems.length === 0 ? <p class="t-body-sm c-muted">{t.importer.noProblems}</p> : (
          <ul class="import__problems">
            {parsed.problems.map((p, i) => (
              <li key={i} class={`t-body-sm ${p.kind === 'warning' ? 'c-muted' : ''}`}>
                <span class="t-label t-label-strong c-muted">{t.importer.line(p.line)}</span> {problemText(p)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 class="t-label t-label-strong c-muted mt-12">{t.importer.firstRows(config.importPreviewRows)}</h2>
      <div class="mt-3">
        {parsed.rows.slice(0, config.importPreviewRows).map((r) => (
          <div key={r.line} class="import__row t-body-sm">
            <span class="c-muted">{r.date}</span>
            <span class="import__row-name">{r.exercise}</span>
            <span>{formatKg(r.kg)} × {r.reps}</span>
          </div>
        ))}
      </div>

      <h2 class="t-label t-label-strong c-muted mt-12">{t.importer.exercises}</h2>
      <div class="mt-3">
        {plan.exercises.map((m) => (
          <ListRow key={m.key} label={m.name} detail={t.train.setsDone(m.count)} value={status(m)} onClick={() => setMergeFor(m)} />
        ))}
      </div>

      <div class="sheet__actions mt-12">
        {plan.rows.length ? (
          <PrimaryButton label={t.importer.run(plan.rows.length)} onClick={run} disabled={busy} />
        ) : (
          <p class="t-body c-muted">{t.importer.nothing}</p>
        )}
        <TextButton label={t.importer.back} muted onClick={onBack} />
      </div>

      <Sheet open={!!mergeFor} title={mergeFor ? t.importer.mergeTitle(mergeFor.name) : ''} onClose={() => setMergeFor(null)}>
        {mergeFor ? (
          <div>
            <ListRow label={t.importer.noMerge} chevron={false} onClick={() => {
              const next = { ...merges };
              delete next[mergeFor.key];
              setMerges(next);
              setMergeFor(null);
            }} />
            {mergeOptions.map((name) => (
              <ListRow key={name} label={name} chevron={false} onClick={() => {
                setMerges({ ...merges, [mergeFor.key]: name });
                setMergeFor(null);
              }} />
            ))}
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
