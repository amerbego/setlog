type Props = {
  label: string;
  onClick?: () => void;
  href?: string;
  muted?: boolean;
  ariaLabel?: string;
  /** Verstuurt het formulier eromheen. */
  submit?: boolean;
};

/** Knop met alleen tekst in label-stijl (−15 S, STOP, KLAAR). */
export function TextButton({ label, onClick, href, muted, ariaLabel, submit }: Props) {
  const cls = `text-button t-label t-label-strong ${muted ? 'c-muted' : ''}`;
  if (href) return <a class={cls} href={href} aria-label={ariaLabel}>{label}</a>;
  return (
    <button type={submit ? 'submit' : 'button'} class={cls} onClick={onClick} aria-label={ariaLabel}>
      {label}
    </button>
  );
}
