import { useId } from 'preact/hooks';

type Props = {
  label: string;
  value: string;
  onInput: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  /** Label alleen voor schermlezers. */
  hideLabel?: boolean;
  autoFocus?: boolean;
  /** text, email of een wachtwoord (current = inloggen, new = nieuw wachtwoord). */
  kind?: 'text' | 'email' | 'password-current' | 'password-new';
};

/** Tekstveld met label erboven. E-mail en wachtwoord met de juiste toetsenbord- en invulhints. */
export function TextField({ label, value, onInput, onBlur, placeholder, hideLabel, autoFocus, kind = 'text' }: Props) {
  const id = useId();
  const common = {
    id,
    class: 'text-field__input',
    value,
    placeholder,
    autoFocus,
    enterkeyhint: 'done' as const,
    onInput: (e: Event) => onInput((e.target as HTMLInputElement).value),
    onBlur,
  };
  let input;
  if (kind === 'email') {
    input = <input {...common} type="email" inputMode="email" autocomplete="username" autocapitalize="off" spellcheck={false} />;
  } else if (kind === 'password-current' || kind === 'password-new') {
    input = <input {...common} type="password" autocomplete={kind === 'password-new' ? 'new-password' : 'current-password'} />;
  } else {
    input = <input {...common} type="text" autocomplete="off" autocapitalize="sentences" />;
  }
  return (
    <div class="text-field">
      <label for={id} class={hideLabel ? 'sr-only' : 't-label c-muted'}>{label}</label>
      {input}
    </div>
  );
}
