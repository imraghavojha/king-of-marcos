import { parentPort, workerData } from 'node:worker_threads';
import type { Campaign } from '../content/missions/campaign.ts';
import { CLOSE_REFUSED, type Hello } from '../src/client/core/net-protocol.ts';
import { journal } from './friends-save.ts';
import { outlive } from './outlive.ts';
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
  | { k: 'building'; mission: string }
  | { k: 'built' }
  | { k: 'end' };
export interface RoomData { saveDir?: string; build?: string; code: string; mission: string; difficulty?: 'easy' | 'regular' | 'hard'; campaign?: Campaign; missions: string[]; sim: string }

outlive();
const port = parentPort!, setup = workerData as RoomData;
const post = (message: FromRoom) => port.postMessage(message);
const { createHostedSim } = (await import(setup.sim)) as { createHostedSim: SimFactory };
// Whoever listens has to know why nothing comes from here for a while (Patience in outlive.ts).
const build: SimFactory = async (config) => { post({ k: 'building', mission: config.mission }); try { return await createHostedSim(config); } finally { post({ k: 'built' }); } };
const room = new Room({
  journal: setup.saveDir ? journal(setup.saveDir) : undefined,
  build: setup.build, code: setup.code, mission: setup.mission, difficulty: setup.difficulty, campaign: setup.campaign, missions: new Set(setup.missions), createSim: build,
  out: { send: (connection, data) => post({ k: 'send', connection, data }), close: (connection, code, reason) => post({ k: 'close', connection, code, reason }) },
});

// A mistake over one message or one guest is his alone.
const said = (error: unknown) => console.error(`room ${setup.code}: a message failed, it goes on:`, error);
port.on('message', (m: ToRoom) => {
  if (m.k === 'data') { try { room.message(m.connection, m.data); } catch (error) { said(error); } }
  else if (m.k === 'join') room.join(m.connection, m.hello).catch((error) => { said(error); post({ k: 'close', connection: m.connection, code: CLOSE_REFUSED, reason: 'server-error' }); room.drop(m.connection); });
  else if (m.k === 'drop') { try { room.drop(m.connection); } catch (error) { said(error); } }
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
