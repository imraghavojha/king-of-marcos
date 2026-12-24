import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { cue, flat, move, on, pressed, violence } from '../06-home-court/small.ts';
import { launch } from './quiet.ts';
import { areas, LAKE } from './places.ts';
import { lines } from './lines.ts';

// Somebody is still out there. The old skipper has been taking people across all morning, and he steers by the very lamp they have come to
// put out. So does everybody else on this lake. While he knocks on his boat it has to burn, and while a bell comes nearer it has to be dark.
type C = MissionContext;
/** From the bend to the shore below the lamp. */
export const ROAD: Vec3[] = [[538, LAKE, -262], [548, LAKE, -206], [566, LAKE, -166], [571, LAKE, -152]];
/** And they, out of the open lake. */
const THEIRS: Vec3 = [512, LAKE, -140], TURN: Vec3 = [558, LAKE, -150];
const LEGS = ROAD.slice(1).map((b, i) => flat(ROAD[i], b));
export const FAR = LEGS.reduce((a, b) => a + b, 0);
/** One round: he knocks, and then they ring. And how long they look at a light before they are sure. */
export const KNOCKS = 11, ROUND = 18, FIRST = 6, SURE = 5.5;
/** Nobody waits for ever. After so long he has found the shore by himself. */
const BLIND = 125;
export function onRoad(m: number): Vec3 {
  let i = 0;
  while (i < LEGS.length - 1 && m > LEGS[i]) m -= LEGS[i++];
  const u = Math.min(1, m / LEGS[i]), a = ROAD[i], b = ROAD[i + 1];
  return [a[0] + (b[0] - a[0]) * u, LAKE, a[2] + (b[2] - a[2]) * u];
}
export const lit = (c: C) => c.counters['call/covered'] === undefined;
/** The third time both come at once, and he has to be left knocking. */
export const BOTH = 2;
const round = (c: C) => Math.floor((since(c, 'call') - FIRST) / ROUND);
/** Whether it is their turn now. Once they have come there is nobody left to ring. */
export const theyRing = (c: C) => { const t = since(c, 'call') - FIRST; return t > 0 && c.counters['call/lands'] === undefined && t % ROUND > KNOCKS; };
export const isIn = (c: C) => since(c, 'call/home') > 5.5;

export function call(c: C) {
  const k = c.counters;
  if (k['call/home'] !== undefined) return on(c, 'flap', false);
  mark(c, 'call');
  const t = since(c, 'call'), into = (t - FIRST) % ROUND, ring = theyRing(c);
  // The hand on the shutter.
  on(c, 'flap', t > 1);
  if (pressed(c, 'flap') && !(since(c, 'call/hand') < 0.4 && since(c, 'call/hand') >= 0)) {
    k['call/hand'] = c.tick;
    if (lit(c)) { k['call/covered'] = c.tick; cue(c, 'call/dark'); } else { delete k['call/covered']; cue(c, 'call/lit'); }
  }
  // He knocks three slow and two quick, and moves only while he sees where to. In the dark he lets it drift.
  if (t > 2 && (!ring || round(c) === BOTH) && k['call/knocking'] !== Math.floor((t - 2) / 4.5)) { k['call/knocking'] = Math.floor((t - 2) / 4.5); cue(c, 'call/knock'); }
  k['call/m'] = Math.min(FAR, (k['call/m'] ?? 0) + (t > BLIND ? 5 : t < FIRST - 2 ? 0 : lit(c) ? 2.8 : 0.35) / 30);
  if (c.tick % 3 === 0) move(c, 'ferry', onRoad(k['call/m']));
  // A bell, and a lamp under it. It comes nearer for as long as it has something to steer by, and drops back when it has not.
  on(c, 'others', ring);
  if (ring) {
    if (mark(c, 'call/round/' + round(c))) { cue(c, 'call/bell'); k['call/turns'] = 0; }
    else if (Math.round((into - KNOCKS) * 30) % 75 === 0) cue(c, 'call/bell');
    // Two seconds to get a hand on it.
    if (into > KNOCKS + 2 && lit(c)) k['call/near'] = (k['call/near'] ?? 0) + 1 / 30;
    if (!lit(c) && !k['call/turns']) { k['call/turns'] = 1; cue(c, 'call/turns'); }
    if (violence(c, areas.lamp.center, 30)) k['call/near'] = SURE + 1;
  }
  const near = Math.min(1, (k['call/near'] ?? 0) / SURE);
  if (c.tick % 3 === 0) move(c, 'others', [THEIRS[0] + (TURN[0] - THEIRS[0]) * near, LAKE, THEIRS[2] + (TURN[2] - THEIRS[2]) * near]);
  if (near >= 1 && mark(c, 'call/lands')) {
    cue(c, 'call/lands');
    c.act(lines.lands);
    on(c, 'others', false);
    launch(c, 'lured', [TURN[0] - 10, LAKE, TURN[2]], -Math.PI / 2, (['lantern', 'lantern', 'lantern', 'lantern'] as const).slice(0, 1 + Math.min(3, c.players.length)));
    c.act({ patrol: 'lured', route: [[568, LAKE, -148]], speed: 3 });
  }
  if (since(c, 'call/lands') > 4 && mark(c, 'call/fight')) c.act({ group: 'lured', pose: 'join' });
  // There.
  if (k['call/m'] >= FAR && !ring) { mark(c, 'call/home'); delete k['call/covered']; cue(c, 'call/home'); c.act(lines.nine); on(c, 'others', false); }
}
/** What they say about it, once each. */
export function told(c: C) {
  const t = since(c, 'call'), ring = theyRing(c);
  if (t > 3.2 && mark(c, 'say/pole')) c.act(lines.pole);
  if (t > FIRST + 1 && mark(c, 'say/steers')) c.act(lines.steers);
  if (ring && mark(c, 'say/cover')) c.act(lines.cover);
  if (ring && round(c) === BOTH && mark(c, 'say/both')) c.act(lines.both);
  if (!ring && !lit(c) && t > FIRST + ROUND + 1 && mark(c, 'say/open')) c.act(lines.open);
}
