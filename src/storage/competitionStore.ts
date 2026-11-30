import { createId, type AppState } from "../domain/models";

const DB_NAME = "freestyle-judge";
const DB_VERSION = 1;
const STORE_NAME = "app-state";
const STATE_KEY = "current";
const FALLBACK_KEY = "freestyle-judge-state";
const SAVE_LOCK = "freestyle-judge:save-competition-state";

interface Snapshot {
  revision: number;
  state: AppState;
}

type StoredState = AppState & { storageRevision: number };
type UpdateSnapshot = (current: Snapshot | null) => AppState;

export type SaveResult = "saved" | "indexeddb" | "local";

export class SaveConflict extends Error {
  constructor() {
    super("A newer competition snapshot was saved in another tab");
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    let blocked = false;
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => {
      if (blocked) {
        request.result.close();
      } else {
        resolve(request.result);
      }
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Competition database is blocked"));
    };
  });
}

function readSnapshot(value: unknown): Snapshot | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "object") throw new Error("Invalid saved competition data");
  const { storageRevision = 0, ...state } = value as Partial<StoredState>;
  if (!Number.isSafeInteger(storageRevision) || storageRevision < 0 || !Array.isArray(state.competitions)) {
    throw new Error("Invalid saved competition data");
  }
  return { revision: storageRevision, state: state as AppState };
}

function readLocal(): Snapshot | null {
  const serialized = localStorage.getItem(FALLBACK_KEY);
  return serialized === null ? null : readSnapshot(JSON.parse(serialized));
}

async function readPrimary(): Promise<Snapshot | null> {
  const database = await openDatabase();
  try {
    const value = await new Promise<unknown>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(STATE_KEY);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
    return readSnapshot(value);
  } finally {
    database.close();
  }
}

async function writePrimary(record: StoredState | ((current: unknown) => StoredState)): Promise<StoredState> {
  const database = await openDatabase();
  try {
    return await new Promise<StoredState>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      let saved: StoredState;
      let failure: unknown;
      transaction.oncomplete = () => resolve(saved);
      transaction.onabort = () => reject(failure ?? transaction.error);

      if (typeof record === "function") {
        const request = store.get(STATE_KEY);
        request.onsuccess = () => {
          try {
            saved = record(request.result);
            store.put(saved, STATE_KEY);
          } catch (error) {
            failure = error;
            transaction.abort();
          }
        };
      } else {
        saved = record;
        store.put(saved, STATE_KEY);
      }
    });
  } finally {
    database.close();
  }
}

function latestSnapshot(primary: Snapshot | null, local: Snapshot | null): Snapshot | null {
  // Legacy saves wrote localStorage first, so its unversioned snapshot wins a tie.
  return local && (!primary || local.revision >= primary.revision) ? local : primary;
}

async function readCurrent(verifyBothStores = false): Promise<Snapshot | null> {
  const [primary, local] = await Promise.allSettled([readPrimary(), Promise.resolve().then(readLocal)]);
  const snapshot = latestSnapshot(
    primary.status === "fulfilled" ? primary.value : null,
    local.status === "fulfilled" ? local.value : null
  );
  if ((verifyBothStores || !snapshot) && (primary.status === "rejected" || local.status === "rejected")) {
    throw new Error("Could not verify local competition data");
  }
  return snapshot;
}

function createRecord(current: Snapshot | null, update: UpdateSnapshot): StoredState {
  return { ...update(current), storageRevision: Math.max(Date.now(), (current?.revision ?? 0) + 1) };
}

async function persist(update: UpdateSnapshot): Promise<{ snapshot: Snapshot; status: SaveResult }> {
  const locks = globalThis.navigator?.locks;
  if (!locks) {
    // The readwrite transaction serializes this fallback across tabs. localStorage alone cannot do that.
    const record = await writePrimary((primary) => createRecord(
      latestSnapshot(readSnapshot(primary), readLocal()),
      update
    ));
    return { snapshot: readSnapshot(record)!, status: "indexeddb" };
  }

  return locks.request(SAVE_LOCK, async () => {
    // A previous save may exist only in the store that is currently unreadable.
    const record = createRecord(await readCurrent(true), update);
    const snapshot = readSnapshot(record)!;
    let localSaved = false;
    let localError: unknown;
    try {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(record));
      localSaved = true;
    } catch (error) {
      localError = error;
    }

    try {
      await writePrimary(record);
      return { snapshot, status: localSaved ? "saved" : "indexeddb" };
    } catch (error) {
      if (localSaved) return { snapshot, status: "local" };
      throw new AggregateError([error, localError], "Could not save competition data");
    }
  });
}

function recoverCompetitions(latest: AppState, draft: AppState, base: AppState | null, suffix: string): AppState {
  const previous = new Map(base?.competitions.map(competition => [competition.id, competition]));
  const edited = draft.competitions.filter(competition =>
    JSON.stringify(competition) !== JSON.stringify(previous.get(competition.id))
  );
  const copies = edited.map(competition => {
    const id = createId("competition");
    return {
      ...competition,
      id,
      name: competition.name + " " + suffix,
      rides: competition.rides.map(ride => ({ ...ride, competitionId: id }))
    };
  });
  const activeIndex = edited.findIndex(competition => competition.id === draft.activeCompetitionId);
  return {
    competitions: [...latest.competitions, ...copies],
    activeCompetitionId: copies[activeIndex]?.id ?? copies[0]?.id ?? latest.activeCompetitionId
  };
}

export function createCompetitionStore() {
  let baseline: string | undefined;
  let pending = Promise.resolve();

  function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = pending.then(operation);
    pending = result.then(() => {}, () => {});
    return result;
  }

  return {
    loadAppState: () => enqueue(async () => {
      const current = await readCurrent();
      baseline = JSON.stringify(current?.state.competitions);
      return current?.state ?? null;
    }),
    saveAppState: (state: AppState) => enqueue(async () => {
      const result = await persist(current => {
        if (JSON.stringify(current?.state.competitions) !== baseline) throw new SaveConflict();
        return state;
      });
      baseline = JSON.stringify(result.snapshot.state.competitions);
      return result.status;
    }),
    recoverAppState: (draft: AppState, base: AppState | null, suffix: string) => enqueue(async () => {
      const result = await persist(current => recoverCompetitions(
        current?.state ?? { competitions: [], activeCompetitionId: null }, draft, base, suffix
      ));
      baseline = JSON.stringify(result.snapshot.state.competitions);
      return { state: result.snapshot.state, status: result.status };
    })
  };
}

export const { loadAppState, saveAppState, recoverAppState } = createCompetitionStore();
