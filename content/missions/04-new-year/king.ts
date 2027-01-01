import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { anim } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bowl, local } from './places.ts';
import { clear, hush, please } from './crowd.ts';
import { lines } from './lines.ts';

// The king's box. Once in an evening somebody gets there, and then it is not a fight. See CHAMPION.md.

const SEAT: Vec3 = bowl(-46, 27, 6.4);
/** The four who stand behind him all evening. */
const HOME: [number, number][] = [[-43.6, 23.4], [-43.6, 30.6], [-47.4, 22.6], [-47.4, 31.4]];
const cue = (ctx: MissionContext, signal: string) => ctx.act({ signal });
const inBox = (p: PlayerState) => {
  const [x, y, z] = local(p.position);
  return p.health > 0 && x < -42 && x > -49 && z > 21 && z < 33 && y > 4.9 && y < 6;
};
const looks = (p: PlayerState) => {
  const x = SEAT[0] - p.position[0],
    z = SEAT[2] - p.position[2];
  return (-x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / (Math.hypot(x, z) || 1) > 0.85;
};

/** The guards close ranks around the chair. Guests remain free to walk away. */
function guards(ctx: MissionContext, guests: PlayerState[]) {
  const g = host(ctx), a = g.s.army, v = a.view, group = a.groups.indexOf('king');
  for (const p of guests) {
    const guard = guardOf(g, p);
    guard.strike = guard.shot = ctx.tick + 45;
  }
  let n = 0;
  for (let i = 0; i < v.count; i++) {
    if (a.group[i] !== group || a.hp[i] <= 0) continue;
    const post = n++ % HOME.length, p = guests.length ? guests[post % guests.length] : undefined;
    const at = guests.length ? bowl(post < 2 ? -44.5 : -47.4, 27 + (post % 2 ? 1 : -1) * 1.65) : bowl(...HOME[post]);
    const dx = at[0] - v.x[i], dz = at[2] - v.z[i], d = Math.hypot(dx, dz);
    if (d > 0.08) {
      const step = Math.min(1, 1.5 / (30 * d));
      v.x[i] += dx * step;
      v.z[i] += dz * step;
    }
    v.anim[i] = d > 0.08 ? anim.walk : anim.brace;
    const towards = p?.position ?? SEAT;
    const angle = Math.atan2(v.x[i] - towards[0], v.z[i] - towards[2]) - v.yaw[i];
    v.yaw[i] += Math.max(-0.12, Math.min(0.12, Math.atan2(Math.sin(angle), Math.cos(angle))));
  }
}

export function releaseGaze(ctx: MissionContext) {
  if (ctx.counters['king/gaze'] === undefined) return;
  ctx.act({ gaze: null });
  delete ctx.counters['king/gaze'];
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
  const ended = c['king/answered'] !== undefined;
  guards(ctx, ended ? [] : guests);
  if (ended) return;
  if (!guests.length) {
    releaseGaze(ctx);
    delete c['king/met'];
    hush(ctx, 0);
    return;
  }
  const t = since(ctx, 'king/met');
  if (t > 0.6 && guests.length === s.players.length && mark(ctx, 'king/gaze')) ctx.act({ gaze: { at: SEAT, pull: 0.28, wider: 0, back: 0 } });
  if (t > 5 && mark(ctx, 'king/asks')) {
    cue(ctx, 'king/asks');
    ctx.act(lines.eaten);
  }
  const tries = guests.some((p) => s.kit[s.players.indexOf(p)].frame.buttons & (Button.fire | Button.melee | Button.throwItem));
  c['king/tries'] = tries ? (c['king/tries'] ?? 0) + 1 : 0;
  c['king/looked'] = (c['king/looked'] ?? 0) + (t > 7 && guests.some(looks) ? 1 : 0);
  const struck = t > 1.5 && c['king/tries'] >= 9;
  if (!struck && !(t > 13 && c['king/looked'] > 90) && t < 19) return;
  mark(ctx, 'king/answered');
  c['king/struck'] = struck ? 1 : 0;
  cue(ctx, struck ? 'king/struck' : 'king/nods');
  if (struck) c['ch/now'] = 1;
  hush(ctx, 0);
  releaseGaze(ctx);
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
  if (c['king/answered'] === undefined || c['king/struck'] || c['king/gone'] !== undefined) return false;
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
