// Does the lens come to rest? He stands still at many places near walls and looks in many directions; after four seconds nothing may move any more, for
// indoors it goes out by a metre a second at most. A lens that is still under way then goes round in a loop, which is seen as a flicker. tests/characters/still.test.ts runs it with every commit.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/still.ts --place arba|toproom|library|<mission> [--count 1200] [--at x,y,z] [--camera path/to/camera.ts]
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { ChaseCamera as Chase } from '../../../src/client/core/camera.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { levelFor } from '../../lab/level.ts';
import { PLACES } from './lens.ts';

const dt = 1 / 60;
/** Every place a mission names, for a mission without a place of its own in PLACES. */
function named(thing: unknown, out: Vec3[] = [], seen = new Set<unknown>()): Vec3[] {
  if (!thing || typeof thing !== 'object' || seen.has(thing) || ArrayBuffer.isView(thing)) return out; seen.add(thing);
  if (Array.isArray(thing) && thing.length === 3 && thing.every((v) => typeof v === 'number')) { if (Math.hypot(thing[0], thing[2]) > 5) out.push(thing as unknown as Vec3); return out; }
  for (const v of Object.values(thing)) named(v, out, seen); return out;
}
export interface Rest { tried: number; restless: number; /** Most in one picture, metres. */ worst: number; first: string }
export async function rest(name: string, count: number, at: Vec3 | null = null, Camera?: new () => Chase, seconds = 55): Promise<Rest> {
  const ChaseCamera = Camera ?? (await import('../../../src/client/core/camera.ts')).ChaseCamera, place = PLACES[name], mission = place?.mission ?? name;
  settings.fov ||= 60; const game = new Game({ mission, seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))()), { world } = game, me = game.s.players[0];
  const starts = at ? [at] : place ? [place.at.some(Boolean) ? place.at : me.position] : [me.position, ...named(game.mission)], within = at ? 0.35 : place?.within ?? 12;
  const out: Rest = { tried: 0, restless: 0, worst: 0, first: '' }, end = Date.now() + seconds * 1000; let dice = 7919; const roll = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 200000 && out.tried < count && Date.now() < end; n++) {
    const start = starts[Math.floor(roll() * starts.length)], x = start[0] + (roll() * 2 - 1) * within, z = start[2] + (roll() * 2 - 1) * within, y = world.groundHeight(x, z, start[1] + 0.6); if (!(Math.abs(y - start[1]) <= 3) || world.blocked(x, y + 0.02, z, 0.31, 1.75)) continue;
    // Only where something is near: in the open nothing can go wrong.
    if (![0, 1, 2, 3, 4, 5, 6, 7].some((k) => solidRay(world, [x, y + 1.4, z], [Math.cos(k * 0.785), 0, Math.sin(k * 0.785)], 1.2, true) < 1.2)) continue; out.tried++;
    const c = new ChaseCamera(), p = { ...structuredClone(me), position: [x, y, z], velocity: [0, 0, 0], motion: newMotion(), aiming: roll() < 0.2, stance: roll() < 0.15 ? 'crouch' : 'stand' } as PlayerState; let now: Vec3 = [0, 0, 0], was: Vec3 = now, fov = 60, wide = 60, moves = 0, quiet = 0;
    const lens = { position: { fromArray: (a: number[]) => { now = [a[0], a[1], a[2]]; } }, rotation: { set() {} }, get fov() { return fov; }, set fov(v) { fov = v; }, updateProjectionMatrix() {}, updateMatrixWorld() {} } as never; c.yaw = roll() * 6.283; c.pitch = (roll() - 0.6) * 0.7;
    for (let t = 0; t < 5; t += dt) { c.update(dt, p, p.position, world, lens); if (t > 4.2) moves = Math.max(moves, Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]), Math.abs(fov - wide) * 0.02); // Not a hair for a whole second: that is rest, and leaves time for more places.
      quiet = Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) + Math.abs(fov - wide) < 1e-6 ? quiet + dt : 0; was = now; wide = fov; if (t > 2.6 && quiet > 1) break; }
    if (moves > 0.01) { out.restless++; if (moves > out.worst) { out.worst = moves; out.first = `at ${p.position.map((v) => v.toFixed(3)).join(',')} looks ${c.yaw.toFixed(3)} tilt ${c.pitch.toFixed(3)} ${p.aiming ? 'aiming ' : ''}${p.stance}`; } }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k: string, or = '') => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1] ?? ''; }, name = opt('place', 'arba');
  const other = opt('camera') ? ((await import(pathToFileURL(opt('camera')).href)) as { ChaseCamera: new () => Chase }).ChaseCamera : undefined, r = await rest(name, +opt('count', '1200'), opt('at') ? (opt('at').split(',').map(Number) as Vec3) : null, other);
  console.log(name.padEnd(22), `${r.tried} places, restless in ${r.restless} (${((100 * r.restless) / Math.max(1, r.tried)).toFixed(2)} %), most in one picture ${(r.worst * 100).toFixed(1)} cm`, r.first);
}
