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
  inputMode?: 'text' | 'numeric' | 'email';
};

/** Tekstveld met label in label-stijl en een lijn eronder. */
export function TextField({ label, value, onInput, onBlur, placeholder, hideLabel, autoFocus, inputMode }: Props) {
  const id = useId();
  return (
    <div class="text-field">
      <label for={id} class={hideLabel ? 'sr-only' : 't-label t-label-strong c-muted'}>{label}</label>
      <input
        id={id}
        class="text-field__input"
        type="text"
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        autocomplete="off"
        autocapitalize={inputMode ? 'off' : 'sentences'}
        enterkeyhint="done"
        onInput={(e) => onInput((e.target as HTMLInputElement).value)}
        onBlur={onBlur}
      />
    </div>
  );
}
