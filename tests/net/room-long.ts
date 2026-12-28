// Does a room keep more and more while one mission goes on? One real room, two players who stand there, and every ten seconds what is left after cleaning.
//   node --expose-gc --experimental-strip-types --no-warnings tests/net/room-long.ts <number> [seconds] [die]
// `die`: every eight seconds all of them die and begin again at the checkpoint.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadGame, hosted } from '../../server/host-sim.ts';
import { Room } from '../../server/room.ts';
import { PROTOCOL } from '../../src/shared/codec.ts';
import type { Game } from '../../src/sim/index.ts';
import { hurt } from '../../src/sim/combat.ts';
let restores = 0; const dies = process.argv[4] === 'die';
let time = 0, game!: Game; const gc = (globalThis as unknown as { gc(): void }).gc, mb = (v: number) => Math.round(v / 1048576), real = performance.now();
const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[+(process.argv[2] ?? 16) - 1], createSim: async (c) => hosted((game = await loadGame(c))), now: () => time, out: { send() {}, close() {} } }) as any;
for (const id of [1, 2]) await room.join(id, { t: 'hello', protocol: PROTOCOL, action: 'join' });
for (let k = 0; k <= +(process.argv[3] ?? 60) * 30; k++) {
  time += 33.4; for (const s of room.slots) if (s) s.heardAt = time; for (const p of game.s.players) if (dies && k % 240 === 200) hurt(game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]); else if (!dies) p.health = 100;
  room.step(); if (game.events.some((e) => e.type === 'mission' && e.phase === 'restore')) restores++;
  if (k % 300) continue;
  const before = process.memoryUsage(); gc(); gc(); const m = process.memoryUsage();
  console.log(`${k / 30} s: heap ${mb(m.heapUsed)} (before cleaning ${mb(before.heapUsed)}) buffers ${mb(m.arrayBuffers)} rss ${mb(m.rss)}, enemies ${game.s.army.view.count}, state ${mb(JSON.stringify(game.s).length)}, ${Math.round((performance.now() - real) / 1000)} s here${dies ? `, ${restores} times back` : ''}`);
}
process.exit(0);
