import { getMeta, setMeta } from './repo';

/**
 * Vraagt de browser de opslag niet op te ruimen (iOS ruimt anders na
 * een tijd zonder gebruik op). Eén keer vragen; de uitkomst bewaren.
 */
export async function requestPersistentStorage(): Promise<void> {
  if (!navigator.storage?.persist) return;
  if (await navigator.storage.persisted()) return;
  const asked = await getMeta<boolean>('persistAsked');
  if (asked) return;
  const granted = await navigator.storage.persist();
  await setMeta('persistAsked', true);
  await setMeta('persistGranted', granted);
}
