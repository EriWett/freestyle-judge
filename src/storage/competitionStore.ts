import type { AppState } from "../domain/models";

const DB_NAME = "freestyle-judge";
const DB_VERSION = 1;
const STORE_NAME = "app-state";
const STATE_KEY = "current";
const FALLBACK_KEY = "freestyle-judge-state";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadAppState(): Promise<AppState | null> {
  try {
    const database = await openDatabase();
    const result = await new Promise<AppState | null>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(STATE_KEY);
      request.onsuccess = () => resolve((request.result as AppState | undefined) ?? null);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return result;
  } catch {
    const fallback = localStorage.getItem(FALLBACK_KEY);
    return fallback ? (JSON.parse(fallback) as AppState) : null;
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(state));
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(structuredClone(state), STATE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  } catch {
    // localStorage already holds the latest snapshot.
  }
}
