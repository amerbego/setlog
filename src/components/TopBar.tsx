import { t } from '../i18n/nl';
import { Icon } from './Icon';
import { TextButton } from './TextButton';

type Props = {
  title: string;
  backHref: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** Terug-pijl · titel (muted label) · actie. Voor schermen zonder menubalk. */
export function TopBar({ title, backHref, actionLabel, onAction }: Props) {
  return (
    <header class="top-bar">
      <a class="top-bar__back" href={backHref} aria-label={t.train.back}>
        <Icon name="back" />
      </a>
      <span class="top-bar__title t-label t-label-strong c-muted">{title}</span>
      <span class="top-bar__action">
        {actionLabel ? <TextButton label={actionLabel} onClick={onAction} /> : null}
      </span>
    </header>
  );
}
