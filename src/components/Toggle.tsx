type Props = { label: string; detail?: string; checked: boolean; onChange: (v: boolean) => void };

/** Aan/uit-schakelaar in een lijstregel (echte checkbox). */
export function Toggle({ label, detail, checked, onChange }: Props) {
  return (
    <label class="list-row toggle">
      <span class="list-row__main">
        <span class="list-row__label t-value">{label}</span>
        {detail ? <span class="list-row__detail t-body-sm c-muted">{detail}</span> : null}
      </span>
      <input type="checkbox" role="switch" class="toggle__input" checked={checked} onChange={(e) => onChange((e.target as HTMLInputElement).checked)} />
      <span class="toggle__track" aria-hidden="true"><span class="toggle__thumb" /></span>
    </label>
  );
}
