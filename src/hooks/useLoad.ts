import { useEffect, useState } from 'preact/hooks';

/** Laadt async data; reload() haalt opnieuw op (na een wijziging). */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    fn().then((d) => { if (live) setData(d); });
    return () => { live = false; };
  }, [...deps, version]);
  return [data, () => setVersion((v) => v + 1)] as const;
}
