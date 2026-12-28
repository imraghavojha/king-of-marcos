import type { Checkpoint } from '../../sim/index.ts';
import type { SessionConfig } from '../../shared/types.ts';

declare const __SIM_BUILD__: string;
export interface SoloChoice { signal: string; tick: number }
export interface SoloSlot {
  checkpoint: Checkpoint;
  choices: SoloChoice[];
}
interface Summary {
  build: string;
  mission: string;
  character: SessionConfig['players'][number]['character'];
  difficulty: NonNullable<SessionConfig['difficulty']>;
  tick: number;
}

let db: Promise<IDBDatabase> | undefined;
function open() {
  return db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('kom-solo', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('campaign');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function read<T>(key: string): Promise<T | undefined> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const request = database.transaction('campaign').objectStore('campaign').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** A checkpoint is a structured clone of the simulation, including typed arrays. Never mix simulation builds. */
export async function continuation() {
  const summary = await read<Summary>('summary');
  return summary?.build === __SIM_BUILD__ ? summary : undefined;
}

export async function resumeSlot(config: SessionConfig) {
  const summary = await continuation();
  if (!summary || summary.mission !== config.mission || summary.character !== config.players[0].character) return;
  return read<SoloSlot>('slot');
}

/** The menu may offer Continue only when the matching body, inventory and decisions committed together. */
export async function writeSlot(config: SessionConfig, slot: SoloSlot | null) {
  const database = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = database.transaction('campaign', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore('campaign');
    if (!slot) { store.clear(); return; }
    store.put(slot, 'slot');
    store.put({ build: __SIM_BUILD__, mission: config.mission, character: config.players[0].character,
      difficulty: config.difficulty ?? 'regular', tick: slot.checkpoint.state.time } satisfies Summary, 'summary');
  });
}
