import type { Vec3 } from '../../../shared/types.ts';
import { bossLook, lookOf } from '../../../shared/look.ts';
import { UNITS } from '../../../shared/constants.ts';
import { bowl, local } from '../../../../content/missions/04-new-year/places.ts';
import { GATES } from '../../../../content/missions/04-new-year/camp.ts';
import { round } from '../../../../content/missions/04-new-year/riders.ts';
import type { ClientContext } from '../../core/context.ts';
import { stageHorse } from '../../characters/army/index.ts';
import type { Frame } from '../score.ts';

// The Champion has come off his horse. She used to be gone in the same picture. Now she stumbles on, finds her feet, canters round the
// ring and out by the south gate, and stands there, on the side away from the tackling sleds. She is only drawn: nothing in the simulation asks for her.

const ID = 300, STEP = 1 / 30, /** Metres a second when he comes off, at a canter, and radians a second. */ LOSES = 3.2, RUNS = 7, TURNS = 1.9;
export interface Stride { x: number; z: number; yaw: number; speed: number }
const south = GATES.find((g) => g.name === 'south')!;
const paths = new Map<string, Stride[]>();
/** Where she is, thirty times a second, from the place where he fell and the way she looked. The last one is where she stays. */
export function bolt(from: Vec3, ahead: Vec3): Stride[] {
  const key = [...from, ...ahead].map((n) => n.toFixed(2)).join();
  let path = paths.get(key);
  if (path) return path;
  path = [];
  const inside = [south.x, south.z - 7], door = [south.x, south.z + 3], stays = [south.x - 5.5, south.z + 11], legs = [inside, door, stays];
  let [x, , z] = from, yaw = Math.atan2(from[0] - ahead[0], from[2] - ahead[2]), speed = LOSES, leg = 0;
  for (let k = 0; k < 40 * 30; k++) {
    path.push({ x, z, yaw, speed });
    const [X, , Z] = local([x, 0, z]), goal = legs[leg], left = Math.hypot(goal[0] - X, goal[1] - Z);
    if (left < (leg === 2 ? 0.5 : 2)) { if (++leg === 3) break; continue; }
    // Round the wreck and the stakes that stand in there, like anybody who rides.
    const [tx, tz] = leg ? goal : round(X, Z, goal[0], goal[1]), to = bowl(tx, tz), turn = Math.atan2(x - to[0], z - to[2]) - yaw, off = Math.atan2(Math.sin(turn), Math.cos(turn));
    yaw += Math.max(-TURNS, Math.min(TURNS, off * 4)) * STEP;
    const wish = k < 18 ? 2 : Math.min(RUNS, leg === 2 ? 0.8 + left * 0.9 : 99) * Math.max(0.3, Math.cos(Math.min(1.4, Math.abs(off))));
    speed += Math.max(-9 * STEP, Math.min(5 * STEP, wish - speed));
    x -= Math.sin(yaw) * speed * STEP;
    z -= Math.cos(yaw) * speed * STEP;
  }
  path.push({ ...path[path.length - 1], speed: 0 });
  if (paths.size > 8) paths.clear();
  paths.set(key, path);
  return path;
}
export function freed(f: Frame, ctx: ClientContext) {
  if (!f.has('champion/foot') || !f.is('The bowl', 'The tower')) return stageHorse(ctx, ID, null);
  const from = f.at('freed'), path = bolt(from, f.at('freedTo')), t = f.age('champion/foot') / STEP, k = Math.min(path.length - 1, Math.floor(t)), a = path[k], b = path[Math.min(path.length - 1, k + 1)], s = Math.min(1, t - k),
    x = a.x + (b.x - a.x) * s, z = a.z + (b.z - a.z) * s;
  const { barding, coat } = lookOf(UNITS.indexOf('boss'), bossLook(2, 'champion', false)).mount ?? {};
  stageHorse(ctx, ID, { position: [x, ctx.level?.world.groundHeight(x, z, from[1] + 0.8) ?? from[1], z], yaw: a.yaw + (b.yaw - a.yaw) * s, speed: a.speed, graze: a.speed ? 0 : 0.15, barding, coat });
}
