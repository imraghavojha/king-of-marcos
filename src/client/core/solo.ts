import type { SessionConfig, SimEvent, Snapshot, Transport } from '../../shared/types.ts';
import type { CityIndex, GroundCut } from '../../shared/city.ts';
import type { ParkedFile } from '../../shared/parked.ts';
import type { ToSolo } from './solo-worker.ts';

type FromSolo = { type: 'ready' } | { type: 'tick'; snapshot: Snapshot; events: SimEvent[]; broken?: Broken };
export type Broken = Record<number, number[]>;
export interface SoloTransport extends Transport { onReset(listener: (broken: Broken) => void): void }

/** Solo play: the simulation runs in a worker here and advances one step for every input sent. */
export async function soloTransport(config: SessionConfig, level: { ground: ArrayBufferLike | null; tiles: ArrayBufferLike[]; parked: ParkedFile | null; trunks: ArrayBufferLike | null; props: ArrayBufferLike | null; cityIndex: CityIndex | null; cuts: GroundCut[] } | null): Promise<SoloTransport> {
  const worker = new Worker(new URL('./solo-worker.ts', import.meta.url), { type: 'module', name: location.search });
  const playerId = config.players[0].id;
  let snapshotListener = (_: Snapshot) => {}, eventListener = (_: SimEvent[]) => {}, resetListener = (_: Broken) => {};
  await new Promise<void>((resolve, reject) => {
    worker.onerror = (e) => { console.error('Simulation failed:', e.message); reject(new Error(e.message)); };
    worker.onmessage = ({ data }: MessageEvent<FromSolo>) => {
      if (data.type === 'ready') { resolve(); return; }
      if (data.broken) resetListener(data.broken);
      snapshotListener(data.snapshot);
      if (data.events.length) eventListener(data.events);
    };
    worker.postMessage({ type: 'start', config, ground: level?.ground ?? null, tiles: level?.tiles ?? [], parked: level?.parked ?? null, trunks: level?.trunks ?? null, props: level?.props ?? null, cityIndex: level?.cityIndex ?? null, cuts: level?.cuts ?? [] } satisfies ToSolo);
  });
  return {
    playerId, latencyMs: 0,
    send(frame) { worker.postMessage({ type: 'input', player: playerId, frame } satisfies ToSolo); },
    onSnapshot(listener) { snapshotListener = listener; },
    onEvents(listener) { eventListener = listener; },
    onReset(listener) { resetListener = listener; },
    close() { worker.terminate(); },
  };
}
