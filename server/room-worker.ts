import { parentPort, workerData } from 'node:worker_threads';
import type { Campaign } from '../content/missions/campaign.ts';
import type { Hello } from '../src/client/core/net-protocol.ts';
import { journal } from './friends-save.ts';
import { Room, type RoomStats } from './room.ts';
import type { SimFactory } from './sim-contract.ts';

/** Each room has its own thread, so one busy or broken battle cannot slow or stop another. */
export type ToRoom =
  | { k: 'join'; connection: number; hello: Hello }
  | { k: 'data'; connection: number; data: string | Uint8Array }
  | { k: 'drop'; connection: number }
  | { k: 'close' };
export type FromRoom =
  | { k: 'send'; connection: number; data: string | Uint8Array }
  | { k: 'close'; connection: number; code: number; reason: string }
  | { k: 'stats'; stats: RoomStats; memoryMb: number }
  | { k: 'end' };
export interface RoomData { saveDir?: string; code: string; mission: string; difficulty?: 'easy' | 'regular' | 'hard'; campaign?: Campaign; missions: string[]; sim: string }

const port = parentPort!, setup = workerData as RoomData;
const post = (message: FromRoom) => port.postMessage(message);
const { createHostedSim } = (await import(setup.sim)) as { createHostedSim: SimFactory };
const room = new Room({
  journal: setup.saveDir ? journal(setup.saveDir) : undefined,
  code: setup.code, mission: setup.mission, difficulty: setup.difficulty, campaign: setup.campaign, missions: new Set(setup.missions), createSim: createHostedSim,
  out: { send: (connection, data) => post({ k: 'send', connection, data }), close: (connection, code, reason) => post({ k: 'close', connection, code, reason }) },
});

port.on('message', (m: ToRoom) => {
  if (m.k === 'data') room.message(m.connection, m.data);
  else if (m.k === 'join') void room.join(m.connection, m.hello);
  else if (m.k === 'drop') room.drop(m.connection);
  else { room.close('room-closed'); end(); }
});
const end = () => { post({ k: 'end' }); port.close(); clearTimeout(timer); };

let nextStats = performance.now() + 5000, timer: NodeJS.Timeout;
const loop = () => {
  const next = room.run(), now = performance.now();
  if (room.closed) { end(); return; }
  if (now >= nextStats) {
    nextStats = now + 5000;
    const { heapUsed, external } = process.memoryUsage();
    post({ k: 'stats', stats: room.stats(), memoryMb: (heapUsed + external) / 1048576 });
    if (room.expired || room.closed) { end(); return; }
  }
  timer = setTimeout(loop, Math.max(0, next - performance.now()));
};
loop();
