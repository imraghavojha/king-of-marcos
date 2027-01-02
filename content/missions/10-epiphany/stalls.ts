import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, caught, doing, engage, hurt, leave, one, play, rise, round, tell } from './cast.ts';
import { flat, go, say, stopped } from './trial.ts';
import { lines } from './lines.ts';

// Four small things at the edge of four hundred people who are not looking. They go on for as long as there is a trial to
// stand at, and nobody needs any of them. See NOTES.md.
type C = MissionContext;
const by = ([x, y, z]: Vec3, dx: number, dz: number): Vec3 => [x + dx, y, z + dz];
const over = (c: C, key: string) => c.counters[key + '/over'] !== undefined;
/** A shot, a drawn weapon, or the end of the trial. Only whoever has been hurt stays to fight. */
const spoiled = (c: C, group: string, at: Vec3) => (hurt(c, group) && mark(c, group + '/fight')) || bang(c, at, 34) || !!caught(c, at, 8) || since(c, 'stopped') > 1;

// ---- 1. Relics. Whoever has come sixty miles for a hanging wants to take something holy home with them.
export const RUG: Vec3 = [-206.2, -24.65, 678.8];
/** How many he has on the rug, and how long he needs to sell one. */
export const RELICS = 7, SALE = 34;
export const sold = (c: C) => Math.min(RELICS - 1, c.counters['relic/sold'] ?? 0);
function relics(c: C) {
  const [t, n] = round(c, 'relic', SALE), { counters } = c;
  if (!over(c, 'relic') && spoiled(c, 'relics', RUG)) { mark(c, 'relic/over'); tell(c, 'relic/folds'); }
  if (over(c, 'relic')) { if (c.counters['relics/fight'] === undefined) leave(c, 'relics', [[-214, -24.4, 691], [-240, -24.2, 694], [-262, -24.45, 694]], 4.2); else rise(c, 'relics'); return; }
  if (t > 25 && (counters['relic/sold'] ?? 0) <= n) { counters['relic/sold'] = n + 1; c.act({ signal: 'relic/sold' }); }
  play(c, 'relics', 0, [[0, 'shout', by(RUG, 0, -1.3), by(RUG, 3, 8)], [6, 'point', undefined, RUG], [13, 'talk', undefined, by(RUG, 0, 2)], [20, 'salute', undefined, by(RUG, 0, 2)], [25, 'tend', undefined, RUG]], t);
  // The two of them take turns. The one who has bought something kneels in the snow with it.
  for (const k of [0, 1]) {
    const mine = n % 2 === k, wait = by(RUG, k ? 2.6 : -2.4, 2.6), front = by(RUG, 0.1, 1.5);
    play(c, 'relics', 1 + k, mine ? [[0, 'stand', wait, RUG], [4, 'stand', front, RUG], [9, 'point', undefined, RUG], [14, 'talk', undefined, by(RUG, 0, -1.3)], [19, 'tend', undefined, RUG], [24.4, 'carry', wait, by(wait, 0, 8)], [28, 'pray', undefined, by(wait, 0, 8)]] : [[0, 'stand', wait, RUG], [16, 'talk', undefined, by(RUG, 0, 1.5)], [28, 'stand', undefined, k ? by(RUG, -2.4, 2.6) : by(RUG, 2.6, 2.6)]], t);
  }
}

// ---- 2. Dry boots. There are two pairs of them at this fire, and one of them is dry.
export const FIRE: Vec3 = [-225, -25.1, 706.4], PAIRS: Vec3[] = [by(FIRE, 0.95, -0.35), by(FIRE, -1.5, 1.1)];
const SWAP = 48;
/** The dry pair has changed hands: from this second of the round until that one. */
export const swapped = (t: number) => t > 17 && t < 41;
export const feet = (c: C) => round(c, 'boots', SWAP)[0];
function boots(c: C) {
  const t = feet(c);
  if (!over(c, 'boots') && spoiled(c, 'boots', FIRE)) mark(c, 'boots/over');
  if (over(c, 'boots')) { if (c.counters['boots/fight'] === undefined) leave(c, 'boots', [[-238, -25.2, 712], [-262, -24.5, 700]], 3.4); else rise(c, 'boots'); return; }
  const [a, b] = cast(c, 'boots'), told = since(c, 'boots/told');
  // Somebody has set them back, side by side. Now he knows, and so does everybody within thirty metres.
  if (c.used('boots') && mark(c, 'boots/told')) { c.act({ signal: 'boots/back' }); mark(c, 'hoods/deaf'); }
  if (told >= 0) {
    if (told > 3) say(c, 'boots', lines.boots);
    const late = told % 9;
    if (a !== undefined) doing(c, a, late < 5 ? 'shout' : 'point', by(FIRE, -1.6, 0.6));
    if (b !== undefined) doing(c, b, late < 5 ? 'salute' : 'shout', by(FIRE, 1.3, 0.3));
    return;
  }
  // He sits with his back to them and his feet in the fire.
  play(c, 'boots', 0, [[0, 'sit', by(FIRE, 1.3, 0.3), FIRE], [21, 'laces', undefined, PAIRS[0]], [26, 'point', undefined, PAIRS[0]], [29, 'stand', undefined, by(FIRE, 6, 6)], [33, 'stand', undefined, by(FIRE, -1.6, 0.6)], [38, 'sit', undefined, FIRE]], t);
  play(c, 'boots', 1, [[0, 'sit', by(FIRE, -1.6, 0.6), FIRE], [9, 'stand', by(FIRE, -0.6, -1.7), by(FIRE, 4, 9)], [13, 'work', by(FIRE, 1, -1.35), PAIRS[0]], [17, 'carry', by(FIRE, -0.6, -1.7), by(FIRE, 6, -6)], [20, 'sit', by(FIRE, -1.6, 0.6), FIRE], [34, 'salute', undefined, by(FIRE, 6, 9)], [41, 'sit', undefined, FIRE]], t);
}

// ---- 3. Knots. Somebody has to know how many of them there are.
export const COUNTER: Vec3 = [-221.6, -26.4, 727.4], /** Round the end of the low wall, which nobody steps over. */ COURSE: Vec3[] = [COUNTER, [-222.5, -26.87, 733.5], [-222.5, -27.1, 736.5], [-223.5, -27.2, 737.5], [-230.5, -26.78, 732.5], [-232, -26.6, 731], [-256, -26.5, 728]];
export const KNOTS = 24;
/** Knots in her string: one every two seconds, and none while somebody looks at her hands. */
export const knots = (c: C) => Math.min(KNOTS, Math.floor((c.counters['knot/n'] ?? 0) / 60));
function string(c: C) {
  const { counters } = c, h = c.person('counter');
  if (!h) return;
  const near = c.players.find((p) => p.health > 0 && flat(p.position, h.position) < 3.2), left = counters['knots/gives'] !== undefined;
  if (!left) {
    if (bang(c, COUNTER, 40) || since(c, 'stopped') > 0.5 || (caught(c, COUNTER, 9) && mark(c, 'knots/fright'))) { mark(c, 'knots/gives'); mark(c, 'knots/kept'); }
    else if (!near) { counters['knot/n'] = (counters['knot/n'] ?? 0) + 1; delete counters['knots/by']; }
    else {
      counters['knots/by'] ??= c.tick;
      // A hood that stays where it is, and looks the other way with her, is one of ours.
      if (since(c, 'knots/by') > 7) { mark(c, 'knots/gives'); tell(c, 'knots/given'); c.act({ reward: 'ammo', at: by(COUNTER, 0.7, -0.5) }); }
    }
    return;
  }
  // Over the lawn and away between the parked cars. She has what she came for.
  go(c, 'counter', 'knots/way', COURSE, counters['knots/kept'] !== undefined ? 4 : 1.5);
}

// ---- 4. A place that is kept. There is a chair, a blanket and a flask in it, and nobody has stood there since Tuesday.
export const SEAT: Vec3 = [-210.6, -25, 696.4];
const BRUSH = 40;
/** How much snow lies on it, from 0 to 1. */
export const snowed = (c: C) => { const [t] = round(c, 'seat', BRUSH); return over(c, 'seat') ? Math.min(1, since(c, 'seat/over') / 60) : t < 26 ? t / 40 : t < 32 ? (0.65 * (32 - t)) / 6 : 0; };
function seat(c: C) {
  const [t] = round(c, 'seat', BRUSH), post = by(SEAT, -1.5, 0.5);
  if (!over(c, 'seat') && spoiled(c, 'seat', SEAT)) mark(c, 'seat/over');
  // It lies there for a minute longer than he does, and whoever takes it then has it as well.
  if (c.used('flask') && mark(c, 'seat/taken')) { c.act({ signal: 'seat/shared' }); c.act({ give: 'heal', by: 'flask', at: by(SEAT, 0.7, 0.9) }); }
  if (over(c, 'seat')) { if (c.counters['seat/fight'] === undefined) leave(c, 'seat', [[-232, -25.6, 700], [-262, -24.45, 694]], 4.4); else rise(c, 'seat'); return; }
  // Asked for it, he pours. It is what it is there for.
  const asked = since(c, 'seat/taken');
  if (asked >= 0 && asked < 7) { play(c, 'seat', 0, [[0, 'salute', post, c.nearest(SEAT)?.position], [3, 'kneel', undefined, SEAT]], asked); return; }
  play(c, 'seat', 0, [[0, 'stand', post, by(SEAT, 20, 4)], [14, 'stand', undefined, SEAT], [19, 'stand', undefined, by(SEAT, 20, 4)], [26, 'work', by(SEAT, -0.8, 0.2), SEAT], [32, 'pray', undefined, SEAT]], t);
}

const GROUPS = ['relics', 'boots', 'seat'];
export const setup: Action[] = [
  one('relics', 'looter', by(RUG, 0, -1.3)), one('relics', 'levy', by(RUG, -2.4, 2.6)), one('relics', 'penitent', by(RUG, 2.6, 2.6)),
  one('boots', 'levy', by(FIRE, 1.3, 0.3)), one('boots', 'spearman', by(FIRE, -1.6, 0.6)),
  one('seat', 'levy', by(SEAT, -1.5, 0.5)),
  { person: 'counter', kind: 'neighbour', at: COUNTER }, { setProp: 'boots', active: false },
];
export const props = [
  { id: 'boots', at: by(FIRE, -1.5, 1.1), via: 'use' as const, radius: 2.2, says: 'Swap them back', actions: [] as Action[] },
  { id: 'flask', at: SEAT, via: 'use' as const, radius: 2.1, says: 'Ask for a sip', actions: [] as Action[] },
];
export function market4(c: C) {
  if (mark(c, 'stalls')) {
    for (const group of GROUPS) engage(c, group);
    // Whoever is set down later in the evening finds what is left of them.
    if (!['market', 'place', 'shot'].includes(c.id)) {
      const g = host(c);
      for (const group of GROUPS) { mark(c, { relics: 'relic', boots: 'boots', seat: 'seat' }[group] + '/over'); for (const i of cast(c, group)) g.runtime.retire(g.s.army.view.id[i], true); }
      mark(c, 'knots/gives');
      mark(c, 'knots/kept');
      c.counters['knots/way'] = 1e4;
      return;
    }
  }
  // Only while there is something in it to set back.
  const t = feet(c), on = !stopped(c) && !over(c, 'boots') && swapped(t) && !c.used('boots');
  if (c.prop('boots') && c.prop('boots')!.active !== on && !c.used('boots')) c.act({ setProp: 'boots', active: on });
  if (over(c, 'seat') && c.prop('flask')?.active && since(c, 'seat/over') > 60) c.act({ setProp: 'flask', active: false });
  for (const does of [relics, boots, string, seat]) does(c);
}
