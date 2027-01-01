import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { gestures } from '../../../src/sim/gesture.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, caught, dismiss, doing, engage, hurt, leave, one, play, rise, round, seen, tell, towards, type Step } from './cast.ts';
import { BOARDS } from './places.ts';
import { flat, say, stopped } from './trial.ts';
import { lit } from './houses.ts';
import { lines } from './lines.ts';
import { tread } from '../../../src/sim/tread.ts';

// Ten small things that go on in this Square on the evening of January 6, whether anybody comes or not. See NOTES.md.
type C = MissionContext;
/** `p` moved by so much. */
const by = ([x, y, z]: Vec3, dx: number, dz: number): Vec3 => [x + dx, y, z + dz];

// ---- 1. The yard behind the row. A boy of the baggage train builds a snowman, and it is wearing somebody's helmet.
export const SNOWMEN: Vec3[] = [[-226, -23.6, 631], [-224.7, -23.6, 630.2], [-227.2, -23.6, 630]];
const WAGON: Vec3 = [-236, -23.6, 634.4], DESK: Vec3 = [-222.6, -23.6, 636.6], AWAY: Vec3[] = [[-233, -23.8, 626.5], [-245.4, -23.9, 624.6]];
const [MAN] = SNOWMEN;
function snowman(c: C) {
  const [t, n] = round(c, 'snow', 62), here = cast(c, 'snowboy').length > 0;
  if (c.used('snowman')) tell(c, 'snow/straight');
  if (c.used('helmet')) tell(c, 'snow/knocked');
  if (c.counters['snow/over'] === undefined) {
    const player = caught(c, by(MAN, 0.6, 1.6), 8.5);
    if (hurt(c, 'snowboy') || hurt(c, 'snowmen') || bang(c, MAN, 34) || c.used('helmet')) { mark(c, 'snow/over'); rise(c, 'snowmen'); tell(c, 'snow/trodden'); }
    else if (stopped(c) && since(c, 'stopped') > 2.5) mark(c, 'snow/over');
    else if (player) {
      // First the boy, then the enemy. Whoever has put the helmet straight is no enemy.
      mark(c, 'snow/over');
      mark(c, 'snow/met');
    }
  }
  if (since(c, 'snow/over') >= 0) {
    leave(c, 'snowboy', AWAY, 4.4);
    const met = since(c, 'snow/met'), who = c.nearest(MAN)?.position;
    if (met >= 0 && met < 7) { play(c, 'snowmen', 0, [[0, 'salute', by(MAN, -1.4, 1.5), who]], met); play(c, 'snowmen', 1, [[0, 'point', by(MAN, 0.8, 1.7), by(MAN, 9, -6)], [2.5, 'salute', undefined, who]], met); }
    else if (met >= 7 && !c.used('snowman') && !stopped(c)) rise(c, 'snowmen');
    else leave(c, 'snowmen', AWAY, 2.2);
    return;
  }
  if (!here) return;
  const S = SNOWMEN[Math.min(n, 2)];
  // By the third round there are three of them, and nobody has the heart any more.
  play(c, 'snowboy', 0, n > 2 ? [[0, 'sit', by(MAN, -1.2, 1.6), MAN]] : [
    [0, 'work', by(S, 0.8, 0.7), S], [8, 'work', by(S, -0.8, 0.6), S], [14, 'work', by(S, 0, 1), S], [17, 'cheer', undefined, S], [21, 'salute', undefined, by(MAN, -3, 2.4)],
    [30, 'work', by(WAGON, 4.5, -7.9), by(WAGON, 2, -9)], [51, 'stand', by(MAN, 0.4, 1.4), MAN], [54, 'cheer', undefined, MAN], [58, 'stand', undefined, MAN]], t);
  play(c, 'snowmen', 0, [[0, 'work', WAGON, by(WAGON, -2, 0)], [14, n > 2 ? 'stand' : 'shout', by(MAN, -2, 2.2), n > 2 ? MAN : by(S, 0, 1)], [24, n > 2 ? 'stand' : 'point', undefined, n > 2 ? MAN : by(WAGON, 3, -8)], [31, 'work', WAGON, by(WAGON, -2, 0)], [46, 'work', by(WAGON, 0.6, 2.2), by(WAGON, -2, 2.2)]], t);
  // He looks round first.
  play(c, 'snowmen', 1, [[0, 'talk', DESK, by(DESK, 9, 2)], [13, 'work', by(DESK, -1.8, -1.2), WAGON], [21, 'talk', DESK, by(DESK, 9, 2)], [32, 'stand', by(MAN, 0.8, 1), MAN], [39, 'stand', undefined, WAGON], [42, 'work', undefined, MAN], [45, 'salute', undefined, MAN], [49, 'talk', DESK, by(DESK, 9, 2)]], t);
  if (t > 15.5 && n < 3) tell(c, 'snow/' + ['helmet', 'second', 'third'][n]);
  if (t > 43.5) tell(c, 'snow/straight');
}

// ---- 2. The doors of the bars. A priest chalks this year's blessing on each, and the quartermaster how many men it sleeps.
// Each on the wall itself, beside its door, with room for the sign and for the tally to the left of it.
export const DOORS: Vec3[] = [[-178.55, -23.35, 667.22], [-172, -23.95, 666.29], [-157.4, -24.45, 664.14], [-147.5, -24.75, 662.68], [-140.35, -24.75, 661.64]];
/** So far to the left of the blessing the quartermaster writes. */
export const TALLY = -0.78;
/** Where the two stand at each of them, priest and quartermaster. At the fourth something stands against the wall. */
const HERE = [[0.1, TALLY], [0.1, TALLY], [0.1, TALLY], [0.3, -0.48], [0.1, TALLY]];
/** How many live in each of the five, for a crew of one to four. */
export const QUARTERS = [[2, 3, 4, 5], [3, 3, 4, 5], [3, 3, 4, 5], [2, 3, 3, 4], [2, 2, 3, 4]];
/** So far along the wall, and so far off it. */
const off = ([x, y, z]: Vec3, u: number, v: number): Vec3 => [x + u, y, z - 0.1467 * u + v];
const EACH = 22, CORNER: Vec3 = [-141.5, -26.4, 666.8];
/** From each door to the next, between benches, lamps and what the army has piled up. */
const WAYS: [x: number, z: number][][] = [[], [[-178.6, 672.2], [-169.1, 672.2], [-169.1, 668.2]], [[-169.1, 671.6], [-154.5, 671.6], [-154.5, 665.9]], [[-154.5, 667.5], [-150.2, 667.5], [-150.2, 665.3], [-146.6, 665.1]], [[-146.6, 665.1], [-150.2, 665.3], [-150.2, 667.5], [-138.3, 667.5], [-138.3, 664], [-139.5, 662.2]]];
const along = (k: number, late: number): Step[] => {
  let t = k * EACH + late, [x, , z] = DOORS[Math.max(0, k - 1)];
  return WAYS[k].map(([X, Z]) => { const step: Step = [t, 'stand', [X, -25, Z]]; t += Math.hypot(X - x, Z - z) / 1.9 + 0.1; [x, z] = [X, Z]; return step; });
};
function chalk(c: C) {
  mark(c, 'chalk');
  const t = since(c, 'chalk'), all = DOORS.length * EACH;
  if (c.counters['chalk/over'] === undefined) {
    const v = host(c).s.army.view, met = cast(c, 'billet').some((i) => caught(c, [v.x[i], v.y[i], v.z[i]], 9) || bang(c, [v.x[i], 0, v.z[i]], 45));
    // Neither of them has ever held anything longer than a pen.
    if (met || hurt(c, 'billet') || since(c, 'stopped') > 1.2) { mark(c, 'chalk/over'); c.act({ signal: 'chalk/stop' }); }
  }
  if (c.counters['chalk/over'] !== undefined) { leave(c, 'billet', [[-128, -27, 668], [-108, -28, 674]], 4.4); return; }
  if (!cast(c, 'billet').length) return;
  const spell = (t - all - 3) % 24, priest = DOORS.flatMap((d, k): Step[] => [...along(k, 0), [k * EACH + 15.6, 'chalk', off(d, HERE[k][0], 0.66), off(d, HERE[k][0], 0)]]).concat([[all, 'stand', [-138.3, -26, 665.3]]]);
  const clerk = DOORS.flatMap((d, k): Step[] => [...along(k, 1), [k * EACH + 17, 'talk', off(d, HERE[k][1], 0.66), d], [k * EACH + 19.2, 'chalk', undefined, off(d, HERE[k][1], 0)]]).concat([[all, 'stand', [-138.3, -26, 664.2]], [all + 0.8, 'stand', [-138.3, -26, 665.3]]]);
  if (t < all + 3) { play(c, 'billet', 0, priest, t, 1.9); play(c, 'billet', 1, [[0, 'talk', by(DOORS[0], TALLY, 0.9), DOORS[0]], ...clerk], t, 1.9); }
  else {
    // Whose doors they are is not settled.
    play(c, 'billet', 0, [[0, 'shout', CORNER, by(CORNER, 1.5, 0)], [4, 'pray'], [14, 'point', by(CORNER, 1.6, 0.4), DOORS[4]], [18, 'talk', CORNER, by(CORNER, 1.5, 0)]], spell);
    play(c, 'billet', 1, [[0, 'talk', by(CORNER, 1.5, 0), CORNER], [9, 'shout', by(CORNER, 3, 0.2), CORNER], [14, 'talk', by(CORNER, 1.5, 0), CORNER]], spell);
  }
  DOORS.forEach((_, k) => { if (t > k * EACH + 19) tell(c, 'chalk/' + k); if (t > k * EACH + 21.5) tell(c, 'count/' + k); });
}

// ---- 3. The taproom. Whoever has the bean in his piece of cake is king until midnight. One piece is always left for a stranger.
export const CAKE: Vec3 = [-168, -25.4, 659], SLICE: Vec3 = [-166.95, -25.3, 660.2];
function king(c: C) {
  const [t, n] = round(c, 'king', 34);
  if (mark(c, 'king/more') && c.players.length > 2) { c.act(one('king', 'manAtArms', by(CAKE, 0, 1.35), 0)); engage(c, 'king'); }
  if (c.used('slice')) { if (mark(c, 'king/eaten')) c.act({ give: 'heal', by: 'slice', at: SLICE }); }
  if (c.counters['king/over'] === undefined && (hurt(c, 'king') || bang(c, CAKE, 12))) mark(c, 'king/over');
  if (c.counters['king/over'] !== undefined) {
    // The crown has slid over his eyes. He is the last one up.
    if (since(c, 'king/over') < 1.7) cast(c, 'king').slice(1).forEach((i) => rise(c, 'king', i)); else rise(c, 'king');
    return;
  }
  const v = host(c).s.army.view, met = since(c, 'king/met'), who = seen(c, CAKE, 7);
  if (who && mark(c, 'king/met')) c.act({ signal: 'king/share' });
  if (met >= 0 && met < 4.5) {
    cast(c, 'king').forEach((i, k) => doing(c, i, k === 1 && met > 1 ? 'point' : 'sit', k === 1 && met > 1 ? SLICE : (who?.position ?? CAKE)));
    return;
  }
  if (n === 0 ? t > 8 : t > 10) { if (c.counters['king/round'] !== n) { c.counters['king/round'] = n; c.act({ signal: n ? 'king/drinks' : 'king/bean' }); } }
  if (n && t > 11 && c.near(CAKE, 15)) say(c, 'drinks', lines.drinks);
  const seat = [by(CAKE, 0, -1.25), by(CAKE, -1.25, 0), by(CAKE, 1.25, 0), by(CAKE, 0, 1.35)], bar: Vec3 = [-172.4, -25.4, 662.4], round1: Vec3 = [-166.6, -25.4, 661.7];
  const first: Step[][] = [[[0, 'eat', seat[0], CAKE], [6, 'stand'], [8, 'cheer'], [12, 'sit', undefined, CAKE], [20, 'cheer'], [23, 'sit', undefined, CAKE]], [[0, 'eat', seat[1], CAKE], [8.6, 'cheer'], [13, 'talk', undefined, seat[0]], [20.7, 'cheer'], [24, 'sit', undefined, CAKE]], [[0, 'eat', seat[2], CAKE], [9, 'cheer'], [14, 'sit', undefined, seat[0]], [21, 'cheer'], [24, 'eat', undefined, CAKE]]];
  // When the king drinks, everybody drinks. What he orders is done.
  const later: Step[][] = [[[0, 'sit', seat[0], CAKE], [9.4, 'drink'], [13.6, 'sit', undefined, CAKE], [18, 'point', undefined, bar], [21, 'sit', undefined, CAKE]], [[0, 'talk', seat[1], seat[0]], [10.8, 'cheer'], [14, 'eat', undefined, CAKE]], [[0, 'eat', seat[2], CAKE], [11, 'cheer'], [14, 'sit', undefined, seat[0]], [18.6, 'stand', round1], [20.4, 'work', bar, by(bar, -1, 0)], [27, 'stand', round1], [31, 'sit', seat[2], seat[0]]]];
  cast(c, 'king').forEach((i, k) => { if (v.pose[i]) play(c, 'king', k, (n ? later : first)[k] ?? [[0, 'sit', seat[3], CAKE], [11, 'cheer'], [14, 'sit', undefined, seat[0]]], t); });
}

// ---- 4. The roof of the Ballot. One of two sentries is asleep, and the other one stands both watches.
export const SLEEPER: Vec3 = [-229.7, -15.3, 668.3], POSTS: Vec3[] = [[-235, -15.3, 673], [-223, -15.3, 672.2]];
function watch(c: C) {
  const [t] = round(c, 'watch', 46), v = host(c).s.army.view, [awake] = cast(c, 'watch'), out = (p: Vec3): Vec3 => by(p, 6, 30);
  if (c.counters['watch/over'] === undefined) {
    if (hurt(c, 'watch') || hurt(c, 'sleeper') || bang(c, SLEEPER, 26)) mark(c, 'watch/over');
    else if (stopped(c) ? since(c, 'stopped') > 2 : awake !== undefined && caught(c, [v.x[awake], v.y[awake], v.z[awake]], 8.5)) mark(c, 'watch/over');
  }
  const over = since(c, 'watch/over'), beside = by(SLEEPER, 1.1, 0.9);
  if (over < 0) {
    play(c, 'watch', 0, [[0, 'salute', POSTS[0], out(POSTS[0])], [5, 'stand', undefined, POSTS[1]], [8, 'salute', POSTS[1], out(POSTS[1])], [24, 'stand', undefined, by(POSTS[1], 9, -5)], [27, 'work', beside, SLEEPER], [38, 'stand', undefined, SLEEPER], [39.5, 'salute', POSTS[0], out(POSTS[0])]], t);
    play(c, 'sleeper', 0, [[0, 'sleep', SLEEPER, by(SLEEPER, 4, 3)]], t);
    return;
  }
  // He stands in front of him first, and then he shakes him. The one who sleeps wakes last.
  play(c, 'watch', 0, [[0, 'work', beside, SLEEPER]], over, 3.4);
  play(c, 'sleeper', 0, [[0, 'sleep', SLEEPER, by(SLEEPER, 4, 3)], [4.5, 'stand']], over);
  if (over > 5) rise(c, 'watch');
  if (over > 7.5) rise(c, 'sleeper');
}

// ---- 5. The pavement before the Bistro. It has to be clear by six, or the city writes to you. Nobody has told him that there is no city.
export const SHOP: Vec3[] = [[-216.2, -23.4, 671.4], [-216, -23.4, 673.6], [-215.8, -24, 676.2], [-222.6, -24, 676.3]];
const LAZY: Vec3 = [-219.4, -24, 675.2];
function shop(c: C) {
  const h = c.person('grocer');
  if (!h) return;
  const [t] = round(c, 'shop', 56), shut = stopped(c) && c.id !== 'names', met = seen(c, h.position, 4.6);
  if (met && !shut && mark(c, 'shop/met')) c.act({ signal: 'shop/open' });
  // He holds the door, and goes in first.
  const kind = since(c, 'shop/met'), inside = shut || bang(c, SHOP[2], 30) || (kind >= 0 && kind < 26);
  if (inside && !shut && kind < 0) c.counters['shop/scared'] = c.tick;
  const hide = inside || since(c, 'shop/scared') >= 0 && since(c, 'shop/scared') < 40;
  const [x, , z] = h.position, up = x > -216.6;
  const goal = hide ? (up || Math.abs(z - 676.2) > 0.5 ? (z > 675.9 && Math.abs(x + 215.9) > 0.3 ? SHOP[2] : z > 673.8 ? SHOP[1] : SHOP[0]) : SHOP[2])
    : t < 13 ? SHOP[3] : t < 20 ? undefined : t < 36 ? SHOP[2] : t < 44 ? (z > 673.8 ? SHOP[1] : SHOP[0]) : z < 673.4 ? SHOP[1] : SHOP[2];
  const lazy = cast(c, 'lazy')[0], v = host(c).s.army.view, close = Math.hypot(x - LAZY[0], z - LAZY[2]) < 1.9;
  if (goal) walkPerson(c, h, goal, hide ? 3 : 0.95);
  if (lazy === undefined) return;
  // He gets up for him every time, and lets himself down again every time.
  if (close) doing(c, lazy, 'stand', [x, 0, z]); else play(c, 'lazy', 0, [[0, 'sit', LAZY, by(LAZY, 1, 9)]], t);
  if (c.counters['lazy/over'] === undefined && (hurt(c, 'lazy') || bang(c, LAZY, 26) || since(c, 'stopped') > 1.5 || caught(c, [v.x[lazy], v.y[lazy], v.z[lazy]], 6))) mark(c, 'lazy/over');
  if (since(c, 'lazy/over') > 2.5) rise(c, 'lazy');
}
/** Slowly, on his own two feet. */
function walkPerson(c: C, h: { id: string; position: Vec3; mode: string }, [X, Y, Z]: Vec3, pace: number) {
  const [x, y, z] = h.position;
  h.mode = 'wait';
  if (Math.hypot(X - x, Z - z) < 0.08) return;
  const [nx, nz] = tread(host(c), { key: h.id, at: h.position, person: h.id }, [X, Y, Z], pace / 30);
  h.position = [nx, host(c).world.groundHeight(nx, nz, y + 0.7), nz];
}

// ---- 6. The window over the yard. A candle stands in it. When one of theirs is about down there, a hand goes over it.
export const LODGER: Vec3 = [-209, -19.34, 649.4], PANE: Vec3 = [-209.19, -17.9, 648.3], BASKET: Vec3 = [-209.4, -23.5, 646.5];
const YARD: Vec3 = [-210, -23.6, 639];
function candle(c: C) {
  const { counters } = c;
  mark(c, 'candle');
  if (counters['candle/out'] !== undefined) return;
  if (c.used('candle')) { tell(c, 'candle/out'); c.act({ person: 'lodger', mode: 'hide' }); return; }
  if (c.tick % 10 === 0) {
    const a = host(c).s.army, v = a.view;
    for (let i = 0; i < v.count; i++) {
      if (a.hp[i] <= 0 || v.y[i] > -20 || Math.hypot(v.x[i] - YARD[0], v.z[i] - YARD[2]) > 17.5 || (v.pose[i] && v.anim[i] !== anim.walk) || a.groups[a.group[i]] === 'snowboy') continue;
      counters['candle/last'] = c.tick;
      if (!counters['candle/hand']) { counters['candle/hand'] = 1; c.act({ signal: 'candle/covered' }); }
      break;
    }
    if (counters['candle/hand'] && since(c, 'candle/last') > 3) { counters['candle/hand'] = 0; c.act({ signal: 'candle/clear' }); }
  }
  // Whoever stands under it and bleeds does not stand there long.
  const low = counters['candle/hand'] ? undefined : c.players.find((p) => p.health > 0 && p.health < 65 && flat(p.position, BASKET) < 4.5 && p.position[1] < -22);
  counters['candle/under'] = low ? (counters['candle/under'] ?? 0) + 1 : 0;
  if (counters['candle/under'] > 30 && (counters.baskets ?? 0) < 2 && (counters['candle/basket'] === undefined || since(c, 'candle/basket') > 90)) {
    counters.baskets = (counters.baskets ?? 0) + 1;
    counters['candle/basket'] = c.tick;
    c.act({ signal: 'candle/basket' });
  }
  if (since(c, 'candle/basket') > 3.4 && mark(c, 'basket/' + counters.baskets)) c.act({ reward: 'heal', at: BASKET });
}

// ---- 7. The south side of the courthouse. Last night somebody went out of a window on eleven knotted coats, and lost a shoe.
export const ROPE: Vec3 = [-188.49, -20.2, 737.5], LANDED: Vec3 = [-188.3, -27, 739.9], BAG: Vec3 = [-192.7, -27.9, 755.5];
function walt(c: C) {
  if (c.used('bag') && mark(c, 'bag/open')) { c.act({ signal: 'walt/found' }); c.act({ reward: 'phone', at: by(BAG, 0.6, 0.3) }); }
}
/** Whoever has found his bag knows why nobody answers. */
export const gotAway = (c: C) => c.counters['bag/open'] !== undefined;

// ---- 8. A tree by the street. Its lights go up as far as the ladder, and stop where they came for her.
export const TREE: Vec3 = [-158, -26.2, 698], PLUG: Vec3 = [-156.9, -26.1, 699.3];
function tree(c: C) {
  if (lit(c) && mark(c, 'plug/live')) c.act({ setProp: 'plug', active: true });
  if (!c.used('plug')) return;
  const g = host(c), a = g.s.army, v = a.view, first = mark(c, 'plug/in');
  if (first) c.act({ signal: 'tree/on' });
  const t = since(c, 'plug/in');
  if (t > 6) return;
  // Forty people are locked up for less than this. Whoever stands close goes down on his knees until he has thought about it.
  for (let i = 0; i < v.count; i++) {
    if (first && a.hp[i] > 0 && !a.boss[i] && !v.engine[i] && !v.pose[i] && !a.stun[i] && !a.climb[i] && !a.wind[i] && flat([v.x[i], 0, v.z[i]], TREE) < 18) { pose(g, i, 'patrol'); [a.steady[i], a.calm[i]] = [4e9, 1]; a.max[i] = a.hp[i]; c.counters['tree/' + v.id[i]] = i; }
    if (c.counters['tree/' + v.id[i]] !== i) continue;
    if (v.pose[i] === 8 && t < 5) v.anim[i] = t < 1.2 ? anim.point : anim.kneel;
    else { delete c.counters['tree/' + v.id[i]]; if (a.hp[i] > 0 && v.pose[i]) { a.steady[i] = 0; pose(g, i, 'join'); } }
  }
}

// ---- 9. Under the window of the waiting room. One of the guards has supper every evening, and does not eat it.
export const SILL_OUT: Vec3 = [-162.5, -26.8, 721.3], NIGHT: Vec3 = [-159.3, -26.9, 727.2], CORNER_OUT: Vec3 = [-159, -26.9, 723.6], FIRE: Vec3 = [-156.6, -26.9, 722.8];
function bread(c: C) {
  const [t, n] = round(c, 'bread', 48), v = host(c).s.army.view, [i] = cast(c, 'bread');
  // The way in from outside is a way round the judge. Not a way round the whole evening: nobody has thought of these boards before the dome is open.
  if (c.counters['mo/done'] !== undefined && c.counters.opened === undefined && mark(c, 'nails/on')) c.act({ setProp: 'nails', active: true });
  if (c.used('nails') && mark(c, 'nails/out')) { const w = host(c).world; w.boxes.some((q) => flat(q.panel.center, BOARDS) < 0.5 && q.panel.kind === 'door' && (c.act({ collapse: q.b, panels: [q.id] }), true)); }
  if (i === undefined) return;
  if (hurt(c, 'bread')) { rise(c, 'bread'); return; }
  const who = seen(c, [v.x[i], v.y[i], v.z[i]], 7);
  if (who && c.counters['bread/met'] === undefined && c.counters.opened === undefined) { mark(c, 'bread/met'); c.act({ signal: 'bread/met' }); c.act({ reward: 'heal', at: by([v.x[i], v.y[i], v.z[i]], 0.5, -0.5) }); }
  const met = since(c, 'bread/met');
  // Finger up, then the door. Then he has not seen anybody.
  if (met >= 0 && met < 3) doing(c, i, 'salute', who?.position);
  else if (met >= 3 && met < 6.5) doing(c, i, 'point', [-162.1, 0, 724.5]);
  else if (met >= 6.5 || c.counters.opened !== undefined) leave(c, 'bread', [[-153, -27, 733], [-140, -27.6, 757], [-112, -28.9, 773]], 2);
  else {
    play(c, 'bread', 0, [[0, 'salute', NIGHT, by(NIGHT, 20, 4)], [7, 'stand', undefined, by(NIGHT, 2, 20)], [9, 'stand', CORNER_OUT], [12.4, 'work', FIRE, by(FIRE, 2, 0)], [18, 'stand', undefined, by(FIRE, 4, -20)], [20, 'work', SILL_OUT, by(SILL_OUT, -2, 0)], [30, 'stand', undefined, by(SILL_OUT, -2, 0)], [32, 'stand', [-159.3, -26.9, 721.6]], [35, 'stand', CORNER_OUT], [37, 'salute', NIGHT, by(NIGHT, 20, 4)]], t);
    if (t > 26 && c.counters['bread/round'] !== n) { c.counters['bread/round'] = n; c.act({ signal: 'bread/given' }); }
  }
}

// ---- 10. The south steps. One candle for each name on the list, one old penitent, and wind.
export const VIGIL: Vec3 = [-177, -25.36, 740.9];
/** Where the k-th of forty stands: four rows of ten. */
export const flame = (k: number): Vec3 => [VIGIL[0] - 2.7 + (k % 10) * 0.6, VIGIL[1], VIGIL[2] - 0.5 + Math.floor(k / 10) * 0.42];
export const LIGHTS = 62, WIND = 66;
function vigil(c: C) {
  const { counters } = c, [i] = cast(c, 'vigil');
  mark(c, 'vigil');
  counters['vigil/from'] ??= c.tick;
  const begin = () => { counters['vigil/from'] = c.tick; c.act({ signal: 'vigil/round' }); };
  if (counters['vigil/said'] === undefined) { mark(c, 'vigil/said'); c.act({ signal: 'vigil/round' }); }
  if (c.used('light')) tell(c, 'vigil/all');
  const done = counters['vigil/all'] !== undefined, rush = c.players.some((p) => flat(p.position, VIGIL) < 3.4 && Math.abs(p.position[1] - VIGIL[1]) < 1.5 && Math.hypot(p.velocity[0], p.velocity[2]) > fit(5));
  if (!done && since(c, 'vigil/from') > 2 && (rush || bang(c, VIGIL, 16))) begin();
  if (i === undefined) return;
  if (hurt(c, 'vigil')) { rise(c, 'vigil'); return; }
  const t = since(c, 'vigil/from'), n = Math.min(38, Math.floor((t / LIGHTS) * 39)), at = flame(n);
  if (done) {
    // Forty. He gets up, and out of the way of the door.
    const late = since(c, 'vigil/all');
    play(c, 'vigil', 0, [[0, 'salute', undefined, c.nearest(VIGIL)?.position], [3, 'point', by(VIGIL, 3.6, -0.6), [-177.6, 0, 736.6]], [8, 'pray', undefined, VIGIL]], late);
    return;
  }
  if (t > WIND + 9) { begin(); return; }
  if (t < LIGHTS) { if (towards(c, i, by([at[0], at[1], VIGIL[2]], 0, -1), 0.9)) doing(c, i, 'work', at); }
  else doing(c, i, t > WIND ? 'stand' : 'pray', VIGIL);
  if (t > WIND && counters['vigil/blown'] !== counters['vigil/from']) { counters['vigil/blown'] = counters['vigil/from']; c.act({ signal: 'vigil/wind' }); }
}

const GROUPS = ['snowboy', 'snowmen', 'billet', 'king', 'watch', 'sleeper', 'lazy', 'bread', 'vigil'];
export const setup: Action[] = [
  one('snowboy', 'looter', by(MAN, 0.8, 0.7)), one('snowmen', 'manAtArms', WAGON), one('snowmen', 'sergeant', DESK),
  one('billet', 'priest', [-178.45, -24.8, 667.87]), one('billet', 'porter', [-179.33, -24.8, 668.1]),
  one('king', 'levy', by(CAKE, 0, -1.25)), one('king', 'levy', by(CAKE, -1.25, 0)), one('king', 'manAtArms', by(CAKE, 1.25, 0)),
  one('watch', 'crossbowman', POSTS[0]), one('sleeper', 'levy', SLEEPER), one('lazy', 'spearman', LAZY),
  one('bread', 'levy', NIGHT), one('vigil', 'penitent', by(VIGIL, -2.7, -1)),
  { person: 'grocer', kind: 'neighbour', at: SHOP[2] }, { person: 'lodger', kind: 'neighbour', at: LODGER },
  { reward: 'heal', at: [-217, -23.4, 669.6] }, { reward: 'ammo', at: by(SLEEPER, -0.4, 1.3) }, { setProp: 'plug', active: false }, { setProp: 'nails', active: false },
];
export const props = [
  { id: 'snowman', at: MAN, via: 'use' as const, radius: 2.2, says: 'Put it straight', actions: [] },
  { id: 'helmet', at: [MAN[0], MAN[1] + 1.62, MAN[2]] as Vec3, via: 'shot' as const, radius: 0.3, actions: [] },
  { id: 'slice', at: SLICE, via: 'use' as const, radius: 2.2, says: 'Eat a slice', actions: [] },
  { id: 'candle', at: PANE, via: 'shot' as const, radius: 0.55, actions: [] },
  { id: 'bag', at: BAG, via: 'use' as const, radius: 2.2, says: 'Open the bag', actions: [] },
  { id: 'plug', at: PLUG, via: 'use' as const, radius: 2.4, says: 'Plug it in', actions: [] },
  { id: 'nails', at: [-161.4, -24.75, 724.6] as Vec3, via: 'use' as const, radius: 2.4, says: 'Hold: pull the nails', work: 2, actions: [] },
  { id: 'light', at: VIGIL, via: 'use' as const, radius: 3.2, says: 'Hold: light the candles', work: 3, actions: [] },
];
/** All ten, every tick, in every act. */
export function life(c: C) {
  gestures(c);
  if (mark(c, 'life')) {
    for (const group of GROUPS) engage(c, group);
    // The window he went out of has been open since last night.
    const pane = host(c).world.boxes.find((q) => q.panel.kind === 'window' && flat(q.panel.center, ROPE) < 0.6 && Math.abs(q.panel.center[1] - ROPE[1]) < 1.5);
    if (pane) c.act({ collapse: pane.b, panels: [pane.id] });
    // Whoever is set down later in the evening finds what is left of it.
    if (!['market', 'place', 'shot'].includes(c.id)) {
      for (const group of ['snowboy', 'snowmen', 'billet', 'watch', 'sleeper', 'lazy']) dismiss(c, group);
      for (const signal of ['snow/helmet', 'snow/straight', 'chalk/0', 'count/0', 'chalk/1', 'count/1', 'chalk/2']) tell(c, signal);
    }
  }
  for (const does of [snowman, chalk, king, watch, shop, candle, walt, tree, bread, vigil]) does(c);
}
