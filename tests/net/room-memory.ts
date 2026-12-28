// Does a room keep what a mission needed after the next has begun? Two seconds of every mission in one real room, and what is left after cleaning.
//   node --expose-gc --experimental-strip-types --no-warnings tests/net/room-memory.ts
import { CAMPAIGN } from '../../content/missions/index.ts';
import { createHostedSim } from '../../server/host-sim.ts';
import { Room } from '../../server/room.ts';
import { PROTOCOL } from '../../src/shared/codec.ts';
let time = 0; const gc = (globalThis as unknown as { gc(): void }).gc;
const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[0], createSim: createHostedSim, now: () => time, out: { send() {}, close() {} } }) as any;
await room.join(1, { t: 'hello', protocol: PROTOCOL, action: 'join' }); await room.join(2, { t: 'hello', protocol: PROTOCOL, action: 'join' });
let first = true;
for (const id of [...CAMPAIGN, ...CAMPAIGN.slice(0, 2)]) {
  if (!first) { room.mission = id; await room.start(); }
  for (let k = 0; k < 60; k++) { time += 33.4; for (const s of room.slots) if (s) s.heardAt = time; room.step(); }
  const before = process.memoryUsage(); gc(); await new Promise((r) => setTimeout(r, 30)); gc(); const m = process.memoryUsage(), mb = (v: number) => Math.round(v / 1048576);
  first = false; console.log(`${id} heap ${mb(m.heapUsed)} external ${mb(m.external)} (before cleaning ${mb(before.heapUsed)}) rss ${mb(m.rss)}`);
}
process.exit(0);
