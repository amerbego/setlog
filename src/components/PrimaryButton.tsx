type Props = {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  /** Verstuurt het formulier eromheen. */
  submit?: boolean;
};

/** De hoofdknop. Eén per scherm (of per formulier). */
export function PrimaryButton({ label, onClick, href, disabled, submit }: Props) {
  if (href) {
    return <a class="primary-button t-button" href={href}>{label}</a>;
  }
  return (
    <button type={submit ? 'submit' : 'button'} class="primary-button t-button" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}
