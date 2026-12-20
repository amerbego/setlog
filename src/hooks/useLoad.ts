import { useEffect, useState } from 'preact/hooks';
import { DATA_CHANGED } from '../db/repo';

/** Laadt async data; reload() haalt opnieuw op (na een wijziging). */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    fn().then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, [...deps, version]);
  // Opnieuw laden als de data van buitenaf verandert (sync, import).
  useEffect(() => {
    const onChange = () => setVersion((v) => v + 1);
    window.addEventListener(DATA_CHANGED, onChange);
    return () => window.removeEventListener(DATA_CHANGED, onChange);
  }, []);
  return [data, () => setVersion((v) => v + 1)] as const;
}
