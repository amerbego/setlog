type Props = {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
};

/** De hoofdknop. Eén per scherm. */
export function PrimaryButton({ label, onClick, href, disabled }: Props) {
  if (href) {
    return <a class="primary-button t-button" href={href}>{label}</a>;
  }
  return (
    <button type="button" class="primary-button t-button" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}
