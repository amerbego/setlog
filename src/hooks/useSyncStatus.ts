import { useEffect, useState } from 'preact/hooks';
import { getSyncStatus, onSyncStatus, type SyncStatus } from '../sync';

export function useSyncStatus(): SyncStatus {
  const [s, setS] = useState(getSyncStatus);
  useEffect(() => onSyncStatus(setS), []);
  return s;
}
