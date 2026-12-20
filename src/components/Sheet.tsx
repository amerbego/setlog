import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { t } from '../i18n/nl';
import { TextButton } from './TextButton';

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ComponentChildren;
};

/** Paneel dat van onderen opkomt (native <dialog>, dus focus en Esc werken). */
export function Sheet({ open, title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      class="sheet"
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open ? (
        <div class="sheet__body">
          <header class="sheet__head">
            <h2 class="t-label t-label-strong c-muted">{title}</h2>
            <TextButton label={t.train.close} onClick={onClose} />
          </header>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
