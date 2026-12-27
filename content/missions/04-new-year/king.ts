import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { RING } from './camp.ts';
import { bowl, local } from './places.ts';
import { clear, hush, please } from './crowd.ts';
import { lines } from './lines.ts';
import { tread } from '../../../src/sim/tread.ts';

// The king's box. Once in an evening somebody gets there, and then it is not a fight. See CHAMPION.md.

const SEAT: Vec3 = bowl(-46, 27, 6.4);
/** The four who stand behind him all evening. */
const HOME: [number, number][] = [[-43.6, 23.4], [-43.6, 30.6], [-47.4, 22.6], [-47.4, 31.4]];
const cue = (ctx: MissionContext, signal: string) => ctx.act({ signal });
const inBox = (p: PlayerState) => {
  const [x, y, z] = local(p.position);
  // Also whoever has only got as far as the rows under it: four pairs of hands come over the edge and pull him up.
  return p.health > 0 && x < -40.5 && x > -50 && z > 18 && z < 36 && (y > 3.4 || (y > 1.4 && x < -42 && z > 21 && z < 33));
};
const looks = (p: PlayerState) => {
  const x = SEAT[0] - p.position[0],
    z = SEAT[2] - p.position[2];
  return (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / (Math.hypot(x, z) || 1) > 0.85;
};

/** Everybody who is up there, held where they were taken. */
function hold(ctx: MissionContext, guests: PlayerState[]) {
  const { s } = host(ctx),
    c = ctx.counters,
    a = s.army,
    v = a.view,
    group = a.groups.indexOf('king');
  for (const p of guests) {
    const k = s.kit[s.players.indexOf(p)];
    if (c['held/x' + p.id] === undefined) {
      // In front of him, two metres away, and they turn his head as well.
      const at = bowl(-43.9, 27 + p.id * 0.9, 5.2);
      c['held/x' + p.id] = at[0];
      p.position = at;
      p.motion = newMotion();
      delete p.stunt;
      c['held/z' + p.id] = at[2];
      p.yaw = k.frame.yaw = Math.atan2(at[0] - SEAT[0], at[2] - SEAT[2]);
      host(ctx).events.push({ type: 'brought', player: p.id, yaw: p.yaw });
    }
    p.position = [c['held/x' + p.id], p.position[1], c['held/z' + p.id]];
    p.velocity = [0, p.velocity[1], 0];
    // Both arms. He can look, and he can try.
    k.cooldown = Math.max(k.cooldown, 4);
    const guard = guardOf(host(ctx), p);
    guard.strike = guard.shot = Math.max(guard.strike, ctx.tick + 45);
  }
  let n = 0;
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== group || a.hp[i] <= 0) continue;
    const p = guests[n % guests.length],
      // One on each arm, two more a step behind them. Nobody between him and the king, and nobody behind his back.
      [turn, far] = ([[1.45, 0.85], [-1.45, 0.85], [1.9, 1.75], [-1.9, 1.75]] as const)[n++ % 4],
      side = Math.atan2(SEAT[2] - p.position[2], SEAT[0] - p.position[0]) + turn,
      x = p.position[0] + Math.cos(side) * far,
      z = p.position[2] + Math.sin(side) * far,
      d = Math.hypot(x - v.x[i], z - v.z[i]);
    a.passive[i] = 1;
    a.wind[i] = 0;
    if (d > 0.12) {
      [v.x[i], v.z[i]] = tread(host(ctx), { key: 'man' + v.id[i], at: [v.x[i], v.y[i], v.z[i]], man: i }, [x, p.position[1], z], 0.11);
      v.anim[i] = anim.walk;
    } else v.anim[i] = anim.brace;
    v.yaw[i] = Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2]);
  }
}
/** Over the front of the box, and the grass is four metres down. He wakes up in the ring. */
function toss(ctx: MissionContext, guests: PlayerState[]) {
  const c = ctx.counters,
    g = host(ctx);
  for (const p of guests) {
    p.position = clear(ctx, RING.x - 7, 25 + p.id * 1.6);
    p.velocity = [0, 0, 0];
    p.motion = newMotion();
    p.stance = 'crouch';
    p.health = Math.max(40, p.health - 12);
    p.yaw = Math.atan2(p.position[0] - SEAT[0], p.position[2] - SEAT[2]);
    g.s.kit[g.s.players.indexOf(p)].frame.yaw = p.yaw;
    g.events.push({ type: 'brought', player: p.id, yaw: p.yaw });
    delete c['held/x' + p.id];
    delete c['held/z' + p.id];
    // They have all seen it, and for a moment nobody down here knows what to do.
    guardOf(g, p).strike = guardOf(g, p).shot = ctx.tick + 75;
  }
  const a = g.s.army,
    group = a.groups.indexOf('king');
  let n = 0;
  for (let i = 0; i < a.view.count; i++) {
    if (a.group[i] !== group || a.hp[i] <= 0) continue;
    const at = bowl(...HOME[n++ % 4], 5.1);
    a.view.x[i] = at[0];
    a.view.z[i] = at[2];
    a.view.yaw[i] = a.view.yaw[i];
    a.view.anim[i] = anim.brace;
  }
  delete g.world.course!.state.gaze;
  cue(ctx, 'moment/thrown');
}

/** Runs every tick until the evening breaks. */
export function audience(ctx: MissionContext) {
  const c = ctx.counters,
    { s } = host(ctx);
  if (c['king/gone'] !== undefined || c.broken !== undefined) return;
  const guests = s.players.filter(inBox);
  if (c['king/met'] === undefined) {
    if (!guests.length) return;
    mark(ctx, 'king/met');
    hush(ctx, 16);
    cue(ctx, 'king/guests');
  }
  if (!guests.length) return;
  hold(ctx, guests);
  if (c['king/thrown'] !== undefined) {
    // They know him by now. No questions.
    c['king/again'] ??= ctx.tick;
    if (since(ctx, 'king/again') < 2.2) return;
    delete c['king/again'];
    toss(ctx, guests);
    please(ctx, 'trespass');
    return;
  }
  const t = since(ctx, 'king/met');
  if (t > 0.6 && guests.length === s.players.length && mark(ctx, 'king/gaze')) ctx.act({ gaze: { at: SEAT, pull: 0.9, wider: -14, back: -0.4 } });
  if (t > 5 && mark(ctx, 'king/asks')) {
    cue(ctx, 'king/asks');
    ctx.act(lines.eaten);
  }
  const tries = guests.some((p) => s.kit[s.players.indexOf(p)].frame.buttons & (Button.fire | Button.melee | Button.throwItem));
  c['king/tries'] = tries ? (c['king/tries'] ?? 0) + 1 : 0;
  c['king/looked'] = (c['king/looked'] ?? 0) + (t > 7 && guests.some(looks) ? 1 : 0);
  const struck = t > 1.5 && c['king/tries'] >= 9;
  if (!struck && !(t > 13 && c['king/looked'] > 90) && t < 19) return;
  mark(ctx, 'king/thrown');
  c['king/struck'] = struck ? 1 : 0;
  cue(ctx, struck ? 'king/struck' : 'king/nods');
  if (struck) c['ch/now'] = 1;
  hush(ctx, 0);
  toss(ctx, guests);
  please(ctx, 'insult', 0.4);
  for (let k = 0; k < 7; k++) c['up/' + k] = ctx.tick + 210;
}

/**
 * He comes down himself, with the bread in his own hand. It takes half a minute and
 * nobody has told him to. True when it is over, or was never going to happen.
 */
export const DOWN = 30;
/** Seconds from his chair to the middle of the ring: along the box, down its ladder and over the grass, every step of it. src/client/stage/missions/04.ts walks him. */
export const WALKS = 24;
/** He gets up as soon as it is decided, while the other one still kneels or is being led away. */
export function comes(ctx: MissionContext): boolean {
  const c = ctx.counters;
  if (c['king/thrown'] === undefined || c['king/struck'] || c['king/gone'] !== undefined) return false;
  if ((c.spared ?? c.left ?? c['champion/dead']) !== undefined && mark(ctx, 'king/down')) {
    cue(ctx, 'king/down');
    hush(ctx, DOWN);
  }
  return true;
}
export function descends(ctx: MissionContext): boolean {
  if (!comes(ctx)) return true;
  if (mark(ctx, 'king/down')) {
    cue(ctx, 'king/down');
    hush(ctx, DOWN);
  }
  const t = since(ctx, 'king/down');
  if (t > WALKS + 0.5 && mark(ctx, 'said/bread')) {
    ctx.act(lines.bread);
    ctx.act({ reward: 'heal', at: clear(ctx, 7, 28) });
  }
  if (t < DOWN) return false;
  mark(ctx, 'king/gone');
  return true;
}
