import { useSyncExternalStore } from "react";
import type { Groove } from "../../shared/groove";
import { ApiError, api } from "./api";

/**
 * Grooves saved for offline use: full copies in IndexedDB. The samples they need are kept by the
 * service worker in the "og-samples" cache (filled when a groove is saved, see cacheSamples).
 */
const DB_NAME = "opengrooves";
const STORE = "grooves";
export const SAMPLE_CACHE = "og-samples";

let dbPromise: Promise<IDBDatabase> | null = null;
function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const readAll = () => run<Groove[]>("readonly", (s) => s.getAll());
export const readOne = (id: string) => run<Groove | undefined>("readonly", (s) => s.get(id));
const write = (g: Groove) => run("readwrite", (s) => s.put(g));
const erase = (id: string) => run("readwrite", (s) => s.delete(id));

/** What the server can change in a groove; counters (likes, plays, forks) are not compared. */
const contentKey = (g: Groove) => JSON.stringify([g.title, g.author, g.description, g.tags, g.difficulty, g.focus, g.bpm, g.bars]);

/* ---- state for React ---- */

export interface SavedState {
  ids: ReadonlySet<string>;
  ready: boolean;
}
let state: SavedState = { ids: new Set(), ready: false };
const subs = new Set<() => void>();
const subscribe = (cb: () => void) => (subs.add(cb), () => void subs.delete(cb));
const setState = (next: SavedState) => {
  state = next;
  subs.forEach((f) => f());
};

export const getSavedState = () => state;
export const useSaved = () => useSyncExternalStore(subscribe, getSavedState);

export async function refreshSaved() {
  const all = await readAll();
  setState({ ids: new Set(all.map((g) => g.id)), ready: true });
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
  );
}

/* ---- saving ---- */

/** Samples used by the kit, plus its manifest, so the groove plays without a connection. */
export async function cacheSamples() {
  const manifest = (await (await fetch("/samples/manifest.json")).json()) as Record<string, unknown>;
  const files = Object.values(manifest).flatMap((m) =>
    m && typeof m === "object" && Array.isArray((m as { files?: unknown }).files) ? ((m as { files: string[] }).files) : [],
  );
  const cache = await caches.open(SAMPLE_CACHE);
  await cache.addAll(["/samples/manifest.json", ...files.map((f) => `/samples/${f}`)]);
}

export async function saveGroove(g: Groove) {
  await cacheSamples(); // all or nothing: a groove without its sounds would be silent offline
  await write(g);
  await refreshSaved();
  void navigator.storage?.persist?.();
}

export async function removeGroove(id: string) {
  await erase(id);
  await refreshSaved();
}

/**
 * Brings saved copies up to date while online: changed grooves are replaced, grooves deleted on
 * the server are removed from the device.
 */
export async function syncSaved() {
  if (!navigator.onLine) return;
  const all = await readAll();
  for (const saved of all) {
    try {
      const fresh = await api.get(saved.id);
      if (contentKey(fresh) !== contentKey(saved)) await write(fresh);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) await erase(saved.id);
    }
  }
  await refreshSaved();
}

/** Starts the saved-state tracking and syncs on load and whenever the connection returns. */
export function startOffline(): () => void {
  void refreshSaved().then(() => syncSaved()).catch(() => {});
  const again = () => void syncSaved().catch(() => {});
  window.addEventListener("online", again);
  return () => window.removeEventListener("online", again);
}
