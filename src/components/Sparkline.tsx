import { readPx, useSize } from './useSize';

type Props = { values: number[] };

/** Klein lijntje zonder assen; laatste punt in accent. */
export function Sparkline({ values }: Props) {
  const [ref, { width, height }] = useSize<HTMLSpanElement>();
  let content = null;
  if (width > 0 && values.length > 1) {
    const r = readPx(ref.current, '--sparkline-dot-r');
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => [
      (i / (values.length - 1)) * (width - r) ,
      r + (1 - (v - min) / span) * (height - 2 * r),
    ] as const);
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
    const [lx, ly] = pts[pts.length - 1];
    content = (
      <>
        <path class="sparkline__line" d={d} />
        <circle class="sparkline__dot" cx={lx} cy={ly} />
      </>
    );
  }
  return (
    <span class="sparkline" ref={ref} aria-hidden="true">
      <svg width={width} height={height} viewBox={`0 0 ${width || 1} ${height || 1}`}>{content}</svg>
    </span>
  );
}
