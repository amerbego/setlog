import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { DayDots } from '../components/DayDots';
import { FilterTabs } from '../components/FilterTabs';
import { InsightRow } from '../components/InsightRow';
import { LineChart } from '../components/LineChart';
import { MiniBars } from '../components/MiniBars';
import { Orb } from '../components/Orb';
import { PillNav } from '../components/PillNav';
import { PrimaryButton } from '../components/PrimaryButton';
import { RestBars } from '../components/RestBars';
import { SetRow } from '../components/SetRow';
import { Sparkline } from '../components/Sparkline';
import { Stepper } from '../components/Stepper';
import { TextButton } from '../components/TextButton';
import { TimerRing } from '../components/TimerRing';
import { TopBar } from '../components/TopBar';
import { ValueRow } from '../components/ValueRow';
import { WeekDots } from '../components/WeekDots';
import { config } from '../config';
import { t } from '../i18n/nl';
import { formatKg } from '../lib/format';
import { href, routes } from '../router/router';
import { AnalyseView } from '../screens/Analyse';
import { HomeView } from '../screens/Home';
import { ProgressView, progressRanges } from '../screens/Progress';
import { TrainView } from '../screens/Train';
import { sampleAnalyse, sampleHome, sampleProgress, sampleTrain, sampleWeek } from './sample';

const swatches = [
  '--color-bg', '--color-surface', '--color-surface-2', '--color-line', '--color-line-strong',
  '--color-text', '--color-text-muted', '--color-accent', '--color-accent-light', '--color-accent-deep',
  '--color-accent-glow', '--gray-100', '--gray-200', '--gray-400', '--gray-500', '--gray-600', '--gray-800',
];

const typeScale = [
  ['t-hero', 'Push day'], ['t-display', '101,5'], ['t-h1', 'Progressie'], ['t-h2', '18.240'],
  ['t-value', '82,5 kg'], ['t-label', 'Vandaag'], ['t-body', '5 oefeningen · 55 min'],
] as const;

function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="dev__section">
      <h2 class="t-label t-label-strong c-muted dev__section-title">{title}</h2>
      {children}
    </section>
  );
}

function Frame({ name, design, tall, children }: { name: string; design: string; tall?: boolean; children: ComponentChildren }) {
  return (
    <figure class="dev__pair">
      <figcaption class="t-label t-label-strong c-muted">{name}</figcaption>
      <div class="dev__pair-row">
        <div class="dev__col">
          <span class="t-label c-muted">{t.dev.build}</span>
          <div class={`dev__frame ${tall ? 'dev__frame--tall' : ''}`}>{children}</div>
        </div>
        {import.meta.env.DEV ? (
          <div class="dev__col">
            <span class="t-label c-muted">{t.dev.design}</span>
            <img class={`dev__frame ${tall ? 'dev__frame--tall' : ''}`} src={`/design/${design}.png`} alt="" />
          </div>
        ) : null}
      </div>
    </figure>
  );
}

export function Dev() {
  const [tab, setTab] = useState('3m');
  const [kg, setKg] = useState(82.5);
  const [reps, setReps] = useState(7);
  const [filter, setFilter] = useState('all');
  const query = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const frame = query.get('frame');
  const [testAccent, setTestAccent] = useState(false);
  // #/dev?accent=test zet de accent-test meteen aan.
  useEffect(() => {
    if (query.get('accent') === 'test') {
      document.documentElement.style.setProperty('--color-accent', 'var(--color-accent-test)');
      setTestAccent(true);
    }
  }, []);

  const views: Record<string, preact.JSX.Element> = {
    home: <HomeView {...sampleHome} />,
    train: <TrainView {...sampleTrain} kg={kg} reps={reps} onKg={setKg} onReps={setReps} />,
    progress: <ProgressView {...sampleProgress} range={tab} onRange={setTab} />,
    analyse: <AnalyseView {...sampleAnalyse} filter={filter} onFilter={setFilter} />,
  };
  // #/dev?frame=home toont één scherm los, om te vergelijken met design/.
  if (frame && views[frame]) return <div class="app">{views[frame]}</div>;

  const toggleAccent = () => {
    const root = document.documentElement;
    if (testAccent) root.style.removeProperty('--color-accent');
    else root.style.setProperty('--color-accent', 'var(--color-accent-test)');
    setTestAccent(!testAccent);
  };

  return (
    <div class="dev">
      <header class="dev__header">
        <h1 class="t-h1">{t.dev.title}</h1>
        <TextButton label={testAccent ? t.dev.accentReset : t.dev.accent} onClick={toggleAccent} />
      </header>

      <Section title={t.dev.screens}>
        <div class="dev__frames">
          <Frame name="Home" design="home">{views.home}</Frame>
          <Frame name="Train" design="train">{views.train}</Frame>
          <Frame name="Progressie" design="progress">{views.progress}</Frame>
          <Frame name="Analyse" design="analyse" tall>{views.analyse}</Frame>
        </div>
      </Section>

      <Section title={t.dev.components}>
        <div class="dev__grid">
          <div class="dev__cell">
            <span class="t-label c-muted">Kleuren</span>
            <div class="dev__swatches">
              {swatches.map((v) => (
                <div key={v} class="dev__swatch">
                  <span class="dev__chip" style={{ background: `var(${v})` }} />
                  <code class="t-label c-muted">{v}</code>
                </div>
              ))}
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">Typografie</span>
            {typeScale.map(([cls, text]) => (
              <p key={cls} class={`${cls} dev__type`}>{text}</p>
            ))}
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">PrimaryButton · TextButton</span>
            <PrimaryButton label={t.home.startTraining} />
            <div class="dev__inline">
              <TextButton label={t.train.minus} />
              <TextButton label={t.train.plus} />
              <TextButton label={t.train.stop} />
              <TextButton label={t.train.done} muted />
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">FilterTabs</span>
            <FilterTabs items={progressRanges} active={tab} onChange={setTab} ariaLabel={t.progress.rangesLabel} />
            <FilterTabs items={sampleAnalyse.filters} active={filter} onChange={setFilter} ariaLabel={t.analyse.exerciseFilter} />
          </div>
          <div class="dev__cell dev__cell--nav">
            <span class="t-label c-muted">PillNav</span>
            <div class="dev__nav">
              <PillNav
                ariaLabel={t.nav.label}
                active={routes.progress}
                items={[
                  { path: routes.home, label: t.nav.home },
                  { path: routes.train, label: t.nav.train },
                  { path: routes.progress, label: t.nav.progress },
                  { path: routes.analyse, label: t.nav.analyse },
                ]}
              />
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">ValueRow · MiniBars</span>
            <div>
              <ValueRow label={t.progress.heaviest} value="85 × 5" />
              <ValueRow label={t.progress.volumeWeek} value="18,2 t">
                <MiniBars values={sampleProgress.weeklyVolumeKg} />
              </ValueRow>
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">SetRow</span>
            <div>
              <SetRow index={1} kg={82.5} reps={8} restSec={161} />
              <SetRow index={2} kg={82.5} reps={8} restSec={82} />
              <SetRow index={3} kg={82.5} reps={6} current />
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">Stepper (lang indrukken = sneller)</span>
            <div class="train__steppers">
              <Stepper label={t.train.kilo} value={kg} step={config.kgStep} onChange={setKg} format={formatKg} />
              <Stepper label={t.train.reps} value={reps} step={config.repsStep} onChange={setReps} />
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">WeekDots · DayDots</span>
            <WeekDots days={sampleWeek} />
            <DayDots values={sampleAnalyse.bestMoment.days} bestIndex={1} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">RestBars</span>
            <RestBars rows={sampleAnalyse.restBars} bestIndex={2} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">TimerRing</span>
            <TimerRing progress={0.72}>
              <span class="t-display-sm">1:48</span>
              <span class="t-label t-label-strong c-muted">{t.train.restLine('2:30')}</span>
            </TimerRing>
          </div>
          <div class="dev__cell dev__cell--orb">
            <span class="t-label c-muted">Orb</span>
            <Orb size={200} top={40} right={-60} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">LineChart · Sparkline</span>
            <div class="bleed"><LineChart values={sampleProgress.series} ariaLabel={t.progress.chartLabel} /></div>
            <Sparkline values={sampleAnalyse.drop} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">TopBar · InsightRow</span>
            <TopBar title={t.train.workoutLine('Push day', '42:17')} backHref={href(routes.dev)} actionLabel={t.train.done} />
            <InsightRow href={href(routes.dev)} ariaLabel={t.home.toAnalyse}>
              Rust 2:30 tussen sets. Korter kost je <strong>2 reps</strong>.
            </InsightRow>
          </div>
        </div>
      </Section>
    </div>
  );
}
