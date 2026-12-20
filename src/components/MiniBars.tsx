type Props = { values: number[]; ariaLabel?: string };

/** Kleine staafjes; de laatste (huidige week) in accent. */
export function MiniBars({ values, ariaLabel }: Props) {
  const max = Math.max(...values, 1);
  return (
    <span class="mini-bars" role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel} aria-hidden={ariaLabel ? undefined : true}>
      {values.map((v, i) => (
        <span key={i} class={`mini-bars__bar ${i === values.length - 1 ? 'is-current' : ''}`} style={{ '--v': v / max }} />
      ))}
    </span>
  );
}
