// What clear.ts costs in a full fight: 220 men within 25 m of the lens, in a real level with its walls and cars. Milliseconds for one picture.
// node --experimental-strip-types --no-warnings tools/characters/contact/cost.ts [mission]
import { Clearing } from '../../../src/client/characters/army/clear.ts';
import { CLEAR, COMMAND_WORDS } from '../../../src/client/characters/army/compute.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Clear } from '../../../src/client/characters/players/clear.ts';
import { Session } from '../../../src/lab/session.ts';
import { levelFor } from '../../lab/level.ts';

const mission = process.argv[2] ?? '16-first-day', { game } = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], difficulty: 'regular' } as never, (await levelFor(mission))()), [x, , z] = game.s.players[0].position, HELD = ['spear', 'sword', 'halberd', 'crossbow'], N = 220;
const men = Array.from({ length: N }, (_, i) => { const a = i * 2.39996, r = 1 + 22 * Math.sqrt(i / N), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; return { id: i, alive: true, speed: 1.5, distance: r, aside: false, position: [X, game.world.groundHeight(X, Z), Z], seatX: 0, seatY: 0, seatZ: 0, yaw: a, outfit: { look: { held: HELD[i & 3], shield: i & 1 ? 'heater' : 'none', height: 1 } } } as unknown as Man; });
const ctx = { level: { world: game.world }, snapshot: { vehicles: game.s.vehicles }, params: new URLSearchParams() } as unknown as ClientContext, all = new Clearing(), words = new Uint32Array(N * COMMAND_WORDS), f = new Float32Array(words.buffer), four = Array.from({ length: 4 }, () => new Clear()), times: number[][] = [[], []];
for (let k = 0; k < 900; k++) {
  let t = performance.now(); all.begin(); for (const m of men) all.add(m); men.forEach((m, i) => { const o = i * COMMAND_WORDS; f[o + 3] = m.yaw; all.write(words, o + 35, o + CLEAR, m, ctx, 1 / 60, false, true); }); times[0].push(performance.now() - t);
  t = performance.now(); four.forEach((c, i) => { const p = men[i * 9].position; const hand = [p[0] + 0.1, p[1] + 1.2, p[2] - 0.2], muzzle = [Math.sin(k / 40 + i), 0, Math.cos(k / 40 + i)], near = [men[1].position]; c.step(1 / 60, game.world, p, hand, muzzle, 0.7, false, false, true, game.s.vehicles, near); /* The worst: every gun is up and looks for room. */ c.lean(1 / 60, game.world, hand, muzzle, 0.7, 1, game.s.vehicles, near); }); times[1].push(performance.now() - t);
}
for (const [n, l] of [['220 soldiers', times[0]], ['four players', times[1]]] as const) { const s = l.slice(300).sort((a, b) => a - b); console.log(`${mission} ${n}: middle ${s[s.length >> 1].toFixed(3)} ms, one in twenty ${s[(s.length * 0.95) | 0].toFixed(3)} ms`); }
