import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { LAKE, RISE, RIVER } from './basin.ts';
import { height, keep, put, slot } from './lake.ts';
import { crew } from './lakeside.ts';
import { afloat, CLING, COUNTER, crewOf, EACH, EDGE, facing, queue, QUEUE, vests, type Is } from './shallows.ts';

/**
 * Three small situations at the edge of the lake, docs/LIFE.md. They need nobody and are in nobody's way.
 *
 * One man has learned to swim this evening, and saves three from water that they could stand in. Five have come to the counter
 * of the hire shed for a tube, and stand in line for it. Two sit back to back in one kayak.
 *
 * shallows.ts says where they are in each second. This says when it begins, and what a player can do about it.
 */
type C = MissionContext;
type P = readonly [x: number, z: number];
const cue = (signal: string): Action => ({ signal });

/** The first man of each, counted among those of the edge. */
const FIRST = { vests: 0, queue: 4, kayak: 4 + QUEUE };

export function edge(c: C) {
  if (since(c, 'lake/men') < 0 && c.counters['lake/men'] === undefined) return;
  const g = host(c), a = g.s.army, v = a.view, on = height(c) > RISE * 0.9, water = RIVER + height(c), all = g.s.players.filter((p) => p.health > 0);
  const near = ([x, z]: P, d: number) => all.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < d);
  const starts = (id: string, at: P, d: number, late: number) => { if (on && (near(at, d) || since(c, 'lake/at') > late) && mark(c, id)) c.act(cue(id)); };
  const place = (first: number, them: Is[]) => them.forEach((is, k) => {
    const i = slot(c, crew.length - EDGE + first + k);
    if (i < 0 || a.hp[i] <= 0) return;
    keep(c, i);
    const ground = g.world.groundHeight(is.at[0], is.at[1], -37.4);
    put(c, i, [is.at[0], Math.max(ground, is.swims ? water - 1.15 : -99), is.at[1]], is.yaw, is.anim);
  });

  // ---- One who can swim
  starts('lake/vests', [503, 151], 42, 120);
  const t = since(c, 'lake/vests');
  // Somebody stands there, and is wet to the belt.
  if (t >= 0 && t < 66 && since(c, 'lake/deep') < 0 && all.some((p) => p.vehicle === null && p.deck === undefined && CLING.some(([x, z]) => Math.hypot(p.position[0] - x, p.position[2] - z) < 3 && p.position[1] < g.world.groundHeight(x, z, -39) + 0.5)) && mark(c, 'lake/deep')) c.act(cue('lake/deep'));
  place(FIRST.vests, vests(Math.max(0, t), since(c, 'lake/deep')));

  // ---- The counter
  starts('lake/queue', COUNTER, 34, 90);
  const q = since(c, 'lake/queue'), pushy = since(c, 'lake/pushy');
  if (q >= 0 && mark(c, 'lake/opens')) c.act({ setProp: 'lake/tube', active: true });
  // Whoever takes one before it is his turn. Nobody says anything.
  if (c.used('lake/tube') && q < EACH * (QUEUE - 1) && mark(c, 'lake/pushy')) c.act(cue('lake/pushy'));
  const them = queue(Math.max(0, q)), who = all.sort((p, o) => Math.hypot(p.position[0] - COUNTER[0], p.position[2] - COUNTER[1]) - Math.hypot(o.position[0] - COUNTER[0], o.position[2] - COUNTER[1]))[0];
  if (pushy >= 0 && pushy < 5 && who) them.forEach((is, k) => { if (is.anim === 'idle') them[k] = { ...is, yaw: facing(is.at, [who.position[0], who.position[2]]), anim: 'spot' }; });
  place(FIRST.queue, them);

  // ---- One kayak
  if (on && mark(c, 'lake/kayak')) { c.act(cue('lake/kayak')); c.act({ setProp: 'lake/push', active: true }); }
  if (c.used('lake/push') && mark(c, 'lake/pushed')) c.act(cue('lake/pushed'));
  const y = since(c, 'lake/kayak'), boat = afloat(y, since(c, 'lake/pushed'), since(c, 'lake/jam')), prop = g.s.props.find((p) => p.id === 'lake/push');
  if (prop && c.tick % 6 === 0 && y >= 0) prop.position = [boat.at[0], LAKE + 0.6, boat.at[1]] as Vec3;
  if (prop?.active && since(c, 'lake/jam') > 0) c.act({ setProp: 'lake/push', active: false });
  place(FIRST.kayak, crewOf(boat));
}
