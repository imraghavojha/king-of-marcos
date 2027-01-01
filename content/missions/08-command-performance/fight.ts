import { turnTo } from '../../../src/sim/lure.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { ended, phaseOf, strikes } from '../../../src/sim/bosses/basis.ts';
import { herald as script, type Stage } from '../../../src/sim/bosses/herald.ts';
import { bossIndex, pose, poses } from '../../../src/sim/roles.ts';
import { hidden } from '../../../src/sim/director.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, men, stagePoint, STAGE, SWING, SPIN } from './machines.ts';
import { areas } from './places.ts';
import { HIDE } from './sets.ts';
import { lines } from './lines.ts';
import { walk } from './walk.ts';
import { turns } from './turns.ts';

// The Herald, once he has nobody left to act for him. The man himself is src/sim/bosses/herald.ts: he reads scenes, he
// drops weights, he comes with the staff. What is ours is the stage, and one rule that everybody understands who has ever met an actor:
//
//   HE CANNOT LEAVE A LIGHT EMPTY.
//
// Whoever stands at a machine lights the place on the stage that belongs to it. He sees it, he walks into it, it turns gold,
// and he opens his arms to the house. Then you pull. Three times.
type C = MissionContext;
export type By = 'swing' | 'trap' | 'deck' | 'weight';
export interface Rig {
  by: By;
  /** What one pulls, and where it is. */
  prop: string;
  hand: Vec3;
  /** Where he has to stand. */
  at: Vec3;
  say: Action;
}
export const rigs: Rig[] = [
  { by: 'swing', prop: 'rig/swing', hand: areas.swingRope.center as Vec3, at: stagePoint(0, SWING.lane), say: lines.hintSwing },
  { by: 'trap', prop: 'lever', hand: areas.lever.center as Vec3, at: areas.trapEast.center as Vec3, say: lines.trapdoor },
  { by: 'deck', prop: 'rig/deck', hand: areas.crank.center as Vec3, at: stagePoint(-0.6, 0.6), say: lines.hintDeck },
  { by: 'weight', prop: 'rig/weight', hand: areas.weightRope.center as Vec3, at: stagePoint(-2.6, 2.2), say: lines.hintWeight },
];
/** Wounds, as many as he has parts to play. */
export const WOUNDS = 3;
/** Metres from a machine at which its light goes on, from the light at which he stands in it, and seconds it burns on by itself. */
const HAND = 3, IN = 1.1, GLOW = 5;
/** Seconds he hides behind his castle after a wound, at least and at most. No light tempts him then: his company has the stage. */
const HIDES = [10, 26] as const;
/** So far back he is clear of it. */
const BEHIND = -3.75;

/** Wounds so far, whatever gave them to him. */
export const hits = (c: C) => (silenced(c) ? WOUNDS : (c.counters['boss/herald/wounds'] ?? 0));
export const silenced = (c: C) => ended(c, 'herald') !== null;
export const spent = (c: C, by: string) => c.counters['by/' + by] !== undefined || (by === 'trap' && c.counters['trap/1'] !== undefined);
export const fighting = (c: C) => c.counters['fight'] !== undefined;
const left = (c: C) => rigs.filter((r) => !spent(c, r.by));
/** Also in the tick in which somebody believes that he has killed him. The bosses' own file knows better. */
const slot = (c: C) => bossIndex(host(c), 'herald');
const where = (c: C): Vec3 | null => { const i = slot(c), v = host(c).s.army.view; return i < 0 ? null : [v.x[i], v.y[i], v.z[i]]; };
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** The machine the marker stays with: the same one until it has been used on him, or until somebody walks up to another one. */
export const current = (c: C): Rig | undefined => rigs.find((r) => r.by === rigs[c.counters['aim'] ?? 0]?.by && !spent(c, r.by)) ?? left(c)[0];
/** The machine whose light burns, if any does. */
export const lit = (c: C): Rig | undefined => rigs[c.counters['lit'] ?? -1];
/** He stands in it. */
export const full = (c: C) => { const r = lit(c), at = where(c); return !!r && !!at && flat(at, r.at) < IN; };

/** Something of the theatre has come down where he stands. */
export function struck(c: C, by: string) {
  if (!mark(c, 'by/' + by)) return;
  c.counters['herald/struck'] = c.tick;
  strikes(c, 'herald');
  c.act({ signal: 'herald/by/' + by });
  c.act({ signal: 'house/roars' });
}
/** A machine has gone off over a circle. Returns whether he was in it, and could be hurt. */
export function caught(c: C, by: string, x: number, z: number, radius: number) {
  const at = where(c);
  if (!fighting(c) || silenced(c) || !at || flat(at, [x, 0, z]) > radius || hiding(c) || (since(c, 'herald/struck') >= 0 && since(c, 'herald/struck') < 3)) return false;
  struck(c, by);
  return true;
}

/**
 * Every wound is an act of its own. He says something, his castle comes down out of the loft with him behind it, and his
 * company comes on. Wood stops bullets; he is as easy to kill as before. When they are beaten it goes up again, and he needs a light.
 */
export const hiding = (c: C) => c.counters['hides'] !== undefined;
function hides(c: C) {
  const m = c.counters, n = hits(c), t = since(c, 'hides');
  if (n > (m['herald/told'] ?? 0)) {
    m['herald/told'] = n;
    mark(c, 'house/round/' + n);
    c.act({ signal: 'herald/hit' + n });
    c.act([lines.hurt1, lines.hurt2, lines.hurt3][n - 1]);
    if (n < WOUNDS) { m['hides'] = c.tick; m['hides/n'] = n; }
  }
  if (t < 0) return;
  // It comes down in front of him and never on him: what falls on somebody hurts him, and that was a second wound for nothing after each one he had earned.
  const him = where(c);
  if (t > 1.6 && t < HIDES[0] - 3 && him && across(him[0], him[2])[1] < BEHIND && mark(c, 'castle/down/' + m['hides/n'])) c.act({ piece: 'castle/' + m['hides/n'], do: 'start' });
  if (t > 5 && mark(c, 'said/menFirst')) c.act(lines.menFirst);
  // It may be over while he is still behind it.
  const which = m['hides/n'];
  // Each time they have had to begin again there are fewer men, and never weaker ones.
  const again = host(c).s.acts.retries;
  if (t > 2.6 && mark(c, 'company/' + n)) company(c, n, Math.max(1, 2 + n - again), Math.max(1, (c.players.length > 2 ? 2 : 3) - again));
  // Friends get a second lot, seven seconds later and all of them up the west ramp: that is when somebody should be at the rope of the flap.
  const more = c.players.length - 1;
  if (more > 0 && t > 9.6 && mark(c, 'company/late/' + n)) {
    const [x, y, z] = areas.dockWest.center as Vec3;
    for (let k = 0; k < Math.max(1, Math.min(4, 1 + 2 * more) - 2 * again); k++) c.act({ spawn: { unit: LATE[k], at: [x + (k % 3 - 1) * 0.9, y, z - (k > 2 ? 1 : 0)], group: 'company', fixed: true } });
    c.act({ signal: 'company/west' });
  }
  if (t < HIDES[0] || (t < HIDES[1] + 5 * more && c.alive('company') > 1)) return;
  delete m['hides'];
  if (c.counters['castle/down/' + which] !== undefined) c.act({ piece: 'castle/' + which, do: 'then' });
  c.act({ signal: 'castle/up' });
  // He is back, and there is one more thing in this theatre that comes down. Which one and where it is, at once and not after half a minute of looking.
  const next = current(c);
  if (next && !silenced(c)) c.act(next.say);
  // A wound that he has stays his. Whoever goes down after this begins again from here, not from the first rope.
  const g = host(c);
  if (g.s.players.every((p) => p.health > 0)) g.s.checkpoint = true;
}

/** Which light burns. Somebody at a machine turns it on, and it does not go out the moment he steps aside for a weight. */
function lights(c: C) {
  const m = c.counters, shaken = hiding(c);
  const at = shaken || silenced(c) || since(c, 'fight') < 9 ? -1 : rigs.findIndex((r) => !spent(c, r.by) && !!c.near(r.hand, HAND));
  if (at >= 0) { m['aim'] = m['lit/by'] = at; m['lit/at'] = c.tick; }
  let on = at >= 0 ? at : since(c, 'lit/at') >= 0 && since(c, 'lit/at') < GLOW && !shaken && !spent(c, rigs[m['lit/by']].by) ? m['lit/by'] : -1;
  // The first light of all comes on by itself. He is in it before anybody has touched anything, and the house claps.
  const show = since(c, 'fight') > 1 && since(c, 'fight') < 9;
  const spot: Vec3 | null = show ? FIRST : on >= 0 ? rigs[on].at : null;
  if (on < 0 || silenced(c)) { on = -1; delete m['lit']; } else m['lit'] = on;
  const prop = c.prop('mark');
  if (spot && (prop?.position[0] !== spot[0] || prop?.position[2] !== spot[2])) c.act({ moveProp: 'mark', at: spot });
  if (prop && prop.active !== !!spot) { c.act({ setProp: 'mark', active: !!spot }); if (spot) c.act({ signal: 'mark/waits' }); }
  const him = where(c), inside = !!spot && !!him && flat(him, spot) < IN;
  if (inside !== !!m['mark/in']) {
    m['mark/in'] = inside ? 1 : 0;
    if (inside) { c.act({ signal: 'mark/full' }); if (show) c.act({ signal: 'house/applause' }); }
  }
  // Once whoever spoke at the end of the last scene is through. It is the first hint as well, so somebody answers him.
  if (show && inside && since(c, 'fight') > 4.5 && mark(c, 'said/light')) { c.act(lines.light); c.act(lines.idleHerald); }
  return spot;
}
/** Down front on the left, where everybody can see it who comes onto the stage. */
const FIRST = stagePoint(-2.4, 2.6);

/** What he may use of the stage. The place he reads from is wherever the light is. */
function stage(c: C, light: Vec3 | null): Stage {
  const reading = phaseOf(c, 'herald') === 1;
  return {
    desk: hiding(c) ? HIDE : light ?? (areas.lectern.center as Vec3),
    marks: hiding(c) ? [HIDE] : light ? [light] : (['lectern', 'fly1', 'lectern', 'fly0'] as const).map((k) => areas[k].center as Vec3),
    empty: stagePoint(3, 3), wings: [stagePoint(-6.5, -3), stagePoint(6.5, -3)], door: stagePoint(6, -2.6), light: 'spot',
    // In a light he forgets his part. Only in the middle of the evening does he go on reading while he stands in it.
    radius: hiding(c) || (light && !reading) ? 0.01 : 9,
  };
}

/**
 * Nobody dies of something they have never seen. The bosses' own basis sees to that: the first blow of each kind is slower,
 * can be seen from further off, and kills nobody. What is ours is the pause after it, and that he bows to the house first.
 */
const KEPT = 25;
function gently(c: C, tick: () => void) {
  const g = host(c), m = c.counters, before = g.s.players.map((p) => p.health), from = g.events.length;
  g.s.players.forEach((p) => { if (p.health > 0) p.health += 200; });
  tick();
  const heard = new Set(g.events.slice(from).flatMap((e) => (e.type === 'mission' ? [e.phase] : []))), kind = heard.has('herald/blow/staff') ? 'staff' : 'weight';
  g.s.players.forEach((p, i) => {
    if (before[i] <= 0) return;
    const loss = before[i] + 200 - p.health;
    p.health = before[i] - loss;
    if (loss <= 0) return;
    const met = 'met/' + kind + '/' + p.id;
    if (m[met] === undefined) { m[met] = c.tick; p.health = Math.max(p.health, Math.min(before[i], KEPT)); m['peace/long'] = 1; }
    m['peace'] = c.tick;
    // Going down is left to the engine: it knows what that means.
    if (p.health <= 0) { p.health = before[i]; hurt(g, p, loss, where(c) ?? p.position); }
  });
  if (heard.has('herald/tell/staff')) c.act({ signal: 'herald/raises' });
  // Whoever is hit gets up and away before anything else comes: he bows to the house first. After a lesson he bows twice.
  if (since(c, 'peace') === 0) { const long = c.tick + (m['peace/long'] ? 120 : 75); delete m['boss/herald/duel']; m['boss/herald/next'] = m['boss/herald/dryTo'] = m['boss/herald/openTo'] = long; delete m['peace/long']; }
  // He does not write a second army while the first is still on. Then there is a minute for the ropes, whoever is counting.
  if (c.alive('herald/company') + c.alive('company') > 1 + Math.min(4, c.players.length) && m['boss/herald/scene'] === undefined) m['boss/herald/next'] = Math.max(m['boss/herald/next'] ?? 0, c.tick + 45);
  // The flash on the staff and its swing have their picture and their sound already.
  if (heard.has('herald/ward')) c.act({ signal: 'herald/parry' });
  if (heard.has('herald/blow/staff')) c.act({ signal: 'herald/staff' });
}

const LATE: UnitId[] = ['spearman', 'pavise', 'crossbowman', 'manAtArms', 'spearman', 'crossbowman', 'levy'];
/** Who comes on, in this order: a crowd, one who shoots over their heads, a shield he shoots from behind, and a sergeant who keeps them together. */
const CALLED: UnitId[] = ['levy', 'manAtArms', 'crossbowman', 'spearman', 'levy', 'pavise', 'sergeant', 'spearman', 'crossbowman', 'manAtArms', 'levy', 'spearman', 'manAtArms', 'crossbowman', 'levy', 'spearman'];
/** For three and four: more of them shoot. A crew splits up, and swords alone never get to all of it. */
const CREW: UnitId[] = ['pavise', 'manAtArms', 'crossbowman', 'spearman', 'crossbowman', 'pavise', 'sergeant', 'spearman', 'crossbowman', 'manAtArms', 'pavise', 'spearman', 'manAtArms', 'crossbowman', 'levy', 'spearman'];
/** His company, from under the stage, up both ramps. More of them for more players, never stronger ones: `each` more for every friend. */
export function company(c: C, wave: number, least = 2, each = 2) {
  // The stage has room for twenty. Whoever kneels on the gantry does not take up any of it.
  const below = c.alive('company') - high(c).length - crouching(c);
  const n = Math.min(4, Math.max(1, c.players.length)), west = wave % 2 === 0, many = Math.min(CALLED.length, least + 1 + each * (n - 1), 6 + 3 * n - below, 18 - below - c.alive('extras'));
  // Up one ramp, up the other, and one in four through the side of the house, so that no single place holds all of them.
  const doors = west ? [areas.dockWest, areas.dockEast, areas.dockWest, areas.gantryEast] : [areas.dockEast, areas.dockWest, areas.dockEast, areas.gantryWest];
  for (let k = 0; k < many; k++) {
    // Everybody has a place of his own: three abreast, and the next three behind them.
    const door = doors[k % 4], [x, y, z] = door.center as Vec3, nth = doors.filter((_, q) => q < k % 4 && doors[q] === door).length + (k >> 2) * doors.filter((q) => q === door).length;
    c.act({ spawn: { unit: (n > 2 ? CREW : CALLED)[k], at: [x + ((nth % 3) - 1) * 0.9, y, z - Math.floor(nth / 3)], group: 'company', fixed: true } });
  }
  c.act({ signal: 'company/enters' });
  if (c.players.length > 1 && c.prop('bolt')?.active && mark(c, 'said/bolt')) c.act(lines.bolt);
}
/** Metres from the middle of the stage to the gantry on either side, how far back in the house they come from, and how fast. */
const HIGH = 8, FROM = 16, RUN = 4.8;
/** Rows of the army: his crossbows on the gantries. */
export function high(c: C) {
  const { army: a } = host(c).s, v = a.view, group = a.groups.indexOf('company'), out: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0 && !v.pose[i] && v.y[i] > STAGE + 3) out.push(i);
  return out;
}
/** Those who have given up on the gantries and only wait there until nobody looks. */
function crouching(c: C) {
  const { army: a } = host(c).s, v = a.view, group = a.groups.indexOf('company');
  let n = 0;
  for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0 && v.pose[i] && v.y[i] > STAGE + 3) n++;
  return n;
}
/** How many are still to be fought on the stage. A crossbow stays at the foot of the ramp or on its gantry as long as it can see somebody, and runs when the others do. */
export function coming(c: C) {
  const { army: a } = host(c).s, v = a.view, ours = [a.groups.indexOf('company'), a.groups.indexOf('extras')], far = [UNITS.indexOf('crossbowman'), UNITS.indexOf('pavise')];
  let n = 0;
  for (let i = 0; i < v.count; i++) if (ours.includes(a.group[i]) && a.hp[i] > 0 && !v.pose[i] && (!far.includes(v.unit[i]) || Math.abs(v.y[i] - STAGE) < 0.8)) n++;
  return n;
}
/** How many of them for this crew. Five for four players were more than anybody could keep down from an open stage: 17 of 20 men lost in one game were theirs. */
export const archers = (c: C) => [2, 3, 3, 3][Math.min(4, c.players.length) - 1] ?? 2;
const FLEES = poses.indexOf('flee'), WALKS = poses.indexOf('patrol'), COWERS = poses.indexOf('sit');
/** The renderer can see the whole gantry. The first step back from the
 * wings is the same length as any other, even after a blast. */
function gantryStep(c: C, i: number, to: Vec3, pushed = 0) {
  const g = host(c), v = g.s.army.view, dx = to[0] - v.x[i], dz = to[2] - v.z[i];
  const step = Math.min(1, (RUN / 30 + pushed) / Math.max(0.001, Math.hypot(dx, dz)));
  const x = v.x[i] + dx * step, z = v.z[i] + dz * step;
  const y = g.world.groundHeight(x, z, v.y[i] + 0.4);
  if (Math.abs(y - v.y[i]) > 0.6) return;
  v.x[i] = x; v.z[i] = z; v.y[i] = y;
}
/** It is over: those on the gantries go back the way they came, and are gone behind the booth. Without this they run straight off the edge.
 * After everything that may send them away in this tick. */
export function leaves(c: C) {
  const g = host(c), { army: a } = g.s, v = a.view;
  const group = a.groups.indexOf('company'), booth = a.groups.indexOf('lampCrew');
  for (let i = v.count - 1; i >= 0; i--) {
    // A flight straight away from the audience runs off the back of the lighting gallery.
    // Shelter at the dimmer while visible. Leave through the booth behind the player.
    if (a.group[i] === booth && a.hp[i] > 0 && !a.thrown[i] && v.y[i] > STAGE + 3 && ['fall', 'bridge'].includes(c.id)) {
      if (hidden(g, v.x[i], v.y[i], v.z[i])) c.retire(v.id[i], true);
      else if (v.pose[i] !== poses.indexOf('guard')) pose(g, i, 'guard');
      continue;
    }
    if (a.group[i] !== group || a.hp[i] <= 0 || a.thrown[i] || a.stun[i] || !v.pose[i] || v.y[i] < STAGE + 3) continue;
    const [u, w] = across(v.x[i], v.z[i]);
    // Behind the booth he is out of the way, but whoever is up here with him still sees him. He crouches at the end of it and is gone when nobody looks.
    if (w > FROM - 1 && hidden(g, v.x[i], v.y[i], v.z[i])) { c.retire(v.id[i], true); continue; }
    if (w > FROM + 1.5) { v.pose[i] = COWERS; a.vx[i] = a.vy[i] = a.vz[i] = 0; continue; }
    // As one who flees the army would push him as well, straight away from the nearest player: he got no further, and at last over the rail.
    if (v.pose[i] === FLEES) v.pose[i] = WALKS;
    const from = stagePoint(Math.sign(u) * HIGH, w), to = stagePoint(Math.sign(u) * HIGH, w + RUN / 30);
    gantryStep(c, i, to); a.vx[i] = a.vy[i] = a.vz[i] = 0;
    turnTo(g, i, Math.atan2(from[0] - to[0], from[2] - to[2]), 0.18); v.anim[i] = ANIMS.indexOf('run');
  }
}
/** Crossbows on the gantries, once the first lot has been seen: whoever stands and fights below is stood over from above.
 * They come from behind the lighting booth, where nobody sees them, and run the length of the house before they kneel: three seconds in which everybody can see what is coming.
 * For a crew two in three carry a shield. He turns it to whoever he shoots at, so somebody else takes him from the other half of the stage. A blast or a heavy rifle does it too.
 * The next one comes five seconds after the last, sooner for a crew, and on the other side. */
export function above(c: C) {
  const g = host(c), { army: a } = g.s, v = a.view, up = high(c);
  // While one of you lies there they keep you down with their shields and point, but do not shoot: whoever goes to him stands in the open.
  const helps = g.s.players.some((p) => p.stance === 'downed');
  for (const i of up) {
    // A volley may stagger him on the catwalk. An active hit owns the body and feet.
    if (a.thrown[i] || a.stun[i] || Math.abs(a.vy[i]) > 0.1) continue;
    if (helps && !a.wind[i]) a.delay[i] = Math.max(a.delay[i], 20);
    // Within sight of the player his own head turns his feet as well, back the way he came, and he ran on the spot halfway along.
    // His run goes on from where his last stride ended, unless something has really thrown him about.
    const m = c.counters, id = v.id[i], now = across(v.x[i], v.z[i]), last: [number, number] = [m['above/u/' + id] ?? now[0], m['above/w/' + id] ?? now[1]];
    const pushed = Math.hypot(now[0] - last[0], now[1] - last[1]), own = pushed < 0.3;
    const [u, w] = own ? last : now, off = Math.abs(u) - HIGH, runs = w > 1 + 1.6 * (v.id[i] % 3) && Math.abs(off) <= 1.5;
    // Up here he stays. After a minute of this men lose their nerve and run, and up here that means over the edge. Whoever has nowhere to run to goes on shooting.
    a.panic[i] = 0; a.morale[i] = Math.max(40, a.morale[i]);
    if (!runs) delete m['above/u/' + id], delete m['above/w/' + id];
    if (!runs && off < 0.9 && off > -0.7 && w > -7) continue;
    const to = stagePoint(Math.sign(u) * (HIGH + Math.max(-0.7, Math.min(0.9, off))), runs ? w - RUN / 30 : Math.max(-7, w));
    gantryStep(c, i, to, runs && own ? pushed : 0);
    if (!runs) { a.vx[i] = a.vz[i] = a.vy[i] = 0; continue; }
    [m['above/u/' + id], m['above/w/' + id]] = across(v.x[i], v.z[i]);
    turnTo(g, i, Math.atan2(stagePoint(u, w)[0] - to[0], stagePoint(u, w)[2] - to[2]), 0.18);
    v.anim[i] = ANIMS.indexOf('run'); a.wind[i] = 0;
  }
  if (c.tick % 30 || silenced(c) || !(c.id === 'herald' ? hits(c) > 0 || (c.players.length > 1 && since(c, 'fight') > 14) : c.id === 'swords' && c.counters['swords/wave2'] !== undefined && c.counters['swords/done'] === undefined)) return;
  // Whoever comes along up there may be down among the others a minute later.
  if (c.alive('company') + c.alive('extras') >= 20) return;
  if (up.length >= archers(c) || (c.counters['above'] !== undefined && since(c, 'above') < 5 - 0.75 * (c.players.length - 1))) return;
  // So many between two wounds, and fewer after a restart. Then it is quiet up there, and whoever has cleared it has really cleared it.
  const lot = 'above/lot/' + c.id + hits(c);
  if ((c.counters[lot] ?? 0) >= Math.max(1, (c.players.length < 2 ? 3 : archers(c) * 2) - 2 * g.s.acts.retries)) return;
  const m = c.counters, side = (m['above/side'] = -(m['above/side'] ?? 1)), at = stagePoint(side * HIGH, FROM, 4.35);
  if (c.near(at, 7) || !hidden(g, ...at)) return;
  m['above'] = c.tick;
  m[lot] = (m[lot] ?? 0) + 1;
  c.act({ spawn: { unit: c.players.length > 1 && (m['above/n'] = (m['above/n'] ?? 0) + 1) % 3 ? 'pavise' : 'crossbowman', at, group: 'company', fixed: true, stays: true } });
  c.act({ signal: 'company/above' });
}
/** The rope of the flap at the west ramp is worth something as long as men come up there in earnest. */
export function bolts(c: C) {
  const on = c.id === 'herald' || c.id === 'swords', q = c.prop('bolt');
  if (q && q.active !== on && !c.used('bolt')) { c.act({ setProp: 'bolt', active: on }); if (!on) c.act({ piece: 'flap', do: 'shut' }); }
}
/** The house is on somebody's side. It throws what it has at whoever stands nearest to the footlights. */
export function house(c: C) {
  const m = c.counters, { army: a } = host(c).s, v = a.view, will = Math.min(6, 1 + (m['house'] ?? 0));
  if (since(c, 'throw') >= 0 && since(c, 'throw') < 11 - will) return;
  let best = -1, front = -3;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.pose[i] || a.boss[i] || Math.abs(v.y[i] - STAGE) > 1) continue;
    const [u, w] = across(v.x[i], v.z[i]);
    if (Math.abs(u) < 7 && w > front && w < 6) [best, front] = [i, w];
  }
  if (best < 0) return;
  m['throw'] = c.tick;
  c.act({ moveProp: 'thrown', at: [v.x[best], v.y[best] + 1.5, v.z[best]] });
  c.act({ signal: 'house/throws' });
  a.stun[best] = Math.max(a.stun[best], 40);
  wound(host(c), best, 30, [0, 1, -2], 'crush');
}

// The pit has two open ends. Run along it, round the end of the ramp, then up the incline.
function fromBelow(c: C, i: number) {
  const g = host(c), v = g.s.army.view, m = c.counters, [u, w] = across(v.x[i], v.z[i]);
  if (v.y[i] >= STAGE - 0.07) { delete m['pit/leg']; return false; }
  if (m['pit/leg'] === undefined) {
    if (v.y[i] > STAGE - 1) return false;
    m['pit/side'] = u < 0 ? -1 : 1;
    m['pit/leg'] = Math.abs(u) >= 9.8 && w < 3.2 ? 2 : 0;
  }
  const side = m['pit/side'];
  // The upright beside the pit is at u=10. Turn inside it before heading for the foot.
  if (m['pit/leg'] === 0 && side * u > 9.05) m['pit/leg'] = 1;
  if (m['pit/leg'] === 1 && w < 3.9) m['pit/leg'] = 2;
  if (m['pit/leg'] === 2 && Math.abs(w - 2) < 0.2) m['pit/leg'] = 3;
  const to = m['pit/leg'] === 0 ? stagePoint(side * 9.25, 6.35, -1.62)
    : m['pit/leg'] === 1 ? stagePoint(side * 9.42, 3.72, -1.62)
    : m['pit/leg'] === 2 ? stagePoint(side * 9.6, 2, -1.62) : stagePoint(side * 6.6, 2);
  const moving = walk(c, i, to, 0, 3.8 / 30, 'pit');
  v.anim[i] = ANIMS.indexOf(moving ? 'run' : 'idle');
  return true;
}
/** Where the prompter sits: down front, in the middle, with only her head above the boards. */
export const BOX: Vec3 = stagePoint(0, 3.9);

/** Everything that happens between the first page and the last. Runs every tick once somebody has to have it out with him. */
export function fight(c: C) {
  const g = host(c), i = slot(c), a = g.s.army;
  if (i < 0) return;
  if (mark(c, 'fight')) { a.hp[i] = a.max[i]; c.counters['aim'] = 0; c.act({ signal: 'herald/alone' }); }
  hides(c);
  // His last bow and a raised castle can outlast the duel. The fire has the follow spot now.
  const light = c.id === 'herald' ? lights(c) : null;
  if (!fromBelow(c, i)) gently(c, () => script(c, stage(c, light)));
  if (c.id !== 'herald') return;
  // He gives a light away to nobody. While he is in it he plays to the seats.
  if (light && full(c) && c.counters['boss/herald/blow'] === undefined && c.counters['boss/herald/scene'] === undefined) {
    const v = a.view, h = areas.house.center;
    turnTo(g, i, Math.atan2(v.x[i] - h[0], v.z[i] - h[2]), 0.14);
  }
  // If he has held up the same scene for a full minute the audience turns on him.
  // Use the same visible throw as the one that interrupts his men, and give it time to land.
  const round = hits(c), key = 'house/heckle/' + round;
  if (!silenced(c) && !hiding(c) && since(c, round ? 'house/round/' + round : 'fight') >= 60) {
    if (mark(c, key)) {
      const v = a.view;
      c.act({ moveProp: 'thrown', at: [v.x[i], v.y[i] + 1.5, v.z[i]] });
      c.act({ signal: 'house/throws' });
      c.counters.throw = c.tick;
    }
    if (since(c, key) >= 0.5 && mark(c, key + '/hit')) {
      a.stun[i] = Math.max(a.stun[i], 30);
      strikes(c, 'herald');
      c.act({ signal: 'house/roars' });
    }
  } else house(c);
  if (!silenced(c)) turns(c);
  if (silenced(c) && mark(c, 'herald/quiet')) c.act({ signal: 'herald/silent' });
  offers(c);
  const o = g.s.objective, rig = current(c);
  if (o?.id === 'herald' && rig) {
    const ready = full(c) && c.prop(rig.prop)?.active;
    o.goal = hiding(c) ? 'Fight the company' : ready ? 'Use the rig now' : lit(c) ? 'Lure him into light' : 'Approach the lit rig';
  }
}
/** One can only pull what would do something: him in the light, or two of his men where it goes. */
function offers(c: C) {
  const r = lit(c);
  for (const rig of rigs) {
    const ready = since(c, rig.prop) < 0 || since(c, rig.prop) > PAUSE[rig.by], on = !spent(c, rig.by) && ready && ((r === rig && full(c)) || men(c, rig.at, 2.4) > 1);
    if (!!c.prop(rig.prop)?.active !== on) c.act({ setProp: rig.prop, active: on });
  }
}
export const PAUSE: Record<By, number> = { swing: SWING.seconds + SWING.reset, deck: SPIN.seconds + SPIN.reset, trap: 2, weight: 4 };

/** One thing after the other. First where the light is, then what it is for. */
/** While he hides no rope does anything: then it is his men, in front of the castle, and not the machine that comes after them. */
export const target = (c: C): Vec3 | null => (slot(c) < 0 || silenced(c) ? null : hiding(c) ? FRONT : (current(c)?.hand ?? where(c)));
const FRONT = stagePoint(0, -1.6, 0.05);
export const hint = (c: C): Action => (hiding(c) ? lines.menFirst : full(c) ? lines.pull : (current(c)?.say ?? lines.idleHerald));
