type Props = { value: number; max: number; ariaLabel: string };

/** Dunne voortgangsbalk (deze week 3 / 4). */
export function ProgressBar({ value, max, ariaLabel }: Props) {
  const v = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div class="progress-bar" role="progressbar" aria-label={ariaLabel} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div class="progress-bar__fill" style={{ '--v': v }} />
    </div>
  );
}
