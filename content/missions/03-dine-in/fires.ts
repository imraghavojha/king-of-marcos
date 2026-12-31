import type { Action, MissionContext, Prop } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { mark, since } from '../06-home-court/host.ts';
import { down, lane, off, stoves } from './places.ts';
import { alive, flat, plan } from './table.ts';
import type { Scene } from './life.ts';
import { slotsOf, walk } from './ride.ts';
import { lines, type Ask } from './lines.ts';

// What he will ask. Beside the lane to the door sit four who have been in to him already, each by a small fire, and each
// remembers one question. Whoever warms his hands there for a while hears it. The sergeant who keeps the lane does not like
// it: he comes, and they stop talking. He also stops for whoever stands in his way. Nobody says that this is of any use.
// Memory: hint/<ask> is heard, warden/s where he is in the lane, warden/talk since when he talks to somebody.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
/** Which of them knows what, from the road to the door. */
export const KNOWS: readonly Ask[] = ['loaded', 'all', 'order', 'road'];
const HINTS: Partial<Record<Ask, Action>> = { loaded: lines.hintLoaded, all: lines.hintAll, order: lines.hintOrder, road: lines.hintRoad };
export const heardOf = (c: C, ask: string) => c.counters['hint/' + ask] !== undefined;
/** Only what this many will be asked. */
export const asked = (c: C, k: number) => plan(c.players.length)[0].some(([ask]) => ask === KNOWS[k]);
const rude = (c: C) => c.counters.rude !== undefined;
export const warmProps: Prop[] = stoves.map(({ guest }, k): Prop => ({ id: 'warm/' + k, says: 'Warm your hands', via: 'use', at: off(guest, 0, 0, 0.7), radius: 2.2, work: 5, actions: [] }));
export const cold: Action[] = warmProps.map(({ id }) => ({ setProp: id, active: false }));

/** Where he stands when nobody gives him a reason, how fast he comes, and how long he stays, in metres and seconds. */
export const POST = 47, COMES = 2.3, STAYS = 3, SHUT = 9, TALKS = 5;
const NEAR = 4.5, WALKS = 0.9;
export const warden: Action = { spawn: { unit: 'sergeant', at: down(POST, WALKS), group: 'warden', pose: 'guard', fixed: true, contingent: 'redBoar' } };
/** Somebody sits with number k, or did a moment ago. */
const busy = (c: C, k: number) => since(c, `warm/${k}/at`) >= 0 && since(c, `warm/${k}/at`) < 1;
const quiet = (c: C, k: number) => (since(c, `warm/${k}/shut`) >= 0 && since(c, `warm/${k}/shut`) < SHUT) || (c.counters['warden/s'] !== undefined && Math.abs(c.counters['warden/s'] - stoves[k].s) < NEAR);

function keeper(c: C) {
  const { counters: n } = c, [i] = slotsOf(c, 'warden');
  if (i === undefined) return;
  const s = (n['warden/s'] ??= POST), talks = since(c, 'warden/talk'), here = down(s, WALKS);
  // Whoever steps in front of him is asked where he is going. Once in a while, so that he gets on.
  if (!(talks >= 0 && talks < TALKS)) {
    const k = c.players.findIndex((p, j) => p.health > 0 && flat(p.position, here) < 2.3 && !(since(c, `warden/met/${j}`) >= 0 && since(c, `warden/met/${j}`) < 15) && Math.abs(lane(p.position)[1]) < 2.6);
    if (k >= 0) { n['warden/talk'] = n[`warden/met/${k}`] = c.tick; n['warden/to'] = k; c.act(cue('warden/talks')); if (mark(c, 'said/warden')) c.act(lines.warden); }
  }
  if (since(c, 'warden/talk') >= 0 && since(c, 'warden/talk') < TALKS) { walk(c, i, here, COMES, c.players[n['warden/to'] ?? 0]?.position ?? here, anim.point); return; }
  // He has just cleared one, and stands there until they have understood.
  const at = stoves.findIndex((_, k) => since(c, `warm/${k}/shut`) >= 0 && since(c, `warm/${k}/shut`) < STAYS);
  if (at >= 0) { walk(c, i, here, COMES, stoves[at].man, anim.point); return; }
  let k = -1;
  for (const [j, q] of stoves.entries()) if (busy(c, j) && (k < 0 || Math.abs(q.s - s) < Math.abs(stoves[k].s - s))) k = j;
  const to = k < 0 ? POST : stoves[k].s, step = Math.max(-COMES / 30, Math.min(COMES / 30, to - s));
  n['warden/s'] = s + step;
  walk(c, i, down(s + step * 12, WALKS), COMES, k < 0 ? down(POST - 5) : stoves[k].fire);
  if (k >= 0 && Math.abs(to - s) < NEAR - 1.5) { n[`warm/${k}/shut`] = c.tick; c.act(cue('warm/shut/' + k)); c.act(n['said/shoo'] === undefined ? lines.shoo : lines.shoo2); mark(c, 'said/shoo'); }
}
export function fires4(c: C) {
  const { counters: n } = c;
  if (c.id !== 'among' || rude(c)) {
    if (mark(c, 'warm/over')) { for (const a of cold) c.act(a); if (!rude(c)) c.act({ group: 'warden', pose: 'guard' }); }
    return;
  }
  for (const [k, ask] of KNOWS.entries()) {
    const id = 'warm/' + k, now = n['work/' + id] ?? 0, open = asked(c, k) && !heardOf(c, ask) && !quiet(c, k);
    if (now > (n[id + '/was'] ?? 0)) n[id + '/at'] = c.tick;
    n[id + '/was'] = now;
    if (c.used(id) && mark(c, 'hint/' + ask)) { c.act(HINTS[ask]!); c.act(cue('hint/' + k)); if (c.players.length > 1 && mark(c, 'said/row')) c.act(lines.askRow); }
    else if (!!c.prop(id)?.active !== open) c.act({ setProp: id, active: open });
  }
  keeper(c);
}
/** The first of them is on the way. For several the marker goes past him, until somebody has walked on. Alone it is a way like before, and he calls all the same. */
export const first = (c: C): Vec3 | null => (c.players.length < 2 || heardOf(c, KNOWS[0]) || c.elapsed > 45 || quiet(c, 0) || alive(c).some((p) => lane(p.position)[0] > stoves[0].s + 5) ? null : stoves[0].guest);

// ---- The four themselves. life.ts runs them like everybody else who is there anyway.
export const tellers: Scene[] = stoves.map(({ fire, man, guest }, k): Scene => ({
  id: 'told' + k, men: ['levy'], first: { 0: man },
  parts: {
    first: { seconds: 34 + k * 3, keys: [
      { t: 0, who: { 0: [man, 'sit', fire] }, cue: 'sits' },
      { t: 9 + k * 2, who: { 0: [man, 'operate', fire] }, cue: 'wood' },
      { t: 15 + k * 2, who: { 0: [man, 'chat', guest] } },
      { t: 26 + k * 2, who: { 0: [man, 'sit', fire] } },
    ] },
    // He has seen that they are going in.
    calls: { seconds: 8, keys: [{ t: 0, who: { 0: [man, 'spot', guest] }, cue: 'calls' }, { t: 3, who: { 0: [man, 'point', fire] } }, { t: 5.5, who: { 0: [man, 'idle', guest] } }] },
    tells: { seconds: 8, keys: [{ t: 0, who: { 0: [man, 'talk', guest] }, cue: 'tells' }] },
    hush: { seconds: 8, keys: [{ t: 0, who: { 0: [man, 'eat', fire] }, cue: 'hush' }] },
  },
  watch(c, s) {
    const open = c.id === 'among' && !rude(c) && asked(c, k) && !heardOf(c, KNOWS[k]), close = alive(c).some((p) => flat(p.position, guest) < 15);
    const want = !open ? (since(c, 'hint/' + KNOWS[k]) >= 0 && since(c, 'hint/' + KNOWS[k]) < 7 ? 'tells' : 'first') : quiet(c, k) && close ? 'hush' : busy(c, k) ? 'tells' : close ? 'calls' : 'first';
    if (s.part !== want) s.go(want);
    if (k === 0 && want === 'calls' && mark(c, 'said/comeWarm')) c.act(lines.comeWarm);
  },
}));
