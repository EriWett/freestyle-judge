import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoCompetition } from "../data/demo";
import type { AppState } from "../domain/models";
import { createCompetitionStore, SaveConflict } from "./competitionStore";

const fallbackKey = "freestyle-judge-state";
const state = (id: string): AppState => ({ competitions: [], activeCompetitionId: id });

function stores({ primary = undefined, local = null, useLocks = true }: {
  primary?: unknown; local?: string | null; useLocks?: boolean
} = {}) {
  let abort = false;
  let quota = false;
  let primaryAvailable = true;
  let localReadable = true;
  const localStorage = {
    getItem: vi.fn(() => {
      if (!localReadable) throw new DOMException("Storage blocked", "SecurityError");
      return local;
    }),
    setItem: vi.fn((key: string, value: string) => {
      expect(key).toBe(fallbackKey);
      if (quota) throw new DOMException("Storage full", "QuotaExceededError");
      local = value;
    })
  };

  let transactions = Promise.resolve();
  const indexedDB = { open: () => {
    const transaction = (_storeName: string, mode: IDBTransactionMode) => {
      let read = false;
      let write: unknown;
      let aborted = false;
      const request = { result: undefined as unknown, onsuccess: () => {} };
      const tx = {
        error: new DOMException("Transaction aborted", "AbortError"),
        onabort: () => {},
        oncomplete: () => {},
        abort: () => { aborted = true; },
        objectStore: () => ({
          get: () => { read = true; return request; },
          put: (value: unknown) => { write = structuredClone(value); }
        })
      };
      transactions = transactions.then(() => {
        if (read) {
          request.result = structuredClone(primary);
          request.onsuccess();
        }
        if (aborted || (mode === "readwrite" && abort)) {
          tx.onabort();
        } else {
          if (write !== undefined) primary = write;
          tx.oncomplete();
        }
      });
      return tx;
    };
    const request = { result: { transaction, close() {} }, error: new Error("Cannot open IndexedDB"),
      onsuccess: () => {}, onerror: () => {} };
    queueMicrotask(() => primaryAvailable ? request.onsuccess() : request.onerror());
    return request;
  } };
  let locked = Promise.resolve();
  vi.stubGlobal("navigator", useLocks ? { locks: { request: <T>(_name: string, run: () => Promise<T>) => {
    const result = locked.then(run);
    locked = result.then(() => {}, () => {});
    return result;
  } } } : {});
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("indexedDB", indexedDB);
  return {
    abortPrimaryWrites: (value: boolean) => { abort = value; },
    limitLocalWrites: (value: boolean) => { quota = value; },
    blockPrimaryReads: () => { primaryAvailable = false; },
    blockLocalReads: () => { localReadable = false; },
    primary: () => primary,
    local: () => local
  };
}

let loadAppState: ReturnType<typeof createCompetitionStore>["loadAppState"];
let saveAppState: ReturnType<typeof createCompetitionStore>["saveAppState"];

beforeEach(() => {
  ({ loadAppState, saveAppState } = createCompetitionStore());
});
afterEach(() => vi.unstubAllGlobals());

describe("local competition store", () => {
  it("recovers a newer legacy backup from an old failed IndexedDB write", async () => {
    const current = state("newer-backup");
    stores({ primary: state("stale"), local: JSON.stringify(current) });
    await expect(loadAppState()).resolves.toEqual(current);
  });

  it("keeps the existing app state fields readable for older clients", async () => {
    const storage = stores();
    const current = state("data");
    await saveAppState(current);
    expect(storage.primary()).toMatchObject(current);
    expect(JSON.parse(storage.local()!)).toMatchObject(current);
  });

  it("reports fallback-only saves and restores them even with readable older IndexedDB", async () => {
    const storage = stores();
    await expect(saveAppState(state("old"))).resolves.toBe("saved");
    storage.abortPrimaryWrites(true);
    const current = state("newer-after-abort");
    await expect(saveAppState(current)).resolves.toBe("local");
    await expect(loadAppState()).resolves.toEqual(current);
  });

  it("saves to IndexedDB when localStorage is full and ignores the stale backup on reload", async () => {
    const storage = stores();
    await expect(saveAppState(state("old"))).resolves.toBe("saved");
    storage.limitLocalWrites(true);
    const current = state("newer-without-backup");
    await expect(saveAppState(current)).resolves.toBe("indexeddb");
    await expect(loadAppState()).resolves.toEqual(current);
  });

  it("preserves both committed copies on failure and can retry the same edit", async () => {
    const storage = stores();
    const previous = state("previous");
    const current = state("edit");
    await saveAppState(previous);
    storage.abortPrimaryWrites(true);
    storage.limitLocalWrites(true);
    const originals = [storage.primary(), storage.local()];
    await expect(saveAppState(current)).rejects.toThrow("Could not save");
    expect([storage.primary(), storage.local()]).toEqual(originals);
    await expect(loadAppState()).resolves.toEqual(previous);

    storage.abortPrimaryWrites(false);
    storage.limitLocalWrites(false);
    await expect(saveAppState(current)).resolves.toBe("saved");
    await expect(loadAppState()).resolves.toEqual(current);
  });

  it("keeps the newest edit when autosaves overlap", async () => {
    stores();
    await Promise.all([saveAppState(state("first")), saveAppState(state("last"))]);
    await expect(loadAppState()).resolves.toEqual(state("last"));
  });

  it("recovers a readable legacy primary when local storage is blocked", async () => {
    const current = state("primary");
    const storage = stores({ primary: current });
    storage.blockLocalReads();
    await expect(loadAppState()).resolves.toEqual(current);
  });

  it("surfaces unreadable storage instead of silently creating demo data", async () => {
    const storage = stores();
    await expect(loadAppState()).resolves.toBeNull();
    storage.blockPrimaryReads();
    storage.blockLocalReads();
    await expect(loadAppState()).rejects.toThrow("Could not verify local competition data");
  });

  it("does not overwrite a readable backup when the newer primary becomes unreadable", async () => {
    const storage = stores();
    const competition = createDemoCompetition();
    const original: AppState = { competitions: [competition], activeCompetitionId: competition.id };
    await saveAppState(original);
    const tabB = createCompetitionStore();
    await tabB.loadAppState();
    storage.limitLocalWrites(true);
    const newer = { ...original, competitions: [{ ...competition, name: "Saved by the first tab" }] };
    await expect(saveAppState(newer)).resolves.toBe("indexeddb");

    storage.limitLocalWrites(false);
    storage.blockPrimaryReads();
    const backup = storage.local();
    const draft = { ...original, competitions: [{ ...competition, name: "Draft in the second tab" }] };
    await expect(tabB.saveAppState(draft)).rejects.toThrow("Could not verify local competition data");
    expect(storage.local()).toBe(backup);
    expect(storage.primary()).toMatchObject(newer);
  });

  it.each([
    { mode: "Web Locks with both stores", useLocks: true, failIndexedDB: false },
    { mode: "Web Locks with the browser backup alone", useLocks: true, failIndexedDB: true },
    { mode: "an IndexedDB transaction without Web Locks", useLocks: false, failIndexedDB: false }
  ])("keeps both tabs' rides after a conflict using $mode", async ({ useLocks, failIndexedDB }) => {
    const storage = stores({ useLocks });
    const demo = createDemoCompetition();
    const template = demo.rides[0];
    const competition = { ...demo, rides: [] };
    const initial: AppState = { competitions: [competition], activeCompetitionId: competition.id };
    await saveAppState(initial);
    const tabA = createCompetitionStore();
    const tabB = createCompetitionStore();
    const [baseA, baseB] = await Promise.all([tabA.loadAppState(), tabB.loadAppState()]);
    expect(baseA).toEqual(initial);
    expect(baseB).toEqual(initial);

    if (failIndexedDB) storage.abortPrimaryWrites(true);
    function withRide(base: AppState, id: string): AppState {
      return {
        ...base,
        competitions: [{ ...base.competitions[0], rides: [{ ...template, id }] }]
      };
    }
    const draftA = withRide(baseA!, "ride-a");
    const draftB = withRide(baseB!, "ride-b");
    const [first, second] = await Promise.allSettled([tabA.saveAppState(draftA), tabB.saveAppState(draftB)]);
    expect(first.status).toBe("fulfilled");
    expect(second).toMatchObject({ status: "rejected", reason: expect.any(SaveConflict) });
    expect(await createCompetitionStore().loadAppState()).toEqual(draftA);

    const result = await tabB.recoverAppState(draftB, baseB, "(tab copy)");
    const reloaded = await createCompetitionStore().loadAppState();
    expect(reloaded).toEqual(result.state);
    expect(reloaded?.competitions.map(item => item.rides.map(ride => ride.id))).toEqual([["ride-a"], ["ride-b"]]);
    const [original, copy] = reloaded!.competitions;
    expect(original.id).toBe(competition.id);
    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe(competition.name + " (tab copy)");
    expect(copy.rides[0].competitionId).toBe(copy.id);
    expect(reloaded?.activeCompetitionId).toBe(copy.id);
  });
});
