import { createStore, del, delMany, get, keys, promisifyRequest, set } from 'idb-keyval';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { PhotoDataUrls } from '../domain/backup';
import { parsePhotoKey, type PhotoKey } from '../domain/photo';
import type { ChallengeId } from '../domain/types';

// Photos live in their own database, so the app state stays small and quick to save.
const db = createStore('daily-challenge-photos', 'photos');

/**
 * A photo as stored: its bytes and MIME type. WebKit refuses to store a Blob in IndexedDB
 * in ephemeral sessions (Private Browsing), but stores an ArrayBuffer anywhere.
 */
interface StoredPhoto {
  type: string;
  bytes: ArrayBuffer;
}

const toStored = async (photo: Blob): Promise<StoredPhoto> => ({ type: photo.type, bytes: await photo.arrayBuffer() });
const fromStored = (stored: StoredPhoto | undefined) => stored && new Blob([stored.bytes], { type: stored.type });

/** Every stored photo, each with a revision that changes when the photo is replaced. Empty until `load` finishes. */
export type PhotoIndex = ReadonlyMap<PhotoKey, number>;

let index: PhotoIndex = new Map();
let revision = 0;
const listeners = new Set<() => void>();

function publish(next: PhotoIndex) {
  index = next;
  for (const listener of listeners) listener();
}

function without(keysToDrop: Iterable<PhotoKey>): Map<PhotoKey, number> {
  const next = new Map(index);
  for (const key of keysToDrop) next.delete(key);
  return next;
}

export const photoStore = {
  getIndex: () => index,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },

  async load(): Promise<void> {
    const stored = (await keys(db)) as PhotoKey[];
    // Keep anything saved while the keys were loading.
    publish(new Map([...stored.map((key): [PhotoKey, number] => [key, revision]), ...index]));
  },

  get: async (key: PhotoKey) => fromStored(await get<StoredPhoto>(key, db)),

  async put(key: PhotoKey, photo: Blob): Promise<void> {
    await set(key, await toStored(photo), db);
    publish(new Map(index).set(key, ++revision));
  },

  async remove(key: PhotoKey): Promise<void> {
    await del(key, db);
    publish(without([key]));
  },

  async removeChallenge(challengeId: ChallengeId): Promise<void> {
    const doomed = [...index.keys()].filter((key) => parsePhotoKey(key)?.challengeId === challengeId);
    await delMany(doomed, db);
    publish(without(doomed));
  },

  async exportAll(): Promise<PhotoDataUrls> {
    const result: PhotoDataUrls = {};
    for (const key of index.keys()) {
      const photo = await photoStore.get(key);
      if (photo) result[key] = await toDataUrl(photo);
    }
    return result;
  },

  /** Replaces every stored photo with the ones in a backup, in one transaction, so a failure keeps the old photos. */
  async replaceAll(photos: PhotoDataUrls): Promise<void> {
    const entries = await Promise.all(
      Object.entries(photos).map(async ([key, url]): Promise<[PhotoKey, StoredPhoto]> => [key as PhotoKey, await toStored(await (await fetch(url)).blob())]),
    );
    await db('readwrite', (store) => {
      store.clear();
      for (const [key, photo] of entries) store.put(photo, key);
      return promisifyRequest(store.transaction);
    });
    revision++;
    publish(new Map(entries.map(([key]) => [key, revision])));
  },
};

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function usePhotoIndex(): PhotoIndex {
  return useSyncExternalStore(photoStore.subscribe, photoStore.getIndex);
}

/** An object URL for the photo at `key`, or null while it loads or when there is none. */
export function usePhotoUrl(key: PhotoKey | null): string | null {
  const rev = usePhotoIndex().get(key as PhotoKey);
  const [loaded, setLoaded] = useState<{ key: PhotoKey; rev: number; url: string } | null>(null);

  useEffect(() => {
    if (key === null || rev === undefined) return;
    let url: string | null = null;
    let cancelled = false;
    void photoStore.get(key).then((photo) => {
      if (cancelled || !photo) return;
      url = URL.createObjectURL(photo);
      setLoaded({ key, rev, url });
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, rev]);

  return loaded && loaded.key === key && loaded.rev === rev ? loaded.url : null;
}
