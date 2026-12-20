import { useId } from 'preact/hooks';
import { readPx, useSize } from './useSize';

type Props = {
  values: number[];
  ariaLabel: string;
  /** Labels onder de grafiek (bijv. maanden), gelijk verdeeld. */
  xLabels?: string[];
  /** Notatie van de waarden langs de y-as. */
  formatY?: (v: number) => string;
};

/**
 * Lijngrafiek. Laatste punt in accent met gloed. Assen en raster volgen
 * het thema (--chart-axes-display): warm toont ze licht, mono niet.
 */
export function LineChart({ values, ariaLabel, xLabels, formatY }: Props) {
  const [ref, { width, height }] = useSize<HTMLDivElement>();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const lineGrad = `lc-line-${uid}`;
  const fillGrad = `lc-fill-${uid}`;

  let content = null;
  let ticks: { y: number; label: string }[] = [];
  if (width > 0 && height > 0 && values.length > 1) {
    const inset = readPx(ref.current, '--chart-end-inset');
    const pad = readPx(ref.current, '--chart-glow-r');
    const raw = Math.min(...values);
    const rawMax = Math.max(...values);
    const margin = (rawMax - raw) * 0.15 || 1;
    const min = raw - margin;
    const max = rawMax + margin;
    const span = max - min;
    const x = (i: number) => (i / (values.length - 1)) * (width - inset);
    const y = (v: number) => pad + (1 - (v - min) / span) * (height - 2 * pad);
    const pts = values.map((v, i) => [x(i), y(v)] as const);
    const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
    const [lx, ly] = pts[pts.length - 1];
    const area = `${line}L${lx.toFixed(1)},${height}L0,${height}Z`;
    ticks = [0, 0.5, 1].map((f) => {
      const v = min + span * (1 - f) * 1;
      return { y: y(v), label: formatY ? formatY(v) : String(Math.round(v)) };
    });
    content = (
      <>
        <defs>
          <linearGradient id={lineGrad} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={lx} y2="0">
            <stop offset="0" class="stop-line-start" />
            <stop offset="1" class="stop-line-end" />
          </linearGradient>
          <linearGradient id={fillGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" class="stop-fill-top" />
            <stop offset="1" class="stop-fill-end" />
          </linearGradient>
        </defs>
        {ticks.map((tk, i) => <line key={i} class="line-chart__grid" x1="0" x2={width} y1={tk.y} y2={tk.y} />)}
        <path class="line-chart__area" d={area} fill={`url(#${fillGrad})`} />
        <path class="line-chart__line" d={line} stroke={`url(#${lineGrad})`} />
        <circle class="line-chart__glow" cx={lx} cy={ly} />
        <circle class="line-chart__dot" cx={lx} cy={ly} />
      </>
    );
  }

  return (
    <figure class="line-chart" role="img" aria-label={ariaLabel}>
      <div class="line-chart__body">
        <div class="line-chart__yaxis" aria-hidden="true">
          {ticks.map((tk, i) => <span key={i} class="line-chart__tick" style={{ top: `${tk.y}px` }}>{tk.label}</span>)}
        </div>
        <div class="line-chart__plot" ref={ref}>
          <svg width={width} height={height} viewBox={`0 0 ${width || 1} ${height || 1}`}>{content}</svg>
        </div>
      </div>
      {xLabels && xLabels.length ? (
        <div class="line-chart__xaxis" aria-hidden="true">
          {xLabels.map((l, i) => <span key={i}>{l}</span>)}
        </div>
      ) : null}
    </figure>
  );
}
