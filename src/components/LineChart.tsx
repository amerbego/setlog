import { useId } from 'preact/hooks';
import { readPx, useSize } from './useSize';

type Props = { values: number[]; ariaLabel: string };

/** Lijngrafiek van rand tot rand. Geen assen, geen raster; laatste punt in accent. */
export function LineChart({ values, ariaLabel }: Props) {
  const [ref, { width, height }] = useSize<HTMLDivElement>();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const lineGrad = `lc-line-${uid}`;
  const fillGrad = `lc-fill-${uid}`;

  let content = null;
  if (width > 0 && height > 0 && values.length > 1) {
    const inset = readPx(ref.current, '--chart-end-inset');
    const pad = readPx(ref.current, '--chart-glow-r');
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const x = (i: number) => (i / (values.length - 1)) * (width - inset);
    const y = (v: number) => pad + (1 - (v - min) / span) * (height * 0.7 - pad);
    const pts = values.map((v, i) => [x(i), y(v)] as const);
    const line = pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
    const [lx, ly] = pts[pts.length - 1];
    // Het vlak loopt door tot de rechterrand.
    const area = `${line}L${width},${(ly - inset * 0.2).toFixed(1)}L${width},${height}L0,${height}Z`;
    content = (
      <>
        <defs>
          <linearGradient id={lineGrad} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={lx} y2="0">
            <stop offset="0" class="stop-gray-600" />
            <stop offset="1" class="stop-white" />
          </linearGradient>
          <linearGradient id={fillGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" class="stop-fill-top" />
            <stop offset="1" class="stop-fill-end" />
          </linearGradient>
        </defs>
        <path class="line-chart__area" d={area} fill={`url(#${fillGrad})`} />
        <path class="line-chart__line" d={line} stroke={`url(#${lineGrad})`} />
        <circle class="line-chart__glow" cx={lx} cy={ly} />
        <circle class="line-chart__dot" cx={lx} cy={ly} />
      </>
    );
  }

  return (
    <div class="line-chart" ref={ref} role="img" aria-label={ariaLabel}>
      <svg width={width} height={height} viewBox={`0 0 ${width || 1} ${height || 1}`}>{content}</svg>
    </div>
  );
}
