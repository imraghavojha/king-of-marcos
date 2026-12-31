import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { hidden } from '../../../src/sim/director.ts';
import { letGo } from '../../../src/sim/drag.ts';
import { Button } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, doing, engage, hurt, one, play, rise, seek, tell, towards, type Step } from './cast.ts';
import { barAt, bars, FOOT, HERS, INSIDE } from './places.ts';
import { dark, first } from './dark.ts';
import { climbers, DARK, WAY } from './stairs.ts';
import { barred, door, next as nextTo, out, SILL_B, swing, WEDGE } from './door.ts';
import { toHers, nearest } from './houses.ts';
import { flat, go, say, slots } from './trial.ts';
import { lines } from './lines.ts';

// Five of the forty are not in the waiting room. They have been kept in the bars, to work, and what they are accused of is
// what she needs: music, a generator, a drill, an oven, a telephone. Three are enough, in any order. Every house is one
// idea, and in every house one can also simply shoot, and then it is a fight.
type C = MissionContext;
export const NEEDED = 3;
export const listing = (c: C) => c.id === 'list' || c.id === 'two' || c.id === 'one';
interface House {
  who: string;
  /** Where they are kept, and where they stand in her room. */
  at: Vec3; room: Vec3;
  /** Whoever watches them. The k-th of the list needs k + 1 players, from the third on. */
  men: [UnitId, Vec3][];
}
const by = ([x, y, z]: Vec3, dx: number, dz: number): Vec3 => [x + dx, y, z + dz];

/** Where her cable ends, in front of the taproom. */
export const OUTSIDE: Vec3 = [-170.4, -25.4, 668.6];
export const JUKE: Vec3 = [-184.6, -24.6, 648.5], ENGINE: Vec3 = [-169.2, -24.7, 644.4], OVEN: Vec3 = [-151.4, -26.2, 634], PANEL: Vec3 = [-146.6, -25, 655.4], TABLE: Vec3 = [-157, -25.9, 645.2];
/** Three telephones, one further back than the other. He is behind the last. */
export const PHONES: Vec3[] = [[-141, -26.2, 655.6], [-142.4, -26.2, 643.6], [-143.4, -26.2, 633.4]];
export const HOUSES: House[] = [
  { who: 'bethann', at: [-184.3, -24.6, 646.6], room: [-157.3, -21.49, 658.4], men: [['levy', [-180.6, -24.6, 647]], ['spearman', [-179.6, -24.6, 644.6]], ['levy', [-182, -24.6, 644.4]], ['levy', [-181.4, -24.6, 641.6]], ['levy', [-179.4, -24.6, 641.4]]] },
  { who: 'imani', at: [-167.8, -24.7, 643.8], room: [-153.95, -21.49, 655.3], men: [['levy', [-170.4, -25.4, 648.6]], ['penitent', [-168.8, -25.4, 648.8]], ['levy', [-171.2, -25.4, 650.2]], ['levy', [-169.4, -25.4, 650.6]], ['levy', [-167.6, -25.4, 650.4]]] },
  { who: 'luis', at: [-156.6, -25.9, 642.2], room: [-156.95, -21.49, 655.4], men: [['levy', by(TABLE, -1.4, -1)], ['levy', by(TABLE, 0.2, -1.1)], ['levy', by(TABLE, 1.6, -0.9)]] },
  { who: 'ofelia', at: [-145.6, -26.2, 653.6], room: [-157, -21.49, 657.2], men: [['levy', [-149.6, -26.2, 646.6]], ['porter', [-150.6, -26.2, 644.4]], ['levy', [-151.2, -26.2, 646.2]], ['levy', [-149.4, -26.2, 643.8]]] },
  { who: 'phil', at: [-144, -26.2, 628.4], room: [-154, -21.49, 653.4], men: [] },
];
/** Behind each front door. One comes in from the street. */
const DOORS: Vec3[] = [[-180.6, -24.6, 657], [-170.4, -25.4, 658], [-158, -25.9, 650], [-146.4, -26.2, 658.4], [-141, -26.2, 657]];
// At the head of the stairs they split before the two pillars. Walking all
// the way to the window first took them through the pillar beside the beds.
const key = (k: number) => 'l' + k, FRONT = INSIDE[0];
export const IN: Vec3[] = [...INSIDE, [-157.65, -21.49, 653.25]];
// Past the street furniture and around the post before she enters the taproom.
export const CROSS: Vec3[] = [[-165.85, -25.5, 668.6], [-166.6, -25.5, 669.4], OUTSIDE];
/** Out of the back of one kitchen, and out of two front doors. Where nobody lives any more. */
const YARD: Vec3 = [-236, -23.5, 612], STREET: Vec3 = [-138, -26.6, 676];
export const freed = (c: C, k: number) => c.counters['free/' + k] !== undefined;
export const count = (c: C) => HOUSES.filter((_, k) => freed(c, k)).length;
const ready = (c: C, k: number) => c.counters['set/' + k] !== undefined;
/** Everybody the house belongs to is out of it, or worse. */
const empty = (c: C, k: number) => { const a = host(c).s.army; return ready(c, k) && !slots(c, key(k)).some((i) => a.hp[i] > 0 && flat([a.view.x[i], 0, a.view.z[i]], HOUSES[k].at) < 16); };
const up = (c: C) => c.players.filter((p) => p.health > 0);
const level = (a: ArrayLike<number>, b: ArrayLike<number>, d = 2.4) => Math.abs(a[1] - b[1]) < d;
/** They were brought there while nobody looked, and they are there from then on. */
function setUp(c: C) {
  const g = host(c);
  HOUSES.forEach(({ who, at, men }, k) => {
    if (ready(c, k) || (c.tick + k * 7) % 15 || ![at, ...men.map((m) => m[1])].every(([x, y, z]) => hidden(g, x, y, z))) return;
    mark(c, 'set/' + k);
    c.act({ person: who, kind: 'neighbour', at });
    men.slice(0, men.length < 4 ? men.length : 2 + c.players.length).forEach(([unit, spot]) => c.act(one(key(k), unit, spot)));
    engage(c, key(k));
  });
}
function free(c: C, k: number) {
  if (freed(c, k)) return;
  mark(c, 'free/' + k);
  c.act({ signal: 'free/' + bars[k] });
  c.act(lines.freed[k]);
  c.act({ person: HOUSES[k].who, to: k === 2 ? FOOT : FRONT, pace: 'run' });
  c.act({ checkpoint: true });
}
/** Over the street and up her stairs. They know the house. */
function homewards(c: C, k: number) {
  const { counters } = c, { who, room } = HOUSES[k], h = c.person(who), up = [...(k === 2 ? IN.slice(IN.indexOf(FOOT)) : IN), room];
  if (!h || counters['room/' + k] !== undefined) return;
  // Whoever cannot get to the door in half a minute has gone another way.
  if (counters['stairs/' + k] === undefined && (flat(h.position, up[0]) < 1.6 || since(c, 'free/' + k) > 30)) mark(c, 'stairs/' + k);
  if (counters['stairs/' + k] !== undefined && go(c, who, 'way/' + k, up, 4.3)) { mark(c, 'room/' + k); c.act({ signal: 'room/' + who }); }
}
/** A few seconds beside somebody nobody watches any more is enough. */
function beside(c: C, k: number) {
  const h = c.person(HOUSES[k].who), near = h && up(c).some((p) => level(p.position, h.position) && flat(p.position, h.position) < 2.5), n = (c.counters['near/' + k] = near ? (c.counters['near/' + k] ?? 0) + 1 : 0);
  return n > 12;
}
/** The whole house has noticed. */
const wake = (c: C, k: number) => { if (mark(c, 'woke/' + k)) rise(c, key(k)); };
/** Off to somewhere else, as fast as they can, and nobody sees them again. */
function off(c: C, k: number, to: Vec3, pace: number) {
  const g = host(c), a = g.s.army, v = a.view;
  cast(c, key(k)).forEach((i, n) => {
    if (a.stun[i] || a.vy[i]) return;
    const there = seek(c, 'off/' + v.id[i], i, to, pace - n * 0.2);
    if (there) doing(c, i, 'duck');
    if (c.tick % 15 === 0 && (there || barAt([v.x[i], v.y[i], v.z[i]]) !== k) && (hidden(g, v.x[i], v.y[i], v.z[i]) || (there && c.players.every((p) => flat(p.position, to) > 24)))) g.runtime.retire(v.id[i]);
  });
}

// ---- The saloon. Music. While it plays they look at the machine, and when it stops they look round.
export const SONG = 9, SILENCE = 3.6;
/** Seconds into the song. Past its end nobody makes a sound. */
const ROUND = Math.round((SONG + SILENCE) * 30), ticks = (c: C) => Math.round(since(c, 'set/0') * 30);
export const song = (c: C) => (ticks(c) % ROUND) / 30;
function saloon(c: C) {
  const t = song(c), stops = t >= SONG, { counters } = c, round = Math.floor(ticks(c) / ROUND), men = HOUSES[0].men, here = up(c).filter((p) => barAt(p.position) === 0 && level(p.position, JUKE));
  if (hurt(c, key(0)) || here.some((p) => bang(c, p.position, 3))) wake(c, 0);
  const awake = counters['woke/0'] !== undefined, calm = freed(c, 0);
  if (!awake && !calm) {
    if (counters['song/n'] !== round) { counters['song/n'] = round; c.act({ signal: 'saloon/plays' }); }
    if (stops && counters['song/off'] !== round) { counters['song/off'] = round; c.act({ signal: 'saloon/stops' }); }
    if (here.some((p) => flat(p.position, JUKE) < 13)) { say(c, 'music', lines.music); }
    // Half a second to stand still in.
    const v = host(c).s.army.view, moves = stops && t > SONG + 0.7 && t < SONG + SILENCE - 0.4 && here.some((p) => Math.hypot(p.velocity[0], p.velocity[2]) > 0.9 && cast(c, key(0)).some((i) => flat(p.position, [v.x[i], 0, v.z[i]]) < 12 && !host(c).world.covered(v.x[i], v.y[i] + 1.5, v.z[i], p.position[0], p.position[1] + 1.3, p.position[2])));
    counters.moved = moves ? (counters.moved ?? 0) + 1 : 0;
    if (counters.moved > 9) { c.act(lines.stopped); wake(c, 0); }
    // Nobody dances into somebody and does not notice.
    if (here.some((p) => cast(c, key(0)).some((i) => flat(p.position, [v.x[i], 0, v.z[i]]) < 0.9))) wake(c, 0);
  }
  men.forEach(([, at], k) => {
    const beat = (t + k * 0.7) % 3, door: Vec3 = [-182.5, 0, 660];
    if (stops && !calm) play(c, key(0), k, [[0, 'stand', at, door]], 0);
    else play(c, key(0), k, [[0, 'cheer', by(at, 0.5 * Math.sin(k), 0.3), JUKE], [1.5, 'cheer', by(at, -0.4, -0.4 * Math.cos(k)), by(at, 2, k - 2)]], beat);
  });
  if (!freed(c, 0) && beside(c, 0) && (!awake || empty(c, 0))) free(c, 0);
}
// ---- The taproom. A generator. It is on the stage, for everybody to be afraid of, and nobody has dared to pull the cord.
function taproom(c: C) {
  const { counters } = c, here = up(c).filter((p) => barAt(p.position) === 1), runs = c.used('engine') || !!counters.pulls || counters['gen/moves'] !== undefined, v = host(c).s.army.view;
  if (runs && mark(c, 'engine') && c.used('engine')) c.act({ signal: 'engine/runs' });
  if (since(c, 'engine') > 3) free(c, 1);
  if (!runs && (hurt(c, key(1)) || here.some((p) => bang(c, p.position, 3)))) wake(c, 1);
  // They sit with their backs to the door and look at the thing. Whoever climbs over them is noticed.
  if (!runs && here.some((p) => cast(c, key(1)).some((i) => flat(p.position, [v.x[i], 0, v.z[i]]) < 1.1))) wake(c, 1);
  if (listing(c) && here.some((p) => flat(p.position, ENGINE) < 9)) say(c, 'cord', lines.cord);
  if (runs) {
    if (since(c, 'engine') < 1.1) cast(c, key(1)).forEach((i) => doing(c, i, 'duck', ENGINE));
    else { say(c, 'demon', lines.demon); off(c, 1, STREET, 4.6); }
    return;
  }
  HOUSES[1].men.forEach(([, at], k) => play(c, key(1), k, k === 1 ? [[0, 'pray', at, ENGINE]] : [[0, 'sit', at, ENGINE]], 0));
  if (counters['woke/1'] !== undefined && empty(c, 1) && beside(c, 1)) free(c, 1);
}
// ---- Harvers, downstairs. A drill. Three boys behind a table, who have been told what it does.
function harvers(c: C) {
  const { counters } = c, g = host(c), here = up(c).filter((p) => barAt(p.position) === 2 && level(p.position, TABLE) && flat(p.position, TABLE) < 12 && !g.world.covered(p.position[0], p.position[1] + 1.4, p.position[2], TABLE[0], TABLE[1] + 1.5, TABLE[2] - 1));
  if (!freed(c, 2) && hurt(c, key(2))) wake(c, 2);
  if (counters['woke/2'] !== undefined) { if (empty(c, 2) && beside(c, 2)) free(c, 2); return; }
  if (freed(c, 2)) {
    const t = since(c, 'free/2');
    if (t < 1.6) cast(c, key(2)).forEach((i) => doing(c, i, 'stand', here[0]?.position ?? FRONT));
    else {
      tell(c, 'boys/go');
      const v = g.s.army.view;
      cast(c, key(2)).forEach((i, n) => {
        const own = 'boys/' + v.id[i], leg = counters[own] ?? 0;
        if (t > 1.6 + n * 0.7 && (leg ? towards(c, i, OUT[Math.min(leg, OUT.length - 1)], 2.2) : seek(c, own + '/way', i, OUT[0], 2.2)) && leg < OUT.length) counters[own] = leg + 1;
        if (leg >= OUT.length) { doing(c, i, 'stand', STREET); if (hidden(g, v.x[i], v.y[i], v.z[i]) || (t > 60 && c.players.every((p) => flat(p.position, [v.x[i], 0, v.z[i]]) > 60))) g.runtime.retire(v.id[i]); }
      });
    }
    return;
  }
  const armed = here.some((p) => { const k = g.s.kit[g.s.players.indexOf(p)]; return !!(k.frame.buttons & (Button.aim | Button.fire | Button.throwItem | Button.melee)); }), shot = here.some((p) => bang(c, p.position, 3));
  // It only counts while nobody points anything at them.
  if (here.length && !armed && !shot) counters.talk = (counters.talk ?? 0) + 1;
  else if (armed || shot) { if ((counters.talk ?? 0) > 60) say(c, 'putdown', lines.putDown); counters.talk = Math.min(counters.talk ?? 0, 60); }
  const t = (counters.talk ?? 0) / 30, who = here[0]?.position ?? FRONT;
  lines.talk.forEach(([at, line], n) => { if (t > at) say(c, 'talk' + n, line); });
  HOUSES[2].men.forEach(([, at], k) => play(c, key(2), k, here.length ? (t > 7 + k ? [[0, 'stand', at, who]] : [[0, k === 1 ? 'shout' : 'salute', at, who], [2, 'salute', at, who]]) : [[0, 'duck', at, HOUSES[2].at]], here.length ? t % 5 : 0));
  if (t > TALKED) free(c, 2);
}
export const TALKED = 11.5;
/** Through the door of the back room, between the tables, out of the front door and past the column of the porch: each point lies in the middle of the way that is free. */
const OUT: Vec3[] = [[-157, -25.9, 649.5], [-157, -25.9, 652], [-155.4, -25.9, 655.4], [-155.2, -25.9, 661.8], [-154.5, -25.9, 662.8], [-154.5, -25.9, 667], [-150, -26, 676]];
// ---- The Barfish kitchen. An oven that speaks. Once, and they come to look. Once more, when they stand in front of it.
function barfish(c: C) {
  const { counters } = c, here = up(c).filter((p) => barAt(p.position) === 3), v = host(c).s.army.view, men = cast(c, key(3));
  if (counters['oven/runs'] === undefined && (hurt(c, key(3)) || here.some((p) => bang(c, p.position, 3)) || here.some((p) => men.some((i) => flat(p.position, [v.x[i], 0, v.z[i]]) < 1.5)))) wake(c, 3);
  const awake = counters['woke/3'] !== undefined;
  if (awake && counters['oven/runs'] === undefined) { if (empty(c, 3) && beside(c, 3)) free(c, 3); return; }
  if (here.some((p) => flat(p.position, PANEL) < 7)) say(c, 'button', lines.button);
  if (c.used('panel') && mark(c, 'oven/from')) { c.act({ signal: 'oven/speaks' }); c.act(lines.oven); }
  // The second time only works with somebody there to hear it.
  if (since(c, 'oven/from') > 4 && men.every((i) => flat([v.x[i], 0, v.z[i]], OVEN) < 4.4) && mark(c, 'panel/again')) c.act({ setProp: 'again', active: true });
  if (c.used('again') && mark(c, 'oven/runs')) { c.act({ signal: 'oven/speaks' }); c.act(lines.done); }
  if (since(c, 'oven/runs') > 3) free(c, 3);
  const runs = since(c, 'oven/runs'), t = since(c, 'oven/from');
  if (runs >= 0) { if (runs < 0.7) men.forEach((i) => doing(c, i, 'duck', OVEN)); else { say(c, 'oven2', lines.oven2); off(c, 3, YARD, 4.8); } return; }
  if (t > 3) say(c, 'spoke', lines.spoke);
  HOUSES[3].men.forEach(([, at], k) => {
    const front = by(OVEN, [1.4, 0.3, 2, 1][k], [1.8, 2.3, 2.6, 3][k]);
    // They wait there, in case it says something else.
    play(c, key(3), k, t >= 0 ? [[0, 'stand', undefined, OVEN], [1 + k * 0.5, 'stand', front, OVEN], [8, k ? 'salute' : 'work', front, OVEN]] as Step[] : [[0, k % 2 ? 'eat' : 'sit', at, HOUSES[3].men[k % 2 ? 0 : 1][1]]], Math.max(0, t), 1.9);
  });
}
// ---- Root Collar. A telephone, another telephone. He has three hundred of them, and he rings whoever comes in.
function root(c: C) {
  const { counters } = c, n = counters.calls ?? 0;
  PHONES.forEach((at, k) => {
    const id = 'ring' + k, on = k === n && c.tick % 30 === 0 && !freed(c, 4);
    if (on && !c.prop(id)?.active && !c.used(id)) c.act({ setProp: id, active: true });
    if (on && c.near(at, 26) && Math.floor(c.tick / 30) % 3 === 0) c.act({ signal: 'calls/' + k });
    if (k === n && c.used(id)) { counters.calls = n + 1; c.act({ signal: 'calls/up' + k }); c.act(lines.calls[k][0]); counters.call = c.tick; }
  });
  for (let k = 0; k < n; k++) if (k < n - 1 || since(c, 'call') > 2.2) say(c, 'call' + k, lines.calls[k][1]);
  if (beside(c, 4)) free(c, 4);
}

// ---- All five
/** Where to go next: what is closest, and then that one until it is done. */
export function goal(c: C): Vec3 {
  const { counters } = c;
  if (count(c) >= NEEDED) return toHers(c);
  const p = up(c)[0], inside = p ? barAt(p.position) : -1;
  const spot = (k: number): Vec3 => inside !== k ? DOORS[k] : [HOUSES[0].at, counters['woke/1'] === undefined ? ENGINE : HOUSES[1].at, counters['woke/2'] === undefined ? by(TABLE, -0.5, 4.4) : HOUSES[2].at, counters['woke/3'] === undefined ? by(PANEL, -0.4, 0) : HOUSES[3].at, PHONES[counters.calls ?? 0] ?? HOUSES[4].at][k];
  const now = counters['list/next'];
  // Whoever has walked into another one means that one.
  const open = (k: number) => k >= 0 && ready(c, k) && !freed(c, k);
  if (inside >= 0 && inside !== now && open(inside) && level(p.position, HOUSES[inside].at, 3)) return spot((counters['list/next'] = inside));
  if (now !== undefined && open(now)) return spot(now);
  let best = -1;
  if (p) for (let k = 0; k < HOUSES.length; k++) if (open(k) && (best < 0 || flat(p.position, HOUSES[k].at) < flat(p.position, HOUSES[best].at))) best = k;
  if (best < 0) return toHers(c);
  counters['list/next'] = best;
  return spot(best);
}
export function houses(c: C) {
  if (listing(c)) {
    setUp(c);
    const on = ready(c, 1) && !c.used('engine') && !freed(c, 1);
    if (c.prop('engine') && c.prop('engine')!.active !== on) c.act({ setProp: 'engine', active: on });
    if (ready(c, 3) && mark(c, 'panel/on')) c.act({ setProp: 'panel', active: true });
  }
  [saloon, taproom, harvers, barfish, root].forEach((does, k) => { if (ready(c, k)) does(c); if (freed(c, k)) homewards(c, k); });
}
/** Whoever is set down later in the evening finds three of them in her room. */
export function already(c: C, n: number) {
  for (const k of [2, 1, 0].slice(0, n)) if (!freed(c, k)) {
    for (const s of ['set/', 'free/', 'stairs/', 'room/']) mark(c, s + k);
    c.act({ person: HOUSES[k].who, kind: 'neighbour', at: HOUSES[k].room });
    c.act({ signal: 'free/' + bars[k] });
  }
}
export const props = [
  { id: 'engine', at: by(ENGINE, 0, 0) as Vec3, via: 'use' as const, radius: 2.3, says: 'Hold: pull the cord', work: 1.5, actions: [] as Action[] },
  { id: 'generator', at: by(ENGINE, 0, 0) as Vec3, via: 'use' as const, radius: 2.3, says: 'Hold: drag it', heavy: { to: OUTSIDE, within: 1.2 }, actions: [] as Action[] },
  ...[0, 1, 2].map((k) => ({ id: 'pull' + k, at: by(OUTSIDE, 0, 0) as Vec3, via: 'use' as const, radius: 2.3, says: 'Hold: pull the cord', work: [1.2, 1.8, 2.5][k], actions: [] as Action[] })),
  { id: 'panel', at: PANEL, via: 'use' as const, radius: 2.2, says: 'Press the green one', actions: [] as Action[] },
  { id: 'again', at: PANEL, via: 'use' as const, radius: 2.2, says: 'Press it again', actions: [] as Action[] },
  ...PHONES.map((at, k) => ({ id: 'ring' + k, at: [at[0], at[1] + 0.8, at[2]] as Vec3, via: 'use' as const, radius: 2.2, says: 'Pick up', actions: [] as Action[] })),
  { id: 'wedge', at: WEDGE, via: 'use' as const, radius: 1.7, says: 'Hold: knock it out', work: 1, actions: [] as Action[] },
  { id: 'taper', at: DARK, via: 'use' as const, radius: 0.1, actions: [] as Action[] },
  { id: 'beam', at: WAY[0], via: 'use' as const, radius: 0.1, actions: [] as Action[] },
];
export const off0: Action[] = props.map((p) => ({ setProp: p.id, active: false }));

// ---- Her room, afterwards. She needs the fuse, so it is dark, and whoever comes up those stairs carries a candle.
export const WIRES = 56;
/** Seconds of work she has done. Each of them more takes some of it off her. Nobody works with a soldier at their elbow. */
export const wired = (c: C) => (c.counters.wires ?? 0) / 30;
export const wires = (c: C) => WIRES - 5 * Math.max(0, count(c) - NEEDED);
export function wire(c: C) {
  const { counters } = c, a = host(c).s.army, v = a.view;
  if (mark(c, 'wire')) { c.act({ signal: 'wire/dark' }); c.act(lines.dark); }
  let close = false;
  for (let i = 0; i < v.count && !close; i++) close = a.hp[i] > 0 && !v.pose[i] && Math.abs(v.y[i] - HERS[1]) < 2 && flat([v.x[i], 0, v.z[i]], HERS) < 3.2;
  counters.elbow = close ? (counters.elbow ?? 0) + 1 : 0;
  if (close) say(c, 'elbow', lines.elbow);
  // After ten seconds of that she goes on with one hand.
  if ((!close || (counters.elbow > 300 && c.tick % 3 === 0)) && up(c).some((p) => flat(p.position, HERS) < 16 || barAt(p.position) === 2)) counters.wires = (counters.wires ?? 0) + 1;
  const n = climbers(c, wired(c), wires(c));
  if (n > 0) say(c, 'candles', lines.candles);
  if (counters['beam/s'] > 9) say(c, 'all', lines.procession);
  if (wired(c) > wires(c) / 2) say(c, 'half', lines.half);
}

// ---- The generator. Her cable ends at the front door of the taproom, and the thing stands on the stage at the other end of it.
// It has to be dragged out: one can do it, two do it almost twice as fast, and meanwhile somebody looks after the door. One of
// those who were freed comes down to push. That is slow, but it gets there even if nobody else takes hold of it.
/** Off the stage, between the tables, out of the door. It goes north all the way. */
export const TRACK: Vec3[] = [ENGINE, [-168.6, -25.4, 647], [-168.05, -25.4, 650], [-168.05, -25.4, 660], [-168.35, -25.4, 662.2], [-168.4, -25.4, 664], [-169.95, -25.4, 664.9], [-169.95, -25.4, 666.7], OUTSIDE];
const PUSH = 0.6, BACK: Vec3 = [-169.2, -25.4, 637];
const machine = (c: C) => host(c).s.props.find((p) => p.id === 'generator')!;
export const isOut = (c: C) => c.used('generator');
/** Where to go for it: the nearest door, then the thing itself, and out with it as soon as somebody has hold of it. */
export function haulTo(c: C): Vec3 {
  const at = machine(c).position, p = nearest(c, 'way/haul', at);
  if (since(c, 'gen/held') >= 0 && since(c, 'gen/held') < 2) return barred(c) ? nextTo(c, at, TRACK) : OUTSIDE;
  // The front door is wedged, and he is on one side of it and the thing on the other.
  if (p && barred(c) && p.position[2] > 665.6 !== at[2] > 665.6 && flat(p.position, SILL_B) > 1.6) return [...SILL_B];
  if (!p || barAt(p.position) === 1 || (at[2] > 658 && p.position[2] > 660)) return [...at];
  return p.position[2] < 643 ? BACK : DOORS[1];
}
export function drag(c: C) {
  const { counters } = c, g = host(c), { world } = g, it = machine(c);
  if (isOut(c)) return;
  if (mark(c, 'gen')) {
    // Whoever has had it running this evening: it did not like the cold.
    if (c.used('engine')) c.act({ signal: 'engine/stops' });
    c.act({ setProp: 'engine', active: false });
    c.act({ setProp: 'generator', active: true });
    counters['gen/who'] = [1, 0, 2, 3, 4].find((k) => freed(c, k)) ?? 0;
    for (const key of ['stairs/', 'room/']) mark(c, key + counters['gen/who']);
  }
  // Four pulled it into a corner of the taproom, each his own way, and held on to it there for the rest of the evening. Whoever gets it no
  // nearer to the door for fifteen seconds has it taken out of his hands, and then it goes there at her pace, by itself.
  if (counters['gen/px'] !== undefined) {
    for (const p of c.players) if (p.dragging === 'generator') letGo(g, p);
    // A hand on it for one step has already pulled it back to that player.
    it.position = [counters['gen/px'], counters['gen/py'], counters['gen/pz']];
  }
  const at = it.position, next = nextTo(c, at, TRACK), far = Math.max(0.01, flat(at, next)), dx = (next[0] - at[0]) / far, dz = (next[2] - at[2]) / far;
  const left = flat(at, OUTSIDE);
  if (counters['gen/best'] === undefined || left < counters['gen/best'] - 0.4) { counters['gen/best'] = left; counters['gen/slow'] = 0; }
  else if (counters['gen/held'] !== undefined && up(c).some((p) => flat(p.position, at) < 9)) counters['gen/slow']++;
  const taken = counters['gen/taken'] !== undefined || (counters['gen/slow'] > 450 && mark(c, 'gen/taken'));
  if (c.players.some((p) => p.dragging === 'generator')) counters['gen/held'] = c.tick;
  // Between two boards there is a gap of two millimetres, and whoever puts his foot right there while he pulls is in it up to the knee.
  for (const p of c.players) if (p.dragging === 'generator' && p.position[1] < at[1] - 0.25) {
    const floor = Math.max(...[-0.05, 0.05].map((d) => world.groundHeight(p.position[0], p.position[2] + d, at[1] + 0.2)));
    if (floor > p.position[1] + 0.25) p.position = [p.position[0], floor, p.position[2] + 0.05];
  }
  // Down from her room, along the houses and in by the front door. From then on behind it, with both hands.
  const { who } = HOUSES[counters['gen/who']], h = c.person(who);
  if (h && counters['gen/there'] === undefined) {
    if (mark(c, 'gen/from')) [counters['gen/x'], counters['gen/y'], counters['gen/z']] = h.position;
    const from: Vec3 = [counters['gen/x'], counters['gen/y'], counters['gen/z']], inside = barAt(from) === 1;
    const way = [from, ...(inside ? [] : [...(from[1] > -23 ? [...IN].reverse() : [IN[0]]), ...CROSS, ...[...TRACK].reverse().filter((p) => p[2] > at[2] + 1 && p !== OUTSIDE)])];
    if (go(c, who, 'gen/way', way, 4.3) || flat(h.position, at) < 1.6) mark(c, 'gen/there');
  } else if (h) {
    // At first her back is against the partition. Reach for the machine
    // from closer in until it rolls off the boards.
    const back = Math.min(1, 0.66 + Math.max(0, at[2] - ENGINE[2]));
    const a = g.s.army, v = a.view, x = at[0] - dx * back - h.position[0], z = at[2] - dz * back - h.position[2], d = Math.hypot(x, z), step = Math.min(1, 3 / 30 / Math.max(0.01, d));
    let close = false;
    for (let i = 0; i < v.count && !close; i++) close = a.hp[i] > 0 && !v.pose[i] && Math.abs(v.y[i] - at[1]) < 2 && flat([v.x[i], 0, v.z[i]], h.position) < 3;
    // After ten seconds of that she goes on with one hand.
    counters['gen/elbow'] = close ? (counters['gen/elbow'] ?? 0) + 1 : 0;
    // When the generator turns the corner its handle swings through a
    // wider arc. She sidesteps round the post, never onto its top.
    for (const angle of [0, 0.42, -0.42, 0.86, -0.86, 1.32, -1.32]) {
      const co = Math.cos(angle), si = Math.sin(angle);
      const X = h.position[0] + (x * co - z * si) * step, Z = h.position[2] + (x * si + z * co) * step;
      // The boards at the starting end are 66 cm high. Test the step
      // under the leading foot as well as the middle of the stance.
      const boards = Z < 646.8, top = h.position[1] + (boards ? 0.7 : 0.35);
      let y = world.groundHeight(X, Z, top);
      if (boards) y = Math.max(y, world.groundHeight(X, Z - 0.24, top));
      if (Math.abs(y - h.position[1]) > (boards ? 0.68 : 0.4) || world.blocked(X, y + 0.15, Z, 0.22, 1.5)) continue;
      h.position = [X, y, Z];
      break;
    }
    // Somebody pulled it aside, between tables or against a wall, and there is no room behind it. She does not stand there for the rest of
    // the evening: after three seconds she takes it by whatever she can reach, and after eight it is dragged on in any case.
    const far = counters['gen/far'] = d < 0.6 ? 0 : (counters['gen/far'] ?? 0) + 1, reaches = d < 0.6 || (far > 90 && flat(h.position, at) < 2.2) || far > 240 || taken;
    if (reaches && (!close || (counters['gen/elbow'] > 300 && c.tick % 3 === 0)) && since(c, 'gen/held') !== 0 && up(c).some((p) => flat(p.position, at) < 9)) {
      const k = PUSH / 30, to: Vec3 = [at[0] + dx * k, 0, at[2] + dz * k];
      it.position = [to[0], Math.max(world.groundHeight(to[0], to[2], at[1] + 0.45), at[1] - 0.25), to[2]];
    }
    if (up(c).some((p) => flat(p.position, at) < 7)) say(c, 'gen/push', lines.push(who));
  }
  if (taken) [counters['gen/px'], counters['gen/py'], counters['gen/pz']] = it.position;
  if (at[2] > ENGINE[2] + 0.6) { mark(c, 'gen/moves'); first(c); }
  // Heard for as long as it moves, and from where it is.
  g.s.props.find((p) => p.id === 'engine')!.position = [...it.position];
  if (c.tick % 40 === 0) {
    if (Math.abs(at[2] - (counters['gen/last'] ?? ENGINE[2])) > 0.3) c.act({ signal: 'engine/drags' });
    counters['gen/last'] = at[2];
  }
  // It screams on the floorboards, and that is heard outside.
  if (counters['gen/moves'] !== undefined) {
    door(c, at, counters['gen/there'] !== undefined || !h);
    if (counters['door/looks'] !== undefined) say(c, 'loud', lines.loud);
  }
  if (flat(it.position, OUTSIDE) < 1.2) arrive(c);
}
/** It stands at the door, and her cable is in it. */
function arrive(c: C) {
  const g = host(c), k = g.mission.props!.findIndex((p) => p.id === 'generator');
  if (!g.s.props[k].active) c.act({ setProp: 'generator', active: true });
  g.runtime.activate(k);
  for (const id of ['generator', 'engine']) g.s.props.find((p) => p.id === id)!.position = [...OUTSIDE];
}
/** Whoever is set down later in the evening finds it there. */
export const brought = (c: C) => { if (!isOut(c)) arrive(c); };

/** Where to go for the cord. In the corner beside the front door the straight way is a wall. From there the way leads out through the doorway. */
const LEE: Vec3 = [-167.2, -25.6, 667.2];
export function cordAt(c: C): Vec3 {
  const p = nearest(c, 'way/cord', OUTSIDE)?.position;
  return p && Math.abs(p[1] - OUTSIDE[1]) < 1.5 && p[0] > -175 && p[0] < -170.5 && p[2] > 663.5 && p[2] < 666 ? [...LEE] : [...OUTSIDE];
}

// ---- The cord. Every pull lights the star over the roofs for a second, and shows them who is out there. The third pull catches. See dark.ts.
/** Seconds until the cord is back: long enough for them to come half way, and half of it for the rest. */
export const PULLS = 3, REST = 8;
export const caught = (c: C) => (c.counters.pulls ?? 0) >= PULLS && since(c, 'pull') > 1.6;
export function power(c: C) {
  const { counters } = c, a = host(c).s.army, v = a.view, n = counters.pulls ?? 0;
  brought(c);
  swing(c);
  if (mark(c, 'power')) { out(c); c.act({ setProp: 'engine', active: false }); c.act(lines.plugged); }
  for (let k = 0; k < PULLS; k++) {
    const id = 'pull' + k, on = k === n && !c.used(id) && (n === 0 || since(c, 'pull') > (n === 1 ? REST : REST / 2 + c.players.length - 1));
    if (c.prop(id)!.active !== on && !c.used(id)) c.act({ setProp: id, active: on });
    if (k !== n || !c.used(id)) continue;
    counters.pulls = k + 1;
    counters.pull = c.tick;
    c.act({ signal: k < PULLS - 1 ? 'engine/coughs' : 'engine/runs' });
    c.act(lines.pulls[k]);
    // Nobody of theirs has ever seen a hundred bulbs at once.
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.boss[i]) a.stun[i] = Math.max(a.stun[i], 40);
  }
  if (n === 1 && since(c, 'pull') > 1.4) say(c, 'saw', lines.saw);
  dark(c, OUTSIDE, counters.pulls ?? 0, since(c, 'pull'));
}
