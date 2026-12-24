import type { Game } from './index.ts';
import type { UnitId, Vec3 } from '../shared/types.ts';
import { counter, unit as U, type State } from './state.ts';
import { habitOf, type HabitId } from './habits.ts';
import { mind, type TacticId } from './difficulty.ts';
import { HOLD, hold } from './nerve.ts';
import { guardOf } from './pressure.ts';

// What the army does about a habit. An answer can be seen before it works, it makes sense for men with
// swords, it costs them something, and it opens another door. No answer takes a weapon away from anybody:
// a grenade still kills whoever stands beside it. They only stop standing beside it.

export type AnswerId = 'spread' | 'mantlet' | 'smoke' | 'decoy' | 'watch' | 'hounds' | 'stakes';
export interface Answer {
  id: AnswerId;
  against: HabitId;
  /** First day on which the army knows how. */
  day: number;
  /** For designers, hints and the lab: what a player sees, and what it opens. */
  shows: string;
  opens: string;
  /** Said once in a mission by whoever is closest, when he sees it for the first time. */
  line: string;
  /** How a group that carries it comes. */
  side?: 'ahead' | 'left' | 'right' | 'behind';
  tactic?: TacticId;
}
export const ANSWERS: readonly Answer[] = [
  {
    id: 'spread', against: 'blast', day: 0,
    shows: 'They walk three metres apart, wide across the street.',
    opens: 'No shield wall and nobody covers his neighbour. A rifle picks them off one by one, and one can walk between them.',
    line: 'They’re keeping apart now. So pick them off.',
  },
  {
    id: 'mantlet', against: 'far', day: 2,
    shows: 'A wall of planks on wheels comes first, the others walk behind it.',
    opens: 'It is slow, looks one way, and puts them all in one spot: go round it, or throw something over it.',
    line: 'They’re all behind that thing. Go around!',
  },
  {
    id: 'smoke', against: 'still', day: 0, tactic: 'screen',
    shows: 'Arms go up, pots fly, and a grey wall stands between you and them.',
    opens: 'They cannot see you either. Leave, and they storm an empty corner. A blast clears it.',
    line: 'Smoke! They can’t see us either. Move!',
  },
  {
    id: 'decoy', against: 'officer', day: 1,
    shows: 'Two of them behave like officers: one wears the coat and says nothing, a plain man at the back does the shouting.',
    opens: 'The real one has no mail and no guard. Listen for him, and one shot breaks all of them.',
    line: 'That wasn’t him. The one who’s yelling, that’s him!',
  },
  {
    id: 'watch', against: 'roof', day: 0,
    shows: 'Crossbows stay back at the corners and look up.',
    opens: 'Those men are missing in the street, and they are slow to turn: come down on the other side.',
    line: 'They’re watching the roofs. Nobody’s watching the street.',
  },
  {
    id: 'hounds', against: 'past', day: 0, side: 'ahead', tactic: 'wait',
    shows: 'A post with dogs across the way you are going, barking before you are there.',
    opens: 'They all stand in front of you. The way round and the way back are empty, and dogs die from one hit.',
    line: 'Dogs up ahead. They put them all in front.',
  },
  {
    id: 'stakes', against: 'truck', day: 1, side: 'ahead', tactic: 'wait',
    shows: 'A block of spears stands across the road and does not step aside.',
    opens: 'They stand shoulder to shoulder and look down the road. Get out and come from the side.',
    line: 'Spears across the road. Get out, go around the side!',
  },
];
export const answer = (id: AnswerId) => ANSWERS.find((a) => a.id === id)!;

export interface Active {
  id: AnswerId;
  /** Whose habit it is. */
  player: number;
  since: number;
  /** Groups that came with it. After three they have tried it long enough. */
  brought: number;
}
/** A group that carries something. */
interface Bearers {
  id: AnswerId;
  slots: number[];
  ids: number[];
  first: number;
  count: number;
}
interface Mask {
  /** Ids of the man in the coat and of the man who gives the orders. */
  worn: number;
  real: number;
  slot: number;
  cry: number;
}
export interface Army {
  on: Active[];
  /** By answer: not again before this tick. */
  after: Partial<Record<AnswerId, number>>;
  said: AnswerId[];
  bearers: Bearers[];
  masks: Mask[];
  /** Pots in the air: tick, x, y, z. */
  pots: number[][];
  mood: string;
  reviewed: number;
  spoke: number;
}
export function army(g: Game): Army {
  const s = g.s as State & { answers?: Army };
  return (s.answers ??= { on: [], after: {}, said: [], bearers: [], masks: [], pots: [], mood: '', reviewed: -9999, spoke: -999 });
}
export const active = (g: Game, id: AnswerId) => army(g).on.find((a) => a.id === id);

/** Groups before they give an answer up, and ticks before they come back to it. */
const TRIES = 3,
  LONGEST = 30 * 300,
  AGAIN = 30 * 240,
  REVIEW = 30 * 75;

/** They talk it over while nobody fights: when the director starts again after a rest, or after 75 s without one. */
function review(g: Game) {
  const s = g.s,
    m = army(g),
    { notices, answers } = mind(g),
    mood = s.acts.mood,
    fresh = mood === 'build' && m.mood !== 'build';
  m.mood = mood;
  if (mood !== 'build' || (!fresh && s.time - m.reviewed < REVIEW)) return;
  m.reviewed = s.time;
  for (let n = m.on.length - 1; n >= 0; n--) {
    const a = m.on[n],
      gone = habitOf(g, answer(a.id).against).share < notices - 0.2;
    if (!gone && a.brought < TRIES && s.time - a.since < LONGEST) continue;
    m.on.splice(n, 1);
    m.after[a.id] = s.time + (gone ? 0 : AGAIN);
    signal(g, a.id, 'over');
  }
  const day = g.mission.day ?? 99,
    options = ANSWERS.filter((a) => a.day <= day && s.time >= (m.after[a.id] ?? 0) && !m.on.some((o) => o.id === a.id))
      .map((a) => ({ a, ...habitOf(g, a.against) }))
      .filter((o) => o.share >= notices)
      .sort((p, q) => q.share - p.share);
  // One new thing at a time, so that everybody can see what it is.
  if (options.length && m.on.length < answers) {
    const { a, player } = options[0];
    m.on.push({ id: a.id, player, since: s.time, brought: 0 });
    signal(g, a.id, 'on');
    counter(s, 'answers');
  }
}
const signal = (g: Game, id: AnswerId, what: string, at?: Vec3) => g.events.push({ type: 'mission', id: g.mission.id, phase: `answer/${id}/${what}`, ...(at && { at }) });

/** The answer the next group should carry: the one that has been shown least. */
export function carried(g: Game): Active | undefined {
  return army(g)
    .on.filter((a) => a.brought < TRIES)
    .sort((a, b) => a.brought - b.brought)[0];
}
/** Changes who comes. It never adds a man: what they carry or wait for costs them somebody in the fight. */
export function dress(g: Game, id: AnswerId, units: UnitId[]): UnitId[] {
  const n = units.length,
    day = g.mission.day ?? 99;
  if (id === 'mantlet') return ['mantlet' as UnitId, ...units.filter((u) => u !== 'cavalry' && u !== 'dog').concat('levy', 'levy').slice(0, Math.max(2, n - 1))];
  if (id === 'watch') return (day ? ['crossbowman', 'climber', 'crossbowman', 'levy'] : ['crossbowman', 'levy', 'crossbowman', 'levy']).slice(0, Math.max(3, n - 1)) as UnitId[];
  if (id === 'hounds') return Array.from({ length: Math.max(3, n) }, (_, i) => (i % 5 < 2 ? 'dog' : i % 2 ? 'levy' : 'spearman'));
  if (id === 'stakes') return Array.from({ length: Math.max(3, n) }, () => 'spearman');
  if (id === 'decoy') {
    // The coat, somebody beside him, and the plain man: so that they are together even in the first half of a pincer.
    const [next, ...rest] = units.filter((u) => u !== 'sergeant' && u !== 'bearer').concat('levy', 'levy', 'spearman');
    return ['sergeant', next, 'levy', ...rest.slice(0, Math.max(3, n) - 3)];
  }
  return units;
}
/** The men who came with it, as soon as they are on the ground. */
export function enlisted(g: Game, id: AnswerId, first: number, count: number) {
  const m = army(g),
    a = g.s.army,
    v = a.view,
    on = active(g, id),
    slots = Array.from({ length: count }, (_, i) => first + i);
  if (on) on.brought++;
  m.bearers.push({ id, slots, ids: slots.map((i) => v.id[i]), first, count });
  if (m.bearers.length > 6) m.bearers.shift();
  if (id !== 'decoy' || count < 3) return;
  const worn = slots.find((i) => v.unit[i] === U.sergeant),
    real = slots.findLast((i) => v.unit[i] === U.levy);
  if (worn === undefined || real === undefined) return;
  // An ordinary man in a better coat. He is not made of anything stronger than the others.
  a.hp[worn] = a.max[worn] = a.max[real];
  a.morale[real] = 90;
  m.masks.push({ worn: v.id[worn], real: v.id[real], slot: real, cry: 0 });
  if (m.masks.length > 4) m.masks.shift();
}

/** Is he the one they follow? Asked when he falls. Replaces the question whether he looks like an officer. */
export function leads(g: Game, id: number, unit: UnitId | number) {
  const masks = (g.s as { answers?: Army }).answers?.masks;
  if (masks?.length) for (const m of masks) if (m.worn === id || m.real === id) return m.real === id;
  return unit === 'sergeant' || unit === 'bearer' || unit === U.sergeant || unit === U.bearer;
}

function speak(g: Game, id: AnswerId, at: Vec3) {
  const m = army(g);
  if (m.said.includes(id) || g.s.time - m.spoke < 150) return;
  m.said.push(id);
  m.spoke = g.s.time;
  signal(g, id, 'seen', at);
  g.runtime.act({ line: answer(id).line, speaker: 'player' });
}
/** Has one of the players the thing in front of him? */
function visible(g: Game, i: number, reach: number) {
  const v = g.s.army.view;
  return g.s.players.some((p) => {
    const dx = v.x[i] - p.position[0],
      dz = v.z[i] - p.position[2],
      d = Math.hypot(dx, dz);
    return (
      p.health > 0 &&
      d < reach &&
      -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) > d * 0.6 &&
      !g.world.covered(p.position[0], p.position[1] + 1.6, p.position[2], v.x[i], v.y[i] + 1.4, v.z[i])
    );
  });
}

const APART = 2.7;
/** Those who are not at his throat step away from each other, a hand's breadth at a time. */
function scatter(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view,
    c = g.crowd,
    w = g.world;
  for (let n = 0; n < c.count; n++) {
    const i = c.index[n],
      d = c.distance[i];
    if (d > 45) break;
    if (d < 7 || (i + s.time) % 5 || !a.hp[i] || b.pose[i] || a.cast[i] || a.wind[i] || a.stun[i] || a.climb[i] || a.rail[i] || a.deck[i] || a.boss[i] || b.engine[i] || a.panic[i] || a.narrow[i]) continue;
    const u = Math.floor(b.x[i]),
      v = Math.floor(b.z[i]);
    let x = 0,
      z = 0;
    for (let m = u - 3; m <= u + 3; m++)
      for (let o = v - 3; o <= v + 3; o++) {
        let limit = 6;
        for (let j = c.buckets[c.hash(m, o)]; j >= 0 && limit--; j = c.links[j]) {
          if (j === i || !a.hp[j] || Math.abs(b.y[i] - b.y[j]) > 1.2) continue;
          const dx = b.x[i] - b.x[j],
            dz = b.z[i] - b.z[j],
            r = Math.hypot(dx, dz);
          if (r >= APART || r < 0.01) continue;
          x += (dx / r) * (APART - r);
          z += (dz / r) * (APART - r);
        }
      }
    const l = Math.hypot(x, z);
    if (l < 0.15) continue;
    const step = Math.min(0.36, l * 0.5) / l,
      X = b.x[i] + x * step,
      Z = b.z[i] + z * step;
    if (w.boxes.length || w.ground || w.lot) {
      const y = w.groundHeight(X, Z, b.y[i] + 0.4);
      if (Math.abs(y - b.y[i]) > 0.35 || w.blocked(X, y, Z, b.flags[i] & 8 ? 0.42 : 0.28, 1.66)) continue;
      b.y[i] = y;
    }
    b.x[i] = X;
    b.z[i] = Z;
  }
}
/** Do three of those he can see stand well apart from each other? Then one can talk about it. */
function apart(g: Game) {
  const c = g.crowd,
    v = g.s.army.view,
    seen: number[] = [];
  for (let n = 0; n < c.count && seen.length < 4; n++) {
    const i = c.index[n],
      d = c.distance[i];
    if (d > 40) break;
    if (d < 9 || !g.s.army.hp[i] || v.pose[i] || !visible(g, i, 40)) continue;
    if (seen.some((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < APART * 0.8)) return -1;
    seen.push(i);
  }
  return seen.length > 2 ? seen[0] : -1;
}

/** Up to three of these men throw a pot between themselves and him. The smoke stands half a second later. */
export function throwSmoke(g: Game, slots: readonly number[], player: number) {
  const s = g.s,
    a = s.army,
    b = a.view,
    p = s.players[g.playerIndex(player)];
  if (!p || p.health <= 0 || s.smoke.length > 25) return false;
  const q = p.position,
    hands = slots
      .filter((i) => {
        const d = Math.hypot(b.x[i] - q[0], b.z[i] - q[2]);
        return a.hp[i] > 0 && !b.engine[i] && b.unit[i] !== U.dog && !(b.flags[i] & 8) && !a.wind[i] && !a.stun[i] && d > 9 && d < 30 && !g.world.covered(b.x[i], b.y[i] + 1.6, b.z[i], q[0], q[1] + 1.4, q[2]);
      })
      .slice(0, 3);
  if (!hands.length) return false;
  const [x, z] = [b.x[hands[0]], b.z[hands[0]]],
    d = Math.hypot(x - q[0], z - q[2]);
  for (let n = -1; n < 2; n++) {
    const X = q[0] + (x - q[0]) * 0.5 - ((z - q[2]) / d) * n * 3.4,
      Z = q[2] + (z - q[2]) * 0.5 + ((x - q[0]) / d) * n * 3.4;
    army(g).pots.push([s.time + 15, X, g.world.groundHeight(X, Z, q[1] + 1) + 1, Z]);
  }
  for (const i of hands) hold(g, i, HOLD.toss, 16);
  counter(s, 'answers/pots');
  return true;
}

export function answersTick(g: Game) {
  const s = g.s,
    a = s.army,
    v = a.view,
    m = army(g);
  review(g);
  for (let n = m.pots.length - 1; n >= 0; n--) {
    const [at, x, y, z] = m.pots[n];
    if (s.time < at) continue;
    m.pots.splice(n, 1);
    s.smoke.push({ soldier: 60000 + (s.serial++ % 5000), position: [x, y, z], radius: 3.6, ticks: 240 });
    if (active(g, 'smoke')) speak(g, 'smoke', [x, y, z]);
  }
  if (active(g, 'spread')) {
    // Nobody can stand shoulder to shoulder and three metres apart.
    if (s.time % 15 === 0) for (const p of s.players) guardOf(g, p).wall = Math.max(guardOf(g, p).wall, s.time + 60);
    scatter(g);
    const i = s.time % 30 || m.said.includes('spread') ? -1 : apart(g);
    if (i >= 0) speak(g, 'spread', [v.x[i], v.y[i], v.z[i]]);
  }
  const smoke = active(g, 'smoke');
  if (smoke && s.time % 30 === 0) {
    // The pots are in their hands already.
    const cast = s.casts[smoke.player],
      few = s.squads[smoke.player];
    if (cast) cast.smoke = Math.min(cast.smoke, s.time + 180);
    if (few) few.smoke = Math.min(few.smoke, s.time + 240);
  }
  for (const mask of m.masks) {
    const i = mask.slot;
    // Once the real one is gone the coat stays a coat.
    if (v.id[i] !== mask.real || a.hp[i] <= 0) continue;
    for (const e of g.events)
      if (e.type === 'soldierDeath' && e.soldier === mask.worn) {
        // Nobody runs. The plain man at the back gives the next order.
        mask.cry = 0;
        signal(g, 'decoy', 'fell', [...e.position]);
        m.spoke = -999;
        speak(g, 'decoy', [v.x[i], v.y[i], v.z[i]]);
      }
    if (v.pose[i] || s.time < mask.cry || a.panic[i] || a.wind[i] || a.stun[i]) continue;
    mask.cry = s.time + 105;
    hold(g, i, HOLD.shout, 30);
    signal(g, 'decoy', 'order', [v.x[i], v.y[i] + 1.6, v.z[i]]);
  }
  if (s.time % 15) return;
  for (let n = m.bearers.length - 1; n >= 0; n--) {
    const b = m.bearers[n],
      left = b.slots.filter((i, k) => v.id[i] === b.ids[k] && a.hp[i] > 0);
    if (!left.length) {
      m.bearers.splice(n, 1);
      continue;
    }
    if (b.id === 'spread' || b.id === 'smoke' || b.id === 'decoy') continue;
    const sign = left.find((i) => (b.id === 'mantlet' ? v.engine[i] === 5 : b.id === 'watch' ? v.unit[i] === U.crossbowman : b.id === 'hounds' ? v.unit[i] === U.dog : true));
    if (sign !== undefined && visible(g, sign, 60)) speak(g, b.id, [v.x[sign], v.y[sign], v.z[sign]]);
  }
}
