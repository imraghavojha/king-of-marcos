import type { Checkpoint } from '../../sim/index.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { CHARACTERS } from '../../shared/constants.ts';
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
  /** The act it was saved in, and what had been decided. That is enough to go on when the checkpoint itself cannot be read. */
  act?: string;
  choices?: SoloChoice[];
}

let db: Promise<IDBDatabase> | undefined;
function open() {
  if (db) return db;
  const opening = db = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('kom-solo', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('campaign');
    request.onsuccess = () => {
      // The browser can close it in the course of an evening. The next save opens it again.
      request.result.onclose = () => { db = undefined; };
      request.result.onversionchange = () => { request.result.close(); db = undefined; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Another window holds the saves'));
  });
  // One failure is no reason to give up for the rest of the evening.
  opening.catch(() => { if (db === opening) db = undefined; });
  return opening;
}

async function read<T>(key: string): Promise<T | undefined> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const request = database.transaction('campaign').objectStore('campaign').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** What can be gone on with. A save of another version still knows its act. */
export function usable(summary: Partial<Summary> | undefined, build: string): summary is Summary {
  return !!summary && CAMPAIGN.includes(summary.mission!) && CHARACTERS.includes(summary.character!) && (summary.build === build || typeof summary.act === 'string');
}
export async function continuation() {
  const summary = await read<Summary>('summary');
  return usable(summary, __SIM_BUILD__) ? summary : undefined;
}

/** A checkpoint is a structured clone of the simulation, including typed arrays. Never mix simulation builds: of another one only the act counts. */
export async function resumeSlot(config: SessionConfig): Promise<{ point?: Checkpoint; act?: string; choices: SoloChoice[] }> {
  const summary = await continuation().catch(() => undefined);
  if (!summary || summary.mission !== config.mission) return { choices: [] };
  const slot = summary.build === __SIM_BUILD__ && summary.character === config.players[0].character ? await read<SoloSlot>('slot').catch(() => undefined) : undefined;
  return { point: slot?.checkpoint, act: summary.act, choices: (slot?.choices ?? summary.choices ?? []).filter((c) => typeof c?.signal === 'string') };
}

/** A new campaign: nothing to continue. */
export async function forgetSlot() {
  const database = await open();
  await new Promise<void>((done, no) => { const tx = database.transaction('campaign', 'readwrite'); tx.oncomplete = () => done(); tx.onabort = () => no(tx.error); tx.objectStore('campaign').clear(); });
}

/** The menu may offer Continue only when the matching body, inventory and decisions committed together. */
export async function writeSlot(config: SessionConfig, slot: SoloSlot | null, act?: string) {
  const database = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = database.transaction('campaign', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore('campaign');
    if (!slot) { store.clear(); return; }
    store.put(slot, 'slot');
    store.put({ build: __SIM_BUILD__, mission: config.mission, character: config.players[0].character,
      difficulty: config.difficulty ?? 'regular', tick: slot.checkpoint.state.time, act, choices: slot.choices } satisfies Summary, 'summary');
  });
}
