import { useLayoutEffect, useRef, useState } from 'preact/hooks';

/** Meet de breedte en hoogte van een element (voor SVG-grafieken). */
export function useSize<T extends Element>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setSize((s) => (s.width === r.width && s.height === r.height ? s : { width: r.width, height: r.height }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Leest een lengte-token (px) van een element. */
export function readPx(el: Element | null, name: string): number {
  if (!el) return 0;
  return parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
}
