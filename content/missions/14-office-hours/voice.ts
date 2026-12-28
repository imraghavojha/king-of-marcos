import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { ended } from './bench.ts';
import { FLAGMAN } from './life.ts';
import { fired, forging, printing, stored } from './works.ts';

// Who speaks, and when. The screen shows the last sentence only, and the voices wait for each other, so two sentences in the same second are
// one that nobody can read and one that comes after the thing has happened. Here all of them stand in one list. Each says when it is about
// something that is going on now. One is spoken at a time, the next one not before the last could be read, and whatever has had its moment by
// then is not said at all. All memory is in the saved counters.
type C = MissionContext;
type Line = { speaker: string; line: string };
const say = (speaker: string, line: string): Line => ({ speaker, line });
/** Seconds somebody needs to read it, or to hear it. The voices take 0.055 a letter. */
export const pause = (a: { line: string }) => 0.9 + a.line.length * 0.05;
/** Tells the others that somebody is speaking, the friend on the phone as well. */
export function spoken(c: C, a: { line: string }) {
  c.counters['voice/at'] = c.tick;
  c.counters['voice/until'] = c.tick + Math.round((pause(a) + 0.2) * 30);
  host(c).s.acts.crew.spoke = c.tick;
}
/** Nobody is in the middle of a sentence. */
export function quiet(c: C) {
  const { counters: n } = c, { spoke } = host(c).s.acts.crew;
  // The phone and the friends have their own sentences (src/sim/crew.ts), and none of them is longer than this.
  return c.tick >= Math.max(n['voice/until'] ?? 0, spoke > (n['voice/at'] ?? 0) ? spoke + 105 : 0);
}

export const more = {
  // In front of the gun, see way.ts.
  dare: say('aadin', 'They’ve stopped. Why have they stopped? Oh no. They want to watch.'),
  follow: say('student', 'Move with the barrel. Stay ahead of it!'),
  aside: say('mohit', 'Arm’s down! Get clear!'),
  flag: say('aadin', 'They’re lying down. Every time that flag goes up, they lie down.'),
  // Why the next fight is worse than it had to be: one of them, at most.
  steel: say('student', 'That’s my steel they’re wearing. The forge is still running!'),
  prints: say('student', 'Those guns are from the printers. We left the printers on!'),
} as const;

const within = (c: C, key: string, from: number, to: number) => { const t = since(c, key); return t >= from && t < to; };
const never = (c: C, key: string) => c.counters[key] === undefined;
/** Nobody walks before the gun just now. Then the lawn belongs to that. */
const apart = (c: C) => never(c, 'way/came') || never(c, 'way/on');
const waiting = (c: C) => c.id === 'gun' && never(c, 'gun/first') && never(c, 'gun/lit');
const turning = (c: C) => c.id === 'gun' && never(c, 'gun/lit') && !fired(c);
const why = (c: C) => never(c, 'voice/steel') && never(c, 'voice/prints') && turning(c) && apart(c);

/** The first one whose moment it is speaks. What saves somebody stands at the top. */
const SENTENCES: [id: string, line: Line, now: (c: C) => boolean][] = [
  ['free', lines.free, (c) => within(c, 'boiler/opened', 0, 2.5)],
  ['tap', lines.tap, (c) => within(c, 'tap/open', 0, 2.5) && stored(c)],
  ['aside', more.aside, (c) => within(c, 'way/arm', 0, 0.7)],
  ['fire', lines.fire, (c) => within(c, 'gun/lit', 0, 0.8)],
  ['jam', lines.jam, (c) => turning(c) && within(c, 'gun/jammed', 0, 6) && !!c.prop('hoist')?.active],
  // The site
  ['hammer', lines.hammer, (c) => c.id === 'site' && !c.big && c.elapsed > 13.5 && c.elapsed < 40],
  ['barred', lines.barred, (c) => c.id === 'site' && !c.big && c.elapsed > 17],
  ['crane', lines.crane, (c) => c.id === 'site' && !c.big && !never(c, 'voice/barred')],
  // For somebody who still stands in the street and sees a house, and no way up.
  ['stair', lines.stair, (c) => c.id === 'site' && !c.big && c.elapsed > 22 && c.players.every((p) => p.position[1] < 2)],
  // The makerspace
  ['heard', lines.heard, (c) => c.id === 'forge' && !c.big && forging(c) && !c.used('chain') && !!c.near('bench', 26) && !c.inside('shop')],
  ['bell', lines.bell, (c) => within(c, 'bell/seen', 0.6, 5) && never(c, 'bell/rung') && !c.big && c.alive('bellmen') > 0],
  ['rung', lines.rung, (c) => within(c, 'bell/rung', 1.4, 9) && never(c, 'boiler/opened')],
  ['seen', lines.seen, (c) => c.id === 'forge' && c.big === 'over' && never(c, 'boiler/opened') && ended(c) !== 'won' && ended(c) !== 'caught' && !!c.near('bench', 11)],
  ['boom', lines.boom, (c) => within(c, 'boiler/burst', 1.6, 4)],
  // When one sees them. If the prisoner has put an end to it, somebody has said so at the bench.
  ['printers', lines.printers, (c) => never(c, 'bn/pins') && (never(c, 'boiler/opened') || since(c, 'boiler/burst') > 4) && (c.id === 'forge' || c.id === 'store') && ((since(c, 'printers/dead') > 0.4 && !!c.near('printers', 42)) || !!c.looks('printers', 9))],
  // The store
  ['store', lines.store, (c) => c.id === 'store' && c.elapsed > 1.5 && c.elapsed < 25 && c.used('chain') && stored(c)],
  ['far', lines.far, (c) => c.id === 'store' && stored(c) && never(c, 'tap/open') && !!c.looks('storeWindow', 45)],
  ['gone', lines.gone, (c) => within(c, 'store/gone', 4.3, 7.5)],
  // The gun
  ['gun', lines.gun, (c) => waiting(c) && never(c, 'voice/hoist') && !!c.looks([-734, 17.6, 76], 80)],
  ['hoist', lines.hoist, (c) => waiting(c) && (!never(c, 'voice/gun') || !!c.near('gun', 20)) && !!c.near('gun', 34)],
  ['front', lines.front, (c) => turning(c) && within(c, 'gun/ran', 0, 2.5)],
  ['dare', more.dare, (c) => turning(c) && within(c, 'way/came', 0, 4) && !never(c, 'way/on')],
  ['follow', more.follow, (c) => turning(c) && !never(c, 'way/on') && (c.counters['way/walked'] ?? 0) > 75 && never(c, 'way/arm')],
  ['steel', more.steel, (c) => why(c) && forging(c) && within(c, 'gun/first', 5, 14)],
  ['prints', more.prints, (c) => why(c) && printing(c) && within(c, 'gun/first', 14, 21)],
  ['wagons', lines.wagons, (c) => turning(c) && within(c, 'on/wagons', 0, 3)],
  ['camp', lines.camp, (c) => turning(c) && within(c, 'on/camp', 0, 3)],
  ['watch', lines.watch, (c) => turning(c) && within(c, 'on/watch', 0, 6)],
  ['myself', lines.myself, (c) => turning(c) && within(c, 'fuse/hers', 0, 1)],
  ['flag', more.flag, (c) => turning(c) && apart(c) && within(c, 'life/flag/shown', 1, 6) && !!c.looks(FLAGMAN, 60)],
  // Down to McCoy
  ['door', lines.door, (c) => c.id === 'learned' && c.elapsed > 2],
  ['shot', lines.shot, (c) => c.id === 'learned' && within(c, 'looter/1', 0.3, 4)],
  ['bad', lines.bad, (c) => c.id === 'learned' && !never(c, 'voice/shot') && within(c, 'looter/2', 0.3, 3)],
];
/** The two sights of this mission belong to nobody's voice: four seconds after the crash through the door, and after the shot. */
const sight = (c: C) => within(c, 'crane/in', 0, 4) || within(c, 'gun/fired', 0, 5);

/** Lives in every act, after the machines. */
export function voice(c: C) {
  const { counters: n } = c, { s } = host(c);
  if (c.used('printers')) mark(c, 'printers/dead');
  // Who of them shoots? The first shot on the way home, and the first one after somebody has spoken about it.
  if (c.id === 'learned') {
    const shots = s.abilities[UNITS.indexOf('looter')] ?? 0, before = n['looter/shots'] ?? shots;
    if (shots > before && never(c, 'looter/1')) mark(c, 'looter/1'); else if (shots > before && !never(c, 'voice/shot') && since(c, 'voice/shot') > 2) mark(c, 'looter/2');
    n['looter/shots'] = shots;
  }
  if (sight(c)) { s.acts.crew.spoke = c.tick - 60; return; }
  // Call from the open edge, even if nobody has turned towards the
  // load yet. Waiting for the hook scene can leave twelve silent seconds.
  if (c.id === 'site' && (!c.big || c.big === 'hook') && never(c, 'voice/step') &&
      (c.big === 'hook' || c.inside('boarding')) && quiet(c)) {
    mark(c, 'voice/step');
    c.act(lines.step);
    spoken(c, lines.step);
    return;
  }
  // The moments speak for themselves (crane.ts, bench.ts). Only what comes after the talk is said from here.
  if ((c.big && c.big !== 'over' && c.big !== 'end') || !quiet(c)) return;
  // He is about to look up: whoever speaks may finish, but nobody begins, or his shout is lost.
  const next = s.acts.big;
  if (next && next.step < 0 && next.since) return;
  for (const [id, line, now] of SENTENCES) if (never(c, 'voice/' + id) && now(c)) { mark(c, 'voice/' + id); c.act(line); spoken(c, line); return; }
}

/** What somebody is told who has not got any further for a while. Only what is still to be done, and never into a sentence. */
export function idle(c: C): Action[] {
  const line = c.id === 'site' ? (c.inside('boarding') ? null : lines.idleSite) : c.id === 'forge' ? (c.used('chain') ? null : lines.idleForge) : c.id === 'store' ? (stored(c) ? lines.idleStore : null)
    : c.id === 'gun' ? (!turning(c) || !apart(c) ? null : c.prop('hoist')?.active ? (waiting(c) ? lines.idleGun : lines.jam) : null) : c.id === 'learned' ? lines.idleRoad : null;
  if (!line || !quiet(c) || (c.big && c.big !== 'over')) return [];
  spoken(c, line);
  return [line];
}
