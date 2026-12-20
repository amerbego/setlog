import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { DayDots } from '../components/DayDots';
import { FilterTabs } from '../components/FilterTabs';
import { Card } from '../components/Card';
import { InsightCard } from '../components/InsightCard';
import { LineChart } from '../components/LineChart';
import { BarChart } from '../components/BarChart';
import { ProgressBar } from '../components/ProgressBar';
import { SegmentedControl } from '../components/SegmentedControl';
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
import { ProgressView, progressRanges, type Segment } from '../screens/Progress';
import { TrainView } from '../screens/Train';
import { sampleAnalyse, sampleHome, sampleInsights, sampleStrength, sampleTrain } from './sample';

const swatches = [
  '--color-bg', '--color-surface', '--color-surface-2', '--color-surface-3', '--color-line', '--color-line-strong',
  '--color-text', '--color-text-muted', '--color-accent', '--color-accent-light', '--color-accent-deep',
  '--color-accent-soft', '--color-accent-glow', '--color-success', '--color-danger',
];

const typeScale = [
  ['t-hero', 'Goedemorgen, Amer.'], ['t-display', '01:27'], ['t-h1', 'Progressie'], ['t-h2', 'Bench press'],
  ['t-h3', 'Deze week'], ['t-value', '82,5 kg'], ['t-label', 'Vandaag'], ['t-body', '5 oefeningen · 55 min'], ['t-body-sm', 'Borst / Schouders / Triceps'],
] as const;

function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="dev__section">
      <h2 class="t-label t-label-strong c-muted dev__section-title">{title}</h2>
      {children}
    </section>
  );
}

function Frame({ name, design, tall, children }: { name: string; design?: string; tall?: boolean; children: ComponentChildren }) {
  return (
    <figure class="dev__pair">
      <figcaption class="t-label t-label-strong c-muted">{name}</figcaption>
      <div class="dev__pair-row">
        <div class="dev__col">
          <span class="t-label c-muted">{t.dev.build}</span>
          <div class={`dev__frame ${tall ? 'dev__frame--tall' : ''}`}>{children}</div>
        </div>
        {import.meta.env.DEV && design ? (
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
  const [range, setRange] = useState('m3');
  const [segment, setSegment] = useState<Segment>('strength');
  const [kg, setKg] = useState(40);
  const [reps, setReps] = useState(8);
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
    progress: (
      <ProgressView
        segment={segment}
        onSegment={setSegment}
        strength={{ ...sampleStrength, onExercise: () => undefined, range, onRange: setRange }}
        volume={{
          weeks: [15.2, 16.6, 14.8, 17.1, 17.6, 15.9, 17.8, 18.2].map((v, i, a) => ({ value: v, label: String(44 + i), current: i === a.length - 1 })),
          last4: 69840, changePct: 8,
          byMuscle: [{ label: 'Borst', value: 24, display: '24,0 t', best: true }, { label: 'Rug', value: 21, display: '21,3 t' }, { label: 'Benen', value: 18, display: '18,1 t' }],
        }}
        frequency={{
          weeks: [3, 4, 4, 2, 4, 3, 4, 3].map((v, i, a) => ({ value: v, label: String(44 + i), current: i === a.length - 1 })),
          average: 3.4, consistency: { hit: 4, of: 7 },
          calendar: Array.from({ length: 12 }, (_, w) => Array.from({ length: 7 }, (_, d) => (w === 11 && d > 5 ? null : (d === 0 || d === 2 || (d === 5 && w % 2) ? 1 : 0)) as 0 | 1 | null)),
          muscles: [{ label: 'Borst', value: 6, display: '6', best: true }, { label: 'Rug', value: 5, display: '5' }],
        }}
        insights={sampleInsights}
      />
    ),
    analyse: <AnalyseView {...sampleAnalyse} filter={filter} onFilter={setFilter} />,
  };
  // #/dev?frame=home toont één scherm los.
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
          <Frame name="Home">{views.home}</Frame>
          <Frame name="Train">{views.train}</Frame>
          <Frame name="Progressie" tall>{views.progress}</Frame>
          <Frame name="Analyse" tall>{views.analyse}</Frame>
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
            <span class="t-label c-muted">Knoppen</span>
            <PrimaryButton label={t.home.startTraining} />
            <div class="dev__inline">
              <TextButton variant="pill" label={t.train.minus} />
              <TextButton variant="pill" label={t.train.plus} />
              <TextButton variant="accent" label={t.train.stop} />
              <TextButton label={t.train.done} />
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">SegmentedControl · FilterTabs · ProgressBar</span>
            <SegmentedControl<Segment> ariaLabel="" value={segment} onChange={setSegment}
              options={(['strength', 'volume', 'frequency'] as const).map((v) => ({ value: v, label: t.progress.segments[v] }))} />
            <FilterTabs items={progressRanges} active={range} onChange={setRange} ariaLabel={t.progress.rangesLabel} />
            <ProgressBar value={3} max={4} ariaLabel="3 / 4" />
          </div>
          <div class="dev__cell dev__cell--nav">
            <span class="t-label c-muted">PillNav</span>
            <div class="dev__nav">
              <PillNav
                ariaLabel={t.nav.label}
                active={routes.progress}
                items={[
                  { path: routes.home, label: t.nav.train, icon: 'dumbbell' },
                  { path: routes.progress, label: t.nav.progress, icon: 'chart' },
                  { path: routes.history, label: t.nav.history, icon: 'calendar' },
                  { path: routes.profile, label: t.nav.profile, icon: 'user' },
                ]}
              />
            </div>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">Card · ValueRow · BarChart</span>
            <Card>
              <ValueRow label={t.progress.heaviest} value="85 × 5" />
              <ValueRow label={t.progress.mostReps} value="70 × 12" />
              <div class="mt-4"><BarChart bars={[3, 4, 2, 4].map((v, i) => ({ value: v, label: String(i + 48), current: i === 3 }))} ariaLabel="" /></div>
            </Card>
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">SetRow</span>
            <div>
              <SetRow index={1} kg={37.5} reps={10} restSec={161} />
              <SetRow index={2} kg={37.5} reps={10} restSec={82} />
              <SetRow index={3} kg={40} reps={8} state="current" />
              <SetRow index={4} kg={40} reps={8} state="planned" />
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
            <WeekDots days={[{ trained: true }, { trained: false }, { trained: true }, { trained: false }, { trained: true }, { trained: false }, { trained: false, today: true }]} />
            <DayDots values={sampleAnalyse.moment.days} bestIndex={1} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">RestBars</span>
            <RestBars rows={sampleAnalyse.rest.rows} bestIndex={3} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">TimerRing</span>
            <TimerRing progress={0.58}>
              <span class="t-label c-muted">{t.train.restLabel}</span>
              <span class="t-display-sm">1:27</span>
              <span class="t-body-sm c-muted">{t.train.target('2:30')}</span>
            </TimerRing>
          </div>
          <div class="dev__cell dev__cell--orb">
            <span class="t-label c-muted">Orb</span>
            <Orb size={220} top={20} right={-60} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">LineChart · Sparkline</span>
            <LineChart values={sampleStrength.values} xLabels={sampleStrength.xLabels} ariaLabel={t.progress.chartLabel} />
            <Sparkline values={sampleAnalyse.drop.values} />
          </div>
          <div class="dev__cell">
            <span class="t-label c-muted">TopBar · InsightCard</span>
            <TopBar title={t.train.workoutLine('Push', '42:17')} backHref={href(routes.dev)} actionLabel={t.train.done} />
            <InsightCard icon="trend-up" accent value="+12,8 %" caption="Kracht (8 weken)" href={href(routes.dev)} />
          </div>
        </div>
      </Section>
    </div>
  );
}
