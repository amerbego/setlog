import type { ComponentChildren } from 'preact';

type Props = {
  label: ComponentChildren;
  onClick?: () => void;
  href?: string;
  muted?: boolean;
  ariaLabel?: string;
  /** Verstuurt het formulier eromheen. */
  submit?: boolean;
  /** text = alleen tekst; pill = secundaire knop (glas/bone); accent = kleine oranje pil; danger = verwijderen. */
  variant?: 'text' | 'pill' | 'accent' | 'danger';
  disabled?: boolean;
};

/** Secundaire knop: tekst, pil of klein accent. */
export function TextButton({ label, onClick, href, muted, ariaLabel, submit, variant = 'text', disabled }: Props) {
  const cls = `text-button text-button--${variant} ${variant === 'text' ? 't-label t-label-strong' : 't-button-sm'} ${muted ? 'c-muted' : ''}`;
  if (href) return <a class={cls} href={href} aria-label={ariaLabel}>{label}</a>;
  return (
    <button type={submit ? 'submit' : 'button'} class={cls} onClick={onClick} aria-label={ariaLabel} disabled={disabled}>
      {label}
    </button>
  );
}
