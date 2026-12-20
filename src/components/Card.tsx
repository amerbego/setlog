import type { ComponentChildren } from 'preact';

type Props = {
  children: ComponentChildren;
  /** glass = zwevende laag; hero = met oranje gloed erachter; flush = lijst zonder binnenruimte boven/onder. */
  variant?: 'plain' | 'glass' | 'hero' | 'flush';
  class?: string;
  as?: 'section' | 'div' | 'article';
  ariaLabel?: string;
};

/** Kaart: het hoofdelement van het warme thema (in mono een open blok). */
export function Card({ children, variant = 'plain', class: cls, as = 'section', ariaLabel }: Props) {
  const Tag = as;
  const v = variant === 'glass' ? 'glass' : variant === 'hero' ? 'card--hero glass' : variant === 'flush' ? 'card--flush' : '';
  return <Tag class={`card ${v} ${cls ?? ''}`} aria-label={ariaLabel}>{children}</Tag>;
}
