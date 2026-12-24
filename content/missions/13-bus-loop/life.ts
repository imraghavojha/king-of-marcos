import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { lure } from '../../../src/sim/lure.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, dismiss, engage, hurt, leave, one, play, rise, seen, tell, type Step } from '../10-epiphany/cast.ts';
import { queued } from './crowd.ts';
import { ids } from './places.ts';
import { edge } from './bridge.ts';

// Ten small things that go on around the loop on the afternoon of January 10, whether anybody comes or not. See NOTES.md, "Life".
// The men in them are soldiers of the simulation. Whoever is no soldier is a prop that nobody can use: its place is in the
// save and in every snapshot, so that somebody who joins late finds them on the same step. All other memory is in the counters.
type C = MissionContext;
const by = ([x, y, z]: Vec3, dx: number, dz: number, dy = 0): Vec3 => [x + dx, y + dy, z + dz];
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Said again each time it happens. The last time is what the stage goes by. */
const again = (c: C, signal: string) => { c.counters[signal] = c.tick; c.act({ signal }); };
const over = (c: C, key: string) => c.counters[key] !== undefined;
/** Somebody who is no soldier takes a step towards a place. True when they are there. */
function walks(c: C, id: string, [X, , Z]: Vec3, pace: number): boolean {
  const p = c.prop(id)!, [x, y, z] = p.position, d = Math.hypot(X - x, Z - z);
  if (d < 0.05) return true;
  const k = Math.min(1, pace / 30 / d), nx = x + (X - x) * k, nz = z + (Z - z) * k;
  p.position = [nx, host(c).world.groundHeight(nx, nz, y + 0.7), nz];
  return false;
}
/** Along several points, one after another, remembered in a counter. */
function goes(c: C, id: string, way: readonly Vec3[], pace: number): boolean {
  const key = id + '/leg', leg = c.counters[key] ?? 0;
  if (leg >= way.length) return true;
  if (walks(c, id, way[leg], pace)) c.counters[key] = leg + 1;
  return false;
}
const offer = (c: C, id: string, active: boolean) => { if (c.prop(id)!.active !== active) c.act({ setProp: id, active }); };
/** A shot within so many metres, or something that bursts much closer than that. There is always something bursting somewhere here. */
const loud = (c: C, at: Vec3, r: number) => host(c).events.some((e) => (e.type === 'shot' && flat(e.origin, at) < r) || (e.type === 'explosion' && flat(e.position, at) < Math.min(8, r)));
/** They lie flat, everybody in the line and whoever stands beside it. */
const low = (c: C) => { const t = since(c, 'volley'); return t >= 0 && t < 3 && over(c, 'said/down'); };

// ---- 1. The line at the kerb. The driver counts it, and there is one more than there should be. He counts it again.
/** Where the driver stands when he does not count: beside his door, at the front of the bus. */
export const DOOR: Vec3 = [-593.94, 13.4, -49.63];
/** Behind the eighteenth. */
export const LAST: Vec3 = [-565.3, 13.8, -31.7];
/** Along the bus, round the shelter and on beside them, to the end of the line. */
export const COUNTS: Vec3[] = [[-588.2, 13.5, -43.4], [-579.4, 13.8, -40.2], [-573, 13.8, -37.9], [-564.75, 13.8, -33]];
const BACK = [...COUNTS.slice(0, -1).reverse(), DOOR], BESIDE = COUNTS[3];
const TURN: Vec3 = [-571, 13.8, -24.5], RAN: Vec3[] = [[-560, 13.8, -36], [-553, 13.6, -44]];
const at = (c: C) => c.prop('tally')!.position[0];
function count(c: C) {
  const { counters } = c, came = ids.some((id) => queued(c, id)), t = since(c, 'count/came');
  if (came) mark(c, 'count/came');
  // The nineteenth. He sat behind the corner until there was a line to stand in. He ducks when they duck.
  const stands = came && cast(c, 'nineteen').some((i) => { const v = host(c).s.army.view; return flat([v.x[i], 0, v.z[i]], LAST) < 0.3; });
  offer(c, 'nineteenth', c.id === 'queue' && stands && !over(c, 'count/ran') && !c.used('nineteenth'));
  if (c.used('nineteenth') && mark(c, 'count/handed')) { c.act({ signal: 'count/handed' }); c.act({ reward: 'ammo', at: by(LAST, 0.9, 0.7) }); }
  if (c.id === 'out') { if (cast(c, 'nineteen').length && !over(c, 'count/ran')) { tell(c, 'count/rides'); dismiss(c, 'nineteen'); } }
  else {
    if (!over(c, 'count/ran') && (hurt(c, 'nineteen') || (came && loud(c, LAST, 5)))) tell(c, 'count/ran');
    if (over(c, 'count/ran')) leave(c, 'nineteen', RAN, 4.6);
    else if (t < 5) play(c, 'nineteen', 0, [[0, 'sit', TURN, by(TURN, 3, -9)], [2.5, 'stand']], Math.max(0, t));
    else if (low(c)) play(c, 'nineteen', 0, [[0, 'duck']], 0);
    else {
      const looked = since(c, 'count/more');
      play(c, 'nineteen', 0, looked >= 0 && looked < 5 ? [[0, 'salute', LAST, BESIDE]] : [[0, 'stand', LAST, by(LAST, -9, -3.9)]], 0);
    }
  }
  // The driver. Out along the line, one finger for each, and back. Nobody counts under arrows.
  const leg = counters['count/leg'] ?? 0, walk = (way: Vec3[], pace: number) => goes(c, 'tally', way, pace) && (delete counters['tally/leg'], true);
  if (c.id !== 'queue') { if (leg && leg !== 9) { counters['count/leg'] = 9; delete counters['tally/leg']; } if (leg === 9 && walk(at(c) > COUNTS[1][0] ? BACK : BACK.slice(1), 4)) counters['count/leg'] = 0; return; }
  if (low(c)) return;
  if (!leg) {
    const home = since(c, 'count/home');
    if (t > 6 && (home < 0 || home > 15)) { counters['count/leg'] = 1; again(c, 'count/again'); }
  } else if (leg === 1) {
    if (walk(COUNTS, 1.15)) { counters['count/leg'] = 2; counters['count/end'] = c.tick; again(c, stands && !over(c, 'count/handed') ? 'count/more' : 'count/right'); }
  } else if (leg === 2) { if (since(c, 'count/end') > 6) counters['count/leg'] = 3; }
  else if (walk(BACK, 1.35)) { counters['count/leg'] = 0; again(c, 'count/home'); }
}

// ---- 2. The shelter at the bend. Somebody has waited for their own number since yesterday. This bus is not it.
/** The bench, the board on the shelter's wall with the number on it, and the kerb in front. */
export const BENCH: Vec3 = [-566.4, 13.8, -37.9], CARD: Vec3 = [-569, 14.9, -42], KERBSIDE: Vec3 = [-564.4, 13.8, -40.4];
const ABOARD: Vec3[] = [[-568.4, 13.8, -37.6], ...COUNTS.slice(0, 2).reverse(), by(DOOR, 0.5, 0.7)], HOME: Vec3[] = [[-561, 13.8, -37], [-553, 13.6, -44], [-547, 13.8, -50]];
function number(c: C) {
  const left = over(c, 'number/gone'), up = over(c, 'number/up');
  offer(c, 'card', c.id === 'queue' && !up && !left);
  if (c.used('card') && !up && !left) { tell(c, 'number/up'); return; }
  if (up) {
    if (over(c, 'number/aboard') || since(c, 'number/up') < 3) return;
    if (mark(c, 'number/thanks')) c.act({ reward: 'heal', at: by(BENCH, 0.5, -0.8) });
    if (c.id === 'out' || goes(c, 'waiter', ABOARD, c.id === 'tower' ? 2.2 : 1.05)) tell(c, 'number/aboard');
    return;
  }
  if (left) { goes(c, 'waiter', HOME, 1.5); return; }
  const scare = since(c, 'number/ducks');
  if (loud(c, BENCH, 11) && (scare < 0 || scare > 9)) {
    // Once, twice. The third time it is enough, number or not.
    const n = (c.counters.scares = (c.counters.scares ?? 0) + 1);
    again(c, 'number/ducks');
    if (n > 2) tell(c, 'number/gone');
    return;
  }
  if (scare >= 0 && scare < 8) return;
  // Up, to the kerb, one look at the front of that bus, and back to the bench.
  const u = (since(c, 'life') % 44);
  walks(c, 'waiter', u > 22 && u < 34 ? KERBSIDE : BENCH, 0.9);
}

// ---- 3. The parapet over the loop. Whoever used to sell the tickets here sees them bend their bows, and says so before it hurts.
/** Two places at the wall, and a saucepan on it. */
export const POSTS: Vec3[] = [edge(-4, -1.4, 21.29), edge(-9, -1.4, 21.29)], PAN: Vec3 = edge(-5.2, -0.75, 22.3);
const WARNING = 4.5;
function lookout(c: C) {
  const gone = over(c, 'look/leaves');
  const quiet = since(c, 'look/pan');
  if (c.id !== 'queue' && c.id !== 'rain') tell(c, 'look/leaves');
  if (gone) { offer(c, 'pan', false); goes(c, 'attendant', [edge(-11, -4, 21.29), edge(-13, -14, 21.29), edge(-13.5, -24, 21.29)], 3.4); return; }
  const shy = since(c, 'look/hides'), hides = shy >= 0 && shy < 40;
  if (loud(c, POSTS[0], 9) && !hides) { again(c, 'look/hides'); return; }
  // Everybody below who does not know yet that there is anybody turns round to a saucepan. It can be struck again after nine seconds.
  if (c.counters['pan/there'] && !c.prop('pan')!.active) { c.counters['pan/there'] = 0; again(c, 'look/pan'); lure(host(c), [PAN[0], 14.6, PAN[2]], 30); }
  else { const there = c.id === 'queue' && (quiet < 0 || quiet > 9); offer(c, 'pan', there); c.counters['pan/there'] = there ? 1 : 0; }
  if (hides) return;
  // The same clock as the arrows in crowd.ts, a little earlier.
  const age = since(c, 'volley'), due = (c.counters.volleys ?? 0) < 4 ? 17 : 48;
  if (c.id === 'queue' && c.big === '' && age >= due - WARNING && ids.some((id) => queued(c, id))) { const said = since(c, 'look/warns'); if (said < 0 || said > WARNING + 2) again(c, 'look/warns'); }
  walks(c, 'attendant', since(c, 'life') % 34 < 17 ? POSTS[0] : POSTS[1], 1.1);
}

// ---- 4. Matthews Street. There is nobody on it, and there will be nobody on it. The sign says wait.
/** The two kerbs, the post with the button, and the sign on the other side. */
export const NEAR: Vec3 = [-513, 8, -78], FAR: Vec3 = [-499, 7.4, -78], BUTTON: Vec3 = [-513.9, 9, -76.2], SIGN: Vec3 = [-498.2, 9.9, -80.2];
const WHITE = 10, RED = 34, OFF: Vec3[] = [[-499, 7.3, -92], [-502, 7.6, -112]];
const rank = (side: Vec3, k: number): Vec3 => by(side, side === NEAR ? -0.35 * (k > 0 ? 1 : 0) : 0.35 * (k > 0 ? 1 : 0), [-0.2, -1.2, 0.8][k]);
function crossing(c: C) {
  const { counters } = c, dark = over(c, 'cross/dark'), t = since(c, 'cross/white'), going = since(c, 'cross/done') > WHITE + 3;
  if (!over(c, 'cross/red')) again(c, 'cross/red');
  offer(c, 'sign', !dark);
  offer(c, 'button', !dark && !over(c, 'cross/pressed') && cast(c, 'cross').length > 0);
  if (c.used('sign') && !dark) tell(c, 'cross/dark');
  if (!dark && c.used('button') && mark(c, 'cross/pressed')) c.act({ signal: 'cross/pressed' });
  if (cast(c, 'cross').length && !over(c, 'cross/angry') && !going && (hurt(c, 'cross') || [0, 1].some((k) => loud(c, k ? FAR : NEAR, 20)))) tell(c, 'cross/angry');
  const white = !dark && t >= 0 && t < WHITE, red = since(c, 'cross/red'), angry = over(c, 'cross/angry');
  if (!dark && !white) {
    // The button works for anybody. It only takes its time with those who press it every nine seconds.
    const soon = over(c, 'cross/pressed') && !over(c, 'cross/done') ? 1.5 : angry && !over(c, 'cross/up') ? 6 : RED;
    if (t >= WHITE && red > t) { again(c, 'cross/red'); return; }
    if (red > soon) { again(c, 'cross/white'); counters['cross/side'] = 1 - (counters['cross/side'] ?? 0); if (over(c, 'cross/pressed')) mark(c, 'cross/done'); }
  }
  if (angry) {
    // At war with somebody on the other side of the road, and it is still red.
    if (white && mark(c, 'cross/up')) { rise(c, 'cross'); return; }
    if (dark && hurt(c, 'cross')) mark(c, 'cross/flee');
    if (over(c, 'cross/flee')) { leave(c, 'cross', OFF, 4); return; }
    const who = c.nearest(NEAR)?.position ?? SIGN, does: Step[] = [[0, 'shout', undefined, who], [2, 'point', undefined, SIGN], [4, 'shout', undefined, who]];
    cast(c, 'cross').forEach((_, k) => play(c, 'cross', k, k ? [[0, k === 1 ? 'salute' : 'point', undefined, k === 1 ? who : SIGN]] : does, since(c, 'cross/angry') % 6));
    return;
  }
  const side = counters['cross/side'] ? FAR : NEAR, other = side === NEAR ? FAR : NEAR;
  // Somebody has pressed it for them. Nobody has told them what to do when it works.
  if (going) { leave(c, 'cross', OFF, 2.3); return; }
  for (let k = 0; k < 3; k++) {
    const at = rank(side, k), looks = by(other, 0, 0.6 * k - 0.6);
    const waits: Step[] = k === 0 ? [[0, 'stand', at, looks], [5, 'work', undefined, side === NEAR ? BUTTON : SIGN], [6.4, 'stand', undefined, looks]] : k === 1 ? [[0, 'stand', at, looks]] : [[0, 'stand', at, looks], [6.6, 'point', undefined, looks], [8, 'stand', undefined, looks]];
    play(c, 'cross', k, waits, since(c, 'life') % 9, 1.75);
  }
}

const SCENES: [group: string | null, does: (c: C) => void][] = [['nineteen', count], [null, number], [null, lookout], ['cross', crossing]];
/** Somebody who is only drawn: a place in the world, and nothing to press. */
const person = (id: string, at: Vec3) => ({ id, at, via: 'use' as const, radius: 0.1, actions: [] as Action[] });
export const lifeProps = [
  person('tally', DOOR), person('waiter', BENCH), person('attendant', POSTS[0]),
  { id: 'nineteenth', at: by(LAST, 0, 0, 0.9), via: 'use' as const, radius: 2, work: 0.8, actions: [] as Action[] },
  { id: 'card', at: CARD, via: 'use' as const, radius: 2.2, work: 0.6, actions: [] as Action[] },
  { id: 'pan', at: PAN, via: 'use' as const, radius: 2.2, actions: [] as Action[] },
  { id: 'button', at: BUTTON, via: 'use' as const, radius: 2, actions: [] as Action[] },
  { id: 'sign', at: SIGN, via: 'shot' as const, radius: 0.45, actions: [] as Action[] },
];
export const lifeSetup: Action[] = [
  one('nineteen', 'levy', TURN),
  one('cross', 'sergeant', rank(NEAR, 0)), one('cross', 'manAtArms', rank(NEAR, 1)), one('cross', 'levy', rank(NEAR, 2)),
  ...lifeProps.filter((p) => p.via === 'use').map(({ id }): Action => ({ setProp: id, active: false })),
];
/** All of them, every tick, in every act but the last. */
export function life(c: C) {
  // The stage counts the rounds from the same tick.
  if (mark(c, 'life')) { c.act({ signal: 'life/begins' }); for (const [group] of SCENES) if (group) engage(c, group); }
  for (const [, does] of SCENES) does(c);
}
