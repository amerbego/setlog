import { useEffect } from 'preact/hooks';

/** Houdt het scherm aan zolang enabled (waar de browser het ondersteunt). */
export function useWakeLock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let live = true;
    const request = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen');
        if (!live) lock?.release();
      } catch {
        /* geweigerd of niet beschikbaar: geen probleem */
      }
    };
    const onVisible = () => { if (document.visibilityState === 'visible') request(); };
    request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      live = false;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release();
    };
  }, [enabled]);
}
