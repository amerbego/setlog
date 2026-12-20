import { t } from '../i18n/nl';
import { goBack, href } from '../router/router';
import { Icon } from './Icon';
import { TextButton } from './TextButton';

type Props = {
  title: string;
  /** Waarheen als er in de app geen vorige pagina is. */
  backHref: string;
  /** Eigen terug-actie; standaard terug in de app. */
  onBack?: () => void;
  actionLabel?: string;
  onAction?: () => void;
};

/** Terug-pijl · titel (muted label) · actie. Voor schermen zonder menubalk. */
export function TopBar({ title, backHref, onBack, actionLabel, onAction }: Props) {
  return (
    <header class="top-bar">
      <a
        class="top-bar__back"
        href={href(backHref)}
        aria-label={t.train.back}
        onClick={(e) => {
          e.preventDefault();
          if (onBack) onBack();
          else goBack(backHref);
        }}
      >
        <Icon name="back" />
      </a>
      <span class="top-bar__title t-label t-label-strong c-muted">{title}</span>
      <span class="top-bar__action">
        {actionLabel ? <TextButton label={actionLabel} onClick={onAction} /> : null}
      </span>
    </header>
  );
}
