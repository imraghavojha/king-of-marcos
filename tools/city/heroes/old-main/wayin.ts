// The two houses of the Quad without a door, played with the game's own movement and guns: break the glass, climb in, walk to the middle of the room.
//   node --experimental-strip-types --no-warnings tools/city/heroes/old-main/wayin.ts     (needs a staged game in assets/built)
import { readFileSync } from 'node:fs';
import { cutGround, INDEX_PATH, loadCityTile, tilePath, tilesNear } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { Button, type Vec3 } from '../../../../src/shared/types.ts';
import { Game } from '../../../../src/sim/index.ts';

const bytes = (path: string) => { const b = readFileSync(`assets/built/${path}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`assets/built/${INDEX_PATH}`, 'utf8')), ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, index.cuts ?? []);
let bad = 0; const want = (what: string, ok: boolean, note = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, note); };

/** A game with the houses round one hero, a player in it, and how to steer that player in the building's axes. */
function play(slug: string) {
  const { origin: o, yaw } = JSON.parse(readFileSync(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8')) as { origin: Vec3; yaw: number }, C = Math.cos(yaw), S = Math.sin(yaw);
  const world = ([x, y, z]: Vec3): Vec3 => [o[0] + x * C - y * S, o[1] + z, o[2] - x * S - y * C];
  const g = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings: tilesNear(index, o[0], o[2], 90).flatMap((t) => loadCityTile(bytes(tilePath(t))).buildings) });
  const p = g.s.players[0]; let seq = 0;
  const at = (): Vec3 => { const x = p.position[0] - o[0], z = p.position[2] - o[2]; return [x * C - z * S, -(x * S + z * C), p.position[1] - o[1]].map((n) => +n.toFixed(2)) as Vec3; };
  const go = (to: Vec3, ticks: number, buttons = 0, ahead = 1, pitch = 0) => { for (let i = 0; i < ticks; i++) { const t = world(to), dx = t[0] - p.position[0], dz = t[2] - p.position[2]; g.input(0, { seq: seq++, moveX: 0, moveY: Math.hypot(dx, dz) > 0.2 ? ahead : 0, buttons: i % 8 < 4 ? buttons : 0, yaw: Math.atan2(-dx, -dz), pitch, weaponSlot: 0 }); g.tick(); p.health = 100; p.ammo = Math.max(p.ammo, 8); } };
  return { p, at, go, world, g };
}

/** From `out`, shoot at `glass`, then walk the points. x west, y south, z up, in the building's axes. */
function enter(slug: string, name: string, out: Vec3, glass: Vec3, path: Vec3[]) {
  const { p, at, go, world, g } = play(slug);
  const w = world(out); p.position = [w[0], g.world.groundHeight(w[0], w[2], w[1] + 3), w[2]]; p.velocity = [0, 0, 0]; go(out, 20);
  const past = (q: Vec3) => { const a = at(), k = Math.abs(glass[0] - out[0]) > Math.abs(glass[1] - out[1]) ? 0 : 1; return Math.sign(q[k] - glass[k]) === Math.sign(a[k] - glass[k]) && Math.abs(a[k] - glass[k]) > 0.4; };
  const start = at(); go(path[0], 60, Button.jump); want(`${name}: shut while the glass is whole`, !past(path[0]), at().join(' ')); p.position = world(start); p.velocity = [0, 0, 0]; go(out, 10);
  const eye = at()[2] + 1.6;
  for (const h of [glass[2], glass[2] - 0.6, glass[2] + 0.6, glass[2] - 1.0]) for (const side of [-0.5, 0, 0.5]) { const k = Math.abs(glass[0] - out[0]) > Math.abs(glass[1] - out[1]) ? 1 : 0, aim = [...glass] as Vec3; aim[k] += side; go(aim, 40, Button.fire, 0, Math.atan2(h - eye, Math.hypot(glass[0] - out[0], glass[1] - out[1]))); }
  for (const q of path) go(q, 130, q === path[0] ? Button.jump : 0);
  const e = path[path.length - 1], a = at(); want(`${name}: in through the broken glass, to ${e.join(' ')}`, Math.hypot(a[0] - e[0], a[1] - e[1]) < 0.6 && Math.abs(a[2] - e[2]) < 0.2, a.join(' '));
}
type Step = [what: 'walk' | 'jump' | 'shoot' | 'shut', to: Vec3];
/** Walks from point to point and wants to stand on each, at its height. `shut`: this point can not be reached yet. `shoot`: at this spot of a wall or window. */
function climb(slug: string, name: string, from: Vec3, steps: Step[]) {
  const { p, at, go, world } = play(slug); p.position = world(from); p.velocity = [0, 0, 0]; go(from, 20); let wrong = '';
  for (const [what, to] of steps) {
    const a = at();
    if (what === 'shoot') for (const h of [0, -0.6, 0.6, -1.0]) for (const side of [-0.5, 0, 0.5]) { const k = Math.abs(to[0] - a[0]) > Math.abs(to[1] - a[1]) ? 1 : 0, aim = [...to] as Vec3; aim[k] += side; go(aim, 40, Button.fire, 0, Math.atan2(to[2] + h - a[2] - 1.6, Math.hypot(to[0] - a[0], to[1] - a[1]))); }
    else { go(to, what === 'jump' ? 130 : 200, what === 'jump' ? Button.jump : 0); if (what === 'jump') go(to, 40); const e = at(), there = Math.hypot(e[0] - to[0], e[1] - to[1]) < 0.5 && Math.abs(e[2] - to[2]) < 0.3; if (there === (what === 'shut')) { wrong = `${what} ${to.join(' ')}: stands at ${e.join(' ')}`; break; } }
  }
  want(`${name}, ${steps.length} steps`, !wrong, wrong || at().join(' '));
}
enter('quad-lampasas', 'Lampasas, middle arch', [4.0, -18.5, 5.2], [4.0, -14.8, 6.5], [[4.0, -13.6, 5.2], [3.95, -11.0, 5.2]]);
enter('quad-lampasas', 'Lampasas, from the bears to the west part', [-5.6, -3.3, 5.2], [-8.2, -3.3, 6.5], [[-9.4, -3.3, 5.2], [-11.8, -3.6, 5.2]]);
enter('quad-lampasas', 'Lampasas, between the shelves', [0.8, -18.5, 5.2], [0.8, -14.8, 6.5], [[0.8, -13.6, 5.2], [3.95, -12.9, 5.2], [3.95, -11.3, 5.2], [8.28, -11.32, 5.2], [8.28, -9.6, 5.2]]);
enter('quad-trauth-huffman', 'Trauth-Huffman, the long exam', [21.5, -14.2, 1.7], [26.7, -14.2, 2.8], [[27.9, -14.3, 1.96], [29.8, -14.4, 1], [31.7, -14.4, 0.6]]);
enter('quad-trauth-huffman', 'Trauth-Huffman, advising', [15.2, -3.6, 1.5], [10.0, -3.6, 2.6], [[8.6, -3.4, 1.22], [5.2, -2.6, 0.6], [3.0, -2.6, 0.6]]);
enter('quad-trauth-huffman', 'Trauth-Huffman, from the drill hall over the arch', [30.5, 8.0, 14.8], [26.7, 8.0, 16.8], [[25.8, 7.6, 15.7], [24.6, 5.6, 15.7], [20.6, 5.7, 15.7], [18.9, 4.4, 15.7]]);
enter('quad-trauth-huffman', 'Trauth-Huffman, from the mess over the arch', [7.0, 4.25, 14.8], [10.0, 4.25, 16.8], [[11.2, 4.3, 15.7], [11.0, 6.4, 15.7]]);
// The two stairs, up and down, and the drywall at the head of the second one.
climb('quad-lampasas', 'Lampasas, the stair', [6.0, -6.6, 5.2], [['walk', [6.0, -4.0, 5.2]], ['walk', [5.8, 3.4, 5.2]], ['walk', [5.8, 6.0, 5.2]], ['walk', [7.2, 6.4, 5.2]], ['walk', [7.24, 12.9, 1.6]], ['walk', [5.8, 12.9, 1.6]], ['walk', [5.8, 5.6, 1.6]], ['walk', [5.8, 1.6, 1.6]],
  ['walk', [5.8, 5.6, 1.6]], ['walk', [5.8, 12.9, 1.6]], ['walk', [7.24, 12.9, 1.6]], ['walk', [7.2, 6.4, 5.2]], ['walk', [5.8, 6.0, 5.2]], ['walk', [5.8, 3.4, 5.2]]]);
const storey = (z0: number, z1: number): Step[] => [['walk', [39.28, -2.4, z0]], ['walk', [39.28, -7.3, (z0 + z1) / 2]], ['walk', [40.92, -7.3, (z0 + z1) / 2]], ['walk', [40.92, -2.0, z1]]], back = (l: Step[]) => [...l].reverse();
const up = [...storey(0.6, 5.4), ...storey(5.4, 10.0), ...storey(10.0, 14.8)];
climb('quad-trauth-huffman', 'Trauth-Huffman, the stair up and down', [34.0, -1.5, 0.6], [['walk', [37.6, -1.5, 0.6]], ...up, ...back(up), ['walk', [37.6, -1.5, 0.6]]]);
climb('quad-trauth-huffman', 'Trauth-Huffman, from the waiting hall to the bunks over the arch', [37.6, -1.5, 0.6], [...up, ['walk', [38.6, -1.7, 14.8]], ['shut', [35.0, -1.7, 14.8]], ['walk', [38.6, -1.7, 14.8]], ['shoot', [36.3, -1.7, 16.0]], ['walk', [35.0, -1.7, 14.8]], ['walk', [32.0, 2.0, 14.8]], ['walk', [30.5, 8.0, 14.8]], ['shoot', [26.7, 8.0, 16.8]], ['jump', [25.8, 7.6, 15.7]], ['walk', [24.6, 5.6, 15.7]], ['walk', [20.6, 5.7, 15.7]], ['walk', [18.9, 4.4, 15.7]]]);
// Two more are ready and wait for one floor piece each (`asked` in cut.json). They are played as soon as the piece is allowed.
const may = (slug: string, piece: string) => piece in (JSON.parse(readFileSync(new URL(`../${slug}/cut.json`, import.meta.url), 'utf8')) as { panels: Record<string, unknown> }).panels;
if (may('quad-lampasas', 'A.f3.8')) climb('quad-lampasas', 'Lampasas, up to the portraits and down', [6.6, -5.9, 5.2], [['walk', [6.7, -7.5, 5.2]], ['walk', [-0.6, -7.6, 9.3]], ['walk', [-0.6, -6.1, 9.3]], ['walk', [4.5, -6.2, 9.3]], ['walk', [-0.6, -6.1, 9.3]], ['walk', [-0.6, -7.6, 9.3]], ['walk', [6.7, -7.6, 5.2]]]);
if (may('quad-trauth-huffman', 'U.f1.4')) climb('quad-trauth-huffman', 'Trauth-Huffman, from the bunks to the count and back', [11.1, 5.4, 15.7], [['walk', [11.1, 3.25, 15.7]], ['walk', [12.5, 3.25, 15.7]], ['walk', [12.5, 9.5, 12.2]], ['walk', [15.0, 8.4, 12.2]], ['walk', [18.4, 7.8, 12.2]], ['walk', [15.0, 8.4, 12.2]], ['walk', [12.5, 9.5, 12.2]], ['walk', [12.5, 3.25, 15.7]]]);
process.exitCode = bad ? 1 : 0;
