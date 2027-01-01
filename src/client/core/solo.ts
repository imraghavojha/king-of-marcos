import type { SessionConfig, SimEvent, Snapshot, Transport } from '../../shared/types.ts';
import type { CityIndex, GroundCut } from '../../shared/city.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import type { SoloChoice } from './solo-save.ts';
import type { ToSolo } from './solo-worker.ts';

type Resumed = { choices: SoloChoice[]; guns: string[]; selected: number; yaw: number };
type FromSolo = { type: 'flushed' } | { type: 'listening' } | { type: 'ready'; resumed?: Resumed } | { type: 'save-error' } | { type: 'saved' } | { type: 'failed'; message: string } | /** A step without an answer. */ { type: 'skipped' } | { type: 'tick'; snapshot: Snapshot; events: SimEvent[]; broken?: Broken };
export type Broken = Record<number, number[]>;
export interface SoloTransport extends Transport {
  /** Listen immediately, but wait for the worker before reading the save or sending input. */
  ready?: Promise<void>;
  flush?(): Promise<void>;
  resumed?: Resumed;
  /** Back to the last checkpoint with the next step. */
  again?(): void;
  onReset(listener: (broken: Broken) => void): void;
  onSkipped?(listener: () => void): void;
  /** The simulation itself is gone. */
  onLost?(listener: () => void): void;
}

export function warnUnsaved() {
  const warning = document.createElement('p');
  warning.setAttribute('role', 'alert');
  warning.textContent = 'Could not save progress. Check free disk space.';
  warning.style.cssText = 'position:fixed;left:5%;bottom:10%;background:#111;color:white;padding:1em;z-index:1000';
  document.body.append(warning);
  setTimeout(() => warning.remove(), 8000);
}

/** Solo play: the simulation runs in a worker here and advances one step for every input sent. */
export function startSolo(config: SessionConfig, level: { ground: ArrayBufferLike | null; tiles: ArrayBufferLike[]; parked: ParkedFile | null; trunks: ArrayBufferLike | null; props: ArrayBufferLike | null; cityIndex: CityIndex | null; cuts: GroundCut[] } | null): SoloTransport & { ready: Promise<void> } {
  const worker = new Worker(new URL('./solo-worker.ts', import.meta.url), { type: 'module', name: location.search });
  let flushed: (() => void) | undefined;
  let resumed: Resumed | undefined;
  const asked = new URLSearchParams(location.search);
  // A test or a recording never touches somebody's evening.
  const save = CAMPAIGN.includes(config.mission) && !['play', 'only', 'lab', 'seed'].some((key) => asked.has(key))
    ? (asked.has('resume') ? 'resume' : 'new') : undefined;
  const playerId = config.players[0].id;
  let snapshotListener = (_: Snapshot) => {}, eventListener = (_: SimEvent[]) => {}, resetListener = (_: Broken) => {}, skippedListener = () => {}, lostListener = () => {}, ready = false, warned = false;
  const opening = new Promise<void>((resolve, reject) => {
    worker.onerror = (e) => { console.error('Simulation failed:', e.message); if (ready) lostListener(); reject(new Error(e.message)); };
    worker.onmessage = ({ data }: MessageEvent<FromSolo>) => {
      if (data.type === 'listening') {
        try {
          worker.postMessage({ type: 'start', config, save, ground: level?.ground ?? null, tiles: level?.tiles ?? [], parked: level?.parked ?? null, trunks: level?.trunks ?? null, props: level?.props ?? null, cityIndex: level?.cityIndex ?? null, cuts: level?.cuts ?? [] } satisfies ToSolo);
        } catch (error) { reject(error); }
        return;
      }
      if (data.type === 'flushed') { flushed?.(); return; }
      if (data.type === 'saved') {
        // From here a reload, for whatever reason, goes on instead of beginning the mission again.
        if (!asked.has('resume')) { asked.set('resume', '1'); history.replaceState(null, '', `?${asked}`); }
        return;
      }
      if (data.type === 'save-error') {
        if (warned) return;
        warned = true;
        warnUnsaved();
        return;
      }
      if (data.type === 'failed') { reject(new Error(data.message)); return; }
      if (data.type === 'skipped') { skippedListener(); return; }
      if (data.type === 'ready') { ready = true; resumed = data.resumed; resolve(); return; }
      if (data.broken) resetListener(data.broken);
      snapshotListener(data.snapshot);
      if (data.events.length) eventListener(data.events);
    };
  });
  return {
    playerId, ready: opening, get resumed() { return resumed; }, latencyMs: 0,
    flush: save ? () => new Promise<void>(resolve => {
      // A lost worker must never trap somebody in the pause screen.
      const timer = setTimeout(() => { warnUnsaved(); resolve(); }, 4000);
      flushed = () => { clearTimeout(timer); flushed = undefined; resolve(); };
      worker.postMessage({ type: 'save' } satisfies ToSolo);
    }) : undefined,
    send(frame) { worker.postMessage({ type: 'input', player: playerId, frame } satisfies ToSolo); },
    again() { worker.postMessage({ type: 'again' } satisfies ToSolo); },
    onSnapshot(listener) { snapshotListener = listener; },
    onEvents(listener) { eventListener = listener; },
    onReset(listener) { resetListener = listener; },
    onSkipped(listener) { skippedListener = listener; },
    onLost(listener) { lostListener = listener; },
    close() { worker.terminate(); },
  };
}
