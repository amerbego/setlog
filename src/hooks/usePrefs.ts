import { useEffect, useState } from 'preact/hooks';
import { getPrefs, onPrefs, type Prefs } from '../lib/prefs';

export function usePrefs(): Prefs {
  const [p, setP] = useState(getPrefs);
  useEffect(() => onPrefs(setP), []);
  return p;
}
