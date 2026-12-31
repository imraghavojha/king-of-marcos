import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since } from '../06-home-court/host.ts';
import { cue, flat, move, on, pressed, up, violence } from '../06-home-court/small.ts';
import { launch } from './quiet.ts';
import { areas, LAKE } from './places.ts';
import { say, still, told } from './talk.ts';

// Somebody is still out there. The old skipper has been taking people across all morning, and he steers by the very lamp they have come to
// put out. So does everybody else on this lake. While he is on his way it has to burn, and while a bell comes nearer it has to be dark. With friends it
// goes on while the cabin is out over the lake: whoever has stayed below has a hand on the shutter.
type C = MissionContext;
/** From the bend to the shore below the lamp. */
export const ROAD: Vec3[] = [[538, LAKE, -262], [548, LAKE, -206], [566, LAKE, -166], [571, LAKE, -152]];
/** And they, out of the open lake. */
const THEIRS: Vec3 = [512, LAKE, -140], TURN: Vec3 = [558, LAKE, -150];
const LEGS = ROAD.slice(1).map((b, i) => flat(ROAD[i], b));
export const FAR = LEGS.reduce((a, b) => a + b, 0);
/** Seconds a bell of theirs can be heard, and how long they look at a light before they are sure. */
export const RINGS = 6, SURE = 5.5;
/** When the first one comes, and from one to the next: with friends, one of whom may stay, for somebody who comes down from the tower first, and for whoever is there anyhow. */
export const FRIENDS = [14, 22] as const, HIGH_UP = [24, 15] as const, BESIDE = [11, 15] as const;
/** The third one is not theirs any more, so many seconds after its first stroke. While friends are on their way out over the lake it waits for them to get there. */
const THIRD = 2, TAKEN = 4;
/** Metres a second with a light to go by and without one, and how far out he waits for the third bell. */
const ROWS = 3.3, DRIFTS = 0.35, OUT = 9;
/** Nobody waits for ever. After so long he has found the shore by himself. */
const BLIND = 100;
export function onRoad(m: number): Vec3 {
  let i = 0;
  while (i < LEGS.length - 1 && m > LEGS[i]) m -= LEGS[i++];
  const u = Math.min(1, m / LEGS[i]), a = ROAD[i], b = ROAD[i + 1];
  return [a[0] + (b[0] - a[0]) * u, LAKE, a[2] + (b[2] - a[2]) * u];
}
export const lit = (c: C) => c.counters['call/covered'] === undefined;
/** It stands still while nobody is down here to hear them: nobody loses it by having gone up. */
const clock = (c: C) => { const k = c.counters, t = (k['call/clock'] ?? 0) / 30 - (k['call/first'] ?? 0), n = Math.max(0, Math.floor(t / (k['call/every'] ?? 1))); return { n, into: t - n * (k['call/every'] ?? 1) }; };
const over = (c: C) => c.counters['call/lands'] !== undefined || c.counters['call/taken'] !== undefined;
/** Whether it is their turn now. Once they have come there is nobody left to ring, and once they have been fetched neither. */
export const theyRing = (c: C) => { const { into } = clock(c); return c.counters['call/runs'] === 1 && !c.counters['call/wait'] && !over(c) && into >= 0 && into < RINGS; };
export const isIn = (c: C) => told(c, 'nine') || since(c, 'call/home') > 7;
/** It begins on the water, whether anybody stands at the lamp or not. */
export function calls(c: C, [first, every]: readonly [number, number]) { if (mark(c, 'call')) { c.counters['call/first'] = first; c.counters['call/every'] = every; } }
/** Everybody has been up there. The next bell gives them time to come down. */
export function descend(c: C) {
  const k = c.counters;
  if (!mark(c, 'call/descend')) return;
  if (k.call === undefined) return calls(c, HIGH_UP);
  const { into } = clock(c);
  k['call/wait'] = Math.max(0, Math.round((HIGH_UP[0] - (into < 0 ? -into : k['call/every'] - into)) * 30));
}

export function call(c: C, runs = true) {
  const k = c.counters;
  if (k['call/home'] !== undefined) return on(c, 'flap', false);
  if (k.call === undefined) return;
  k['call/runs'] = runs || k['call/taken'] !== undefined ? 1 : 0;
  if (k['call/wait'] > 0) k['call/wait']--;
  else if (k['call/runs']) k['call/clock'] = (k['call/clock'] ?? 0) + 1;
  const t = since(c, 'call'), { n, into } = clock(c), ring = theyRing(c);
  // The hand on the shutter.
  on(c, 'flap', t > 1);
  if (pressed(c, 'flap') && !(since(c, 'call/hand') < 0.4 && since(c, 'call/hand') >= 0)) {
    k['call/hand'] = c.tick;
    if (lit(c)) { k['call/covered'] = c.tick; cue(c, 'call/dark'); } else { delete k['call/covered']; cue(c, 'call/lit'); }
  }
  // He knocks three slow and two quick, until he has heard the second bell and what comes after it. From then on he only looks. In the dark he lets it drift.
  if (runs && !ring && !over(c) && n < 1 && k['call/knocking'] !== Math.floor(t / 4.5)) { k['call/knocking'] = Math.floor(t / 4.5); cue(c, 'call/knock'); }
  const free = over(c) || t > BLIND;
  k['call/m'] = Math.min(free ? FAR : FAR - OUT, (k['call/m'] ?? 0) + (!k['call/runs'] ? 0 : t > BLIND || k['call/taken'] !== undefined ? 3 : t < 2 ? 0 : lit(c) ? ROWS : DRIFTS) / 30);
  if (c.tick % 3 === 0) move(c, 'ferry', onRoad(k['call/m']));
  // A bell, and a lamp under it. It comes nearer for as long as it has something to steer by, and drops back when it has not.
  on(c, 'others', ring);
  if (ring) {
    if (mark(c, 'call/round/' + n)) { cue(c, 'call/bell'); k['call/turns'] = 0; }
    else if (Math.round(into * 30) % 75 === 0) cue(c, 'call/bell');
    // Two seconds to get a hand on it.
    if (into > 2 && lit(c)) k['call/near'] = (k['call/near'] ?? 0) + 1 / 30;
    else if (!lit(c)) k['call/near'] = Math.max(0, (k['call/near'] ?? 0) - 1 / 30);
    if (!lit(c) && !k['call/turns']) { k['call/turns'] = 1; cue(c, 'call/turns'); }
    if (violence(c, areas.lamp.center, 30)) k['call/near'] = SURE + 1;
  }
  // Whoever was late once has it made up for by the next time, and whoever never comes has not.
  else if (!over(c) && c.tick % 30 === 0) k['call/near'] = Math.max(0, (k['call/near'] ?? 0) - 0.15);
  const near = Math.min(1, (k['call/near'] ?? 0) / SURE), bell: Vec3 = [THEIRS[0] + (TURN[0] - THEIRS[0]) * near, LAKE, THEIRS[2] + (TURN[2] - THEIRS[2]) * near];
  if (c.tick % 3 === 0) move(c, 'others', bell);
  // Whatever is loud on this lake is found. It has been on its way since the second one.
  if (n >= 1 && runs && !over(c)) { k['deep/heeds'] = c.tick; k['heeds/x'] = bell[0]; k['heeds/z'] = bell[2]; if (ring && into > 3 && mark(c, 'call/heard')) cue(c, 'deep/turns'); }
  if (ring && n >= THIRD && (c.id !== 'ride' || since(c, 'cable/there') > 0) && into > TAKEN && near < 1 && mark(c, 'call/taken')) {
    k['deep/x'] = bell[0]; k['deep/z'] = bell[2];
    c.act({ moveProp: 'taken', at: bell });
    cue(c, 'deep/takes');
    on(c, 'others', false);
  }
  // And he comes in without a sound, and nobody makes one.
  if (k['call/taken'] !== undefined) still(c, 1);
  if (near >= 1 && mark(c, 'call/lands')) {
    cue(c, 'call/lands');
    on(c, 'others', false);
    // One more than there are of us down here. The others may be hanging over the lake.
    const here = up(c).filter((p) => flat(p.position, areas.lamp.center) < 60 && p.position[1] < areas.lamp.center[1] + 3).length;
    // Out of the fog, further off than anybody sees.
    launch(c, 'lured', [TURN[0] - 46, LAKE, TURN[2]], -Math.PI / 2, (['lantern', 'lantern', 'lantern', 'lantern'] as const).slice(0, 1 + Math.max(1, Math.min(3, here))));
    // Land past the reeds. The old approach put the patrol's stern
    // across the ferry bow just as the first passenger stepped over.
    c.act({ patrol: 'lured', route: [[552, LAKE, -140], [568, LAKE, -138]], speed: 7 });
  }
  if (since(c, 'call/lands') > 4 && mark(c, 'call/fight')) c.act({ group: 'lured', pose: 'join' });
  // There.
  if (k['call/m'] >= FAR) { mark(c, 'call/home'); delete k['call/covered']; cue(c, 'call/home'); on(c, 'others', false); }
}
/** What they say about it, once each. */
export function talks(c: C) {
  const k = c.counters, t = since(c, 'call'), ring = theyRing(c), { n } = clock(c), home = since(c, 'call/home');
  if (t > 1.2 && k['call/runs'] && n < 1 && !ring) say(c, 'pole', { fresh: 6 });
  if (told(c, 'pole') && k['call/runs'] && !ring && home < 0) say(c, 'steers', { fresh: 6 });
  if (ring) say(c, 'cover', { shout: true, fresh: 2 });
  if (!ring && !over(c) && !lit(c) && k['call/round/0'] !== undefined && n < 1 && k['call/runs']) say(c, 'open');
  if (!ring && !over(c) && k['call/round/1'] !== undefined) say(c, 'hears');
  if (since(c, 'call/lands') >= 0) say(c, 'lands');
  // Not before the others are down from the rope: they need it as well.
  if (home > 1.5 && c.id !== 'ride') say(c, 'nine', { fresh: 99 });
}
