import { createStore, get, set } from 'idb-keyval';
import type { Persistence } from './store';

// A database of its own: apps hosted under one origin (user.github.io/<repo>/) share IndexedDB,
// and idb-keyval's default database would collide with Training Tracker's.
const db = createStore('daily-challenge', 'state');
const KEY = 'app-state';

export const idbPersistence: Persistence = {
  load: () => get(KEY, db),
  save: (state) => set(KEY, state, db),
  quarantine: (raw) => set(`${KEY}-unreadable-${Date.now()}`, raw, db),
};

/** Asks the browser not to evict this origin's storage. Safari may still say no. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
