import { useId } from 'preact/hooks';

type Props = {
  label: string;
  value: string;
  onInput: (value: string) => void;
  placeholder?: string;
};

/** Groot tekstvak (bijv. CSV plakken). */
export function TextArea({ label, value, onInput, placeholder }: Props) {
  const id = useId();
  return (
    <div class="text-field">
      <label for={id} class="t-label t-label-strong c-muted">{label}</label>
      <textarea
        id={id}
        class="text-area"
        value={value}
        placeholder={placeholder}
        spellcheck={false}
        autocapitalize="off"
        onInput={(e) => onInput((e.target as HTMLTextAreaElement).value)}
      />
    </div>
  );
}
