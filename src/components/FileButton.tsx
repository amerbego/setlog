import { useId } from 'preact/hooks';

type Props = {
  label: string;
  accept: string;
  onFile: (file: File) => void;
};

/** Bestand kiezen, in de stijl van een TextButton. */
export function FileButton({ label, accept, onFile }: Props) {
  const id = useId();
  return (
    <label for={id} class="text-button t-label t-label-strong file-button">
      {label}
      <input
        id={id}
        type="file"
        accept={accept}
        class="sr-only"
        onChange={(e) => {
          const input = e.target as HTMLInputElement;
          const file = input.files?.[0];
          if (file) onFile(file);
          input.value = '';
        }}
      />
    </label>
  );
}
