import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { pictured } from '../../../src/sim/director.ts';
import { strike } from '../../../src/shared/movement.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, onIt, stagePoint, STAGE } from './machines.ts';
import { coming, company, house, rigs, type By } from './fight.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import { boo, clears, loud, part } from './wardrobe.ts';
import { lines } from './lines.ts';

// Three scenes on three sets: a storm at sea, a wood, a battle. They run the same way whoever is in them and however they came.
//
//   The prompter whispers what he wants, and a light waits on the boards for whoever is to do it.
//   Step into it and do it: the scene goes over you and round you, and the house claps.
//   Pull the rope or the crank that has a lamp instead: it goes wrong, the house roars, and his extras forget that it is a play.
//   With two or more there is a second light. Whoever does the same in it makes a chorus, and the house likes that better still.
//   Do nothing: he cannot leave a light empty, so he plays your part himself. And the wave takes whoever stands about.
//
// The third is what beats him later. Nothing here kills anybody, and nothing waits: a cue ends as soon as it is answered.
type C = MissionContext;
type Place = readonly [u: number, v: number];
type Event = 'wave' | 'beam' | 'charge' | 'arrows';
export interface Cue {
  say: Action;
  /** Where the light goes while somebody does it. One place, or several. */
  path: readonly Place[];
  /** Be there. Be there and low. Be there and do not move. */
  need: 'stand' | 'low' | 'still';
  /** Seconds of doing it. */
  hold: number;
  event: Event;
  /** The machine that spoils it best. It has the lamp. */
  by?: By;
  /** Not a cue at all: they have been given real swords. It ends when they have had enough, or the party has. */
  real?: true;
}
export interface Scene { id: 'storm' | 'wood' | 'battle' | 'swords'; title?: Action; pieces: readonly string[]; /** They stay for the next one. */ keep?: true; units: readonly UnitId[]; cues: readonly Cue[] }

const at = (by: By): Place => across(...((p: Vec3) => [p[0], p[2]] as const)(rigs.find((r) => r.by === by)!.at));
const ring = (r: number, n = 8): Place[] => Array.from({ length: n + 1 }, (_, i) => [r * Math.sin((i / n) * 5.4 - 0.6), r * Math.cos((i / n) * 5.4 - 0.6)] as Place);
export const SCENES: readonly Scene[] = [
  { id: 'storm', title: lines.storm, pieces: ['ship'], units: ['levy', 'levy', 'spearman'], cues: [
    { say: lines.cueMast, path: [at('swing')], need: 'stand', hold: 2.8, event: 'wave', by: 'swing' },
    { say: lines.cueShip, path: [[-4.2, 1.8], [0, 2.4], [4.2, 1.2]], need: 'stand', hold: 5, event: 'wave' },
    { say: lines.cueLow, path: [at('swing')], need: 'low', hold: 2.4, event: 'wave', by: 'swing' },
  ] },
  { id: 'wood', title: lines.wood, pieces: ['tree/0', 'tree/1', 'tree/2', 'tree/3'], units: ['levy', 'spearman', 'levy'], cues: [
    { say: lines.cueTree, path: [at('weight')], need: 'still', hold: 3.4, event: 'beam', by: 'weight' },
    { say: lines.cueWalk, path: [[-4.4, -0.6], [-1.2, 1.2], [1.6, -0.8], [4.4, 1.2]], need: 'stand', hold: 6.5, event: 'beam' },
    { say: lines.cueLantern, path: [at('weight')], need: 'low', hold: 3, event: 'beam', by: 'weight' },
  ] },
  { id: 'battle', title: lines.battle, keep: true, pieces: ['tower/0', 'tower/1'], units: ['manAtArms', 'levy', 'spearman'], cues: [
    { say: lines.cueRun, path: [at('trap')], need: 'stand', hold: 2.4, event: 'charge', by: 'trap' },
    { say: lines.cueTurn, path: ring(1.7), need: 'stand', hold: 7, event: 'charge', by: 'deck' },
    { say: lines.cueArrows, path: [[-3.2, 1.2]], need: 'low', hold: 2.4, event: 'arrows', by: 'deck' },
  ] },
  // The same battle once more, because the first one was too quiet for him.
  { id: 'swords', pieces: ['tower/0', 'tower/1'], units: ['manAtArms', 'levy', 'spearman'], cues: [
    { say: lines.cueReal, path: [[0, 2.4]], need: 'stand', hold: 1, event: 'charge', real: true },
  ] },
];
export const sceneOf = (c: C) => SCENES.find((s) => s.id === c.id);
export const over = (c: C, id: string) => c.counters[id + '/done'] !== undefined;

/** Metres. */
const POOL = 1.5;
/** Seconds: before the first cue, until he does it himself, between two, for each event, and for a fight. */
const OPENS = 5, WAITS = 11, GAP = 1.6, BRAWL = 18, REAL = 105;
export const LASTS: Record<Event, number> = { wave: 2.6, beam: 3.2, charge: 2.2, arrows: 1.6 };
/** What the light is doing: it waits, he has it, it has gone wrong. */
const OPEN = 0, HIS = 1, WRONG = 2;

const alive = (p: { health: number }) => p.health > 0;
const inHall = (p: { health: number; position: Vec3 }) => { const [u, v] = across(p.position[0], p.position[2]); return alive(p) && Math.abs(u) < 11 && v > -7 && v < 13 && p.position[1] > STAGE - 1.9; };
const upon = (p: { health: number; position: Vec3 }) => { const [u, v] = across(p.position[0], p.position[2]); return alive(p) && Math.abs(u) < 7.4 && v > -5.4 && v < 5.6 && Math.abs(p.position[1] - STAGE) < 1.2; };
/** A point along a path of places, 0 to 1. */
export function along(path: readonly Place[], k: number): Place {
  const x = Math.min(0.9999, Math.max(0, k)) * (path.length - 1), i = Math.floor(x), a = path[i], b = path[i + 1] ?? a;
  return [a[0] + (b[0] - a[0]) * (x - i), a[1] + (b[1] - a[1]) * (x - i)];
}
/** Where the light is now, whoever is in it. */
export const pool = (c: C): Vec3 | null => { const p = c.prop('mark'); return p?.active ? p.position : null; };
/** The machine that has the lamp just now. One hears the whisper first. */
export const lamp = (c: C) => { const s = sceneOf(c), k = c.id + '/'; return s && !real(c) && c.counters[k + 'at'] !== undefined && c.counters[k + 'st'] !== WRONG && since(c, k + 'at') > (c.counters['read/dark'] !== undefined ? 5 : c.counters['read/ahead'] !== undefined ? 0.4 : 2.2) ? s.cues[c.counters[k + 'i']].by : undefined; };
/** Where he reads from as long as there is a scene: down front on the left, out of the way of his own waves. */
export const DESK = stagePoint(-5.6, 3.7);

/** The set goes up, once. Whoever draws in the very tick in which an act begins comes here before the scene itself does. */
function opens(c: C, s: Scene) {
  const m = c.counters, k = s.id + '/';
  if (!mark(c, k + 'began')) return;
  m[k + 'i'] = -1;
  m[k + 'next'] = c.tick + (s.title ? OPENS : 1.5) * 30;
  if (s.title) for (const id of s.pieces) c.act({ piece: id, do: 'start' });
  c.act({ signal: 'scene/' + s.id });
  // Whoever dropped the four through the floor has just heard from him, and has to hear why. No title on top of that.
  if (s.title && !(since(c, 'said/accident') >= 0 && since(c, 'said/accident') < 6)) c.act(s.title);
}
/** One tick of the scene that is on. */
export function scenes(c: C) {
  const s = sceneOf(c);
  if (!s) return;
  const m = c.counters, k = s.id + '/', g = host(c);
  const o = g.s.objective;
  if (o?.id === s.id && !real(c)) {
    const cue = s.cues[m[k + 'i']];
    o.goal = !c.players.some(inHall) ? 'Return to the stage'
      : m[k + 'at'] === undefined || m[k + 'st'] === HIS ? undefined
      : m[k + 'st'] === WRONG ? 'Fight the company'
      : cue.need === 'low' ? 'Crouch in the light' : cue.need === 'still' ? 'Stand still in light'
      : cue.path.length > 1 ? 'Follow the light' : 'Enter the light';
  }
  opens(c, s);
  if (over(c, s.id)) return;
  extras(c, s);
  // Give a player knocked into the wings time to return. After that the Herald
  // plays their part. Repeated trips backstage cannot freeze the scene clock.
  if (!c.players.some(inHall) && !real(c) && (m[k + 'pause'] ?? 0) < 25 * 30) {
    m[k + 'pause'] = (m[k + 'pause'] ?? 0) + 1;
    for (const key of ['next', 'at', 'his', 'wrong', 'event']) if (m[k + key] !== undefined) m[k + key]++;
    return;
  }
  // Whoever came in with a gun gets the same scene, only that nobody in it is acting.
  if (loud(c) && since(c, k + 'began') > 3) c.act({ group: 'extras', pose: 'join' });
  event(c, s);
  if (m[k + 'at'] === undefined) { if (c.tick >= m[k + 'next']) begins(c, s); return; }
  const cue = s.cues[m[k + 'i']], t = since(c, k + 'at'), done = m[k + 'p'];
  const spoiled = rigs.some((r) => (m[r.prop] ?? -1) >= m[k + 'at']);
  if (m[k + 'st'] !== WRONG && spoiled) return wrong(c, s, true);
  if (m[k + 'st'] === WRONG) {
    // His extras have had enough of being hit by scenery. When they are done there is a play again.
    const w = since(c, k + 'wrong'), left = c.alive('extras') + c.alive('company');
    if (cue.real) {
      house(c);
      // Whoever has gone down in it and begins again meets one lot fewer each time, never weaker men.
      const lots = Math.max(2, 5 - g.s.acts.retries), time = REAL - 18 * (5 - lots);
      if (m[k + 'event'] === undefined && w > 1) starts(c, s);
      // The next lot comes when this one is nearly beaten, or when it has had its time. Whoever is quick is through sooner.
      const few = c.players.length < 2 ? 2 : 2 + c.players.length, here = coming(c);
      for (let n = 1; n <= lots; n++) {
        const age = n < 2 ? w : since(c, k + 'wave' + (n - 1));
        if (age > (n < 2 ? 3 : 9) && (n < 2 || here <= few || age > 14) && mark(c, k + 'wave' + n)) { company(c, n, c.players.length < 2 ? Math.min(5, n + 2) : Math.min(7, n + 4), 3); break; }
        if (m[k + 'wave' + n] === undefined) break;
      }
      // The last few see that they are the last few.
      if (w > time || (since(c, k + 'wave' + lots) > 9 && here <= few)) ends(c, s, 'spoiled');
      return;
    }
    if (w > 3 && (w > BRAWL || c.alive('extras') + c.alive('company') < 2)) ends(c, s, 'spoiled');
    return;
  }
  const [u, v] = along(cue.path, done), spot = stagePoint(u, v, 0.05), lamp = c.prop('mark')!;
  if (Math.hypot(lamp.position[0] - spot[0], lamp.position[2] - spot[2]) > 0.02) c.act({ moveProp: 'mark', at: spot });
  if (m[k + 'st'] === HIS) {
    const h = since(c, k + 'his');
    if (h > 1.8 && m[k + 'event'] === undefined) starts(c, s);
    if (m[k + 'event'] !== undefined && since(c, k + 'event') > LASTS[cue.event]) ends(c, s, 'his');
    return;
  }
  const who = g.s.players.find((p) => upon(p) && Math.hypot(p.position[0] - spot[0], p.position[2] - spot[2]) < POOL), low = who && (who.stance === 'crouch' || who.stance === 'dive' || who.stance === 'downed'),
    does = !!who && (cue.need === 'stand' || (cue.need === 'low' ? !!low : Math.hypot(who.velocity[0], who.velocity[2]) < 0.5));
  const other = second(c, u, v);
  if (other) {
    const also = g.s.players.find((p) => p !== who && upon(p) && Math.hypot(p.position[0] - other[0], p.position[2] - other[2]) < POOL), down = also && (also.stance === 'crouch' || also.stance === 'dive');
    if (also && does && (cue.need === 'stand' || (cue.need === 'low' ? down : Math.hypot(also.velocity[0], also.velocity[2]) < 0.5))) m[k + 'p2'] = (m[k + 'p2'] ?? 0) + 1 / 30 / cue.hold;
  }
  if (does !== !!m[k + 'in']) { m[k + 'in'] = does ? 1 : 0; if (does) c.act({ signal: 'mark/full' }); }
  // Whoever is dressed as a tree has less to do to be one.
  if (does) m[k + 'p'] = Math.min(1, done + 1 / 30 / (cue.hold * (s.id === 'wood' && part(c, who!.id) === 'tree' ? 0.6 : 1)));
  if (m[k + 'p'] > 0.3 && m[k + 'event'] === undefined) starts(c, s);
  if (m[k + 'p'] >= 1 && since(c, k + 'event') > LASTS[cue.event]) return ends(c, s, 'played');
  // In the light but doing it wrong gives them a while longer. Then he shows them.
  if (m[k + 'event'] === undefined && t > WAITS + (who ? 5 : 0) + (m['read/ahead'] !== undefined ? 4 : 0)) { m[k + 'st'] = HIS; m[k + 'his'] = c.tick; c.act({ signal: 'herald/steps' }); if (mark(c, 'said/steps')) c.act(lines.steps); }
  // The scene has gone over somebody who then walked out of it.
  if (t > 26) ends(c, s, 'played');
}
/** The light for whoever else is there: the same thing three metres further on, or none for somebody alone. */
function second(c: C, u: number, v: number): Vec3 | null {
  const q = c.prop('mark2'), on = c.players.filter(alive).length > 1;
  if (!q) return null;
  if (q.active !== on) c.act({ setProp: 'mark2', active: on });
  if (!on) return null;
  // First what to do, then that there is room for two.
  if (since(c, c.id + '/at') > 3 && mark(c, 'said/chorus')) c.act(lines.chorus);
  const at = stagePoint(u > 0.5 ? u - 3 : u + 3, v, 0.05);
  if (Math.hypot(q.position[0] - at[0], q.position[2] - at[2]) > 0.02) c.act({ moveProp: 'mark2', at });
  return at;
}
function begins(c: C, s: Scene) {
  const m = c.counters, k = s.id + '/', i = ++m[k + 'i'], cue = s.cues[i];
  m[k + 'at'] = c.tick; m[k + 'p'] = 0; m[k + 'st'] = OPEN; m[k + 'in'] = 0;
  delete m[k + 'event']; delete m[k + 'his']; delete m[k + 'wrong']; delete m[k + 'p2'];
  c.act({ moveProp: 'mark', at: stagePoint(...cue.path[0], 0.05) });
  c.act({ setProp: 'mark', active: true });
  c.act({ signal: 'mark/waits' });
  c.act({ signal: `cue/${s.id}/${i}` });
  clears(c);
  c.act(cue.say);
  if (cue.real) {
    const o = host(c).s.objective;
    if (o?.id === 'swords') o.goal = 'Fight the company';
    m[k + 'st'] = WRONG; m[k + 'wrong'] = c.tick;
    dark(c);
    c.act({ signal: 'battle/real' });
    boo(c, REAL);
    c.act({ group: 'extras', pose: 'join' });
  } else if (loud(c) && i) company(c, i, 1);
}
/** A battle with real swords in it: then every rope on the stage is worth pulling. */
export const real = (c: C) => { const s = sceneOf(c), k = c.id + '/'; return !!s && c.counters[k + 'at'] !== undefined && !!s.cues[c.counters[k + 'i']].real; };
function starts(c: C, s: Scene) {
  const m = c.counters, k = s.id + '/', { event: what } = s.cues[m[k + 'i']];
  m[k + 'event'] = c.tick;
  c.act({ signal: 'event/' + what });
}
/** Both lights. */
const dark = (c: C) => { for (const id of ['mark', 'mark2']) if (c.prop(id)?.active) c.act({ setProp: id, active: false }); };
/** The light goes out, and the house says what it thinks. */
function ends(c: C, s: Scene, how: 'played' | 'his' | 'spoiled') {
  const m = c.counters, k = s.id + '/', last = m[k + 'i'] >= s.cues.length - 1;
  delete m[k + 'at'];
  m[k + 'next'] = c.tick + GAP * 30;
  dark(c);
  // Whoever of them is still upright goes back to being a sailor.
  if (how === 'spoiled') delete m['brawl'];
  if (how === 'spoiled' && !loud(c)) { c.act({ group: 'extras', pose: 'patrol' }); c.act({ group: 'company', pose: 'flee' }); }
  if (how !== 'spoiled') c.act({ signal: how === 'played' ? 'house/claps' : 'house/coughs' });
  if (how === 'played') m['obeyed'] = (m['obeyed'] ?? 0) + 1;
  if (how === 'played' && m[k + 'p2'] > 0.5) { m['house'] = (m['house'] ?? 0) + 1; c.act({ signal: 'house/chorus' }); }
  if (!last) return;
  m[k + 'done'] = c.tick;
  if (!s.keep) for (const id of s.pieces) c.act({ piece: id, do: 'then' });
  if (c.alive('extras')) c.act({ group: 'extras', pose: 'flee' });
}
/** Somebody has had enough of acting. The house claps, and his extras do not. */
export function drawn(c: C) {
  const s = sceneOf(c);
  if (!s || over(c, s.id)) return;
  opens(c, s);
  if (c.counters[s.id + '/at'] === undefined) begins(c, s);
  if (c.counters[s.id + '/st'] !== WRONG) wrong(c, s);
}
/** Somebody has pulled something. The house has not laughed like that since the war began. */
function wrong(c: C, s: Scene, spoiled = false) {
  const m = c.counters, k = s.id + '/', his = m[k + 'st'] === HIS;
  m[k + 'st'] = WRONG;
  m[k + 'wrong'] = c.tick;
  dark(c);
  c.act({ signal: 'house/roars' });
  m['house'] = (m['house'] ?? 0) + (his && spoiled ? 3 : 2);
  if (his && spoiled) { m['h/down'] = c.tick; c.act({ signal: 'herald/pratfall' }); }
  c.act(his && spoiled ? lines.pratfall : [lines.wrong1, lines.wrong2, lines.wrong3][Math.min(2, SCENES.indexOf(s))]);
  boo(c);
  // A sergeant's coat is a sergeant's coat. Some of them look at it and stay where they are.
  const shy = c.players.some((p) => part(c, p.id) === 'sergeant');
  c.act({ group: 'extras', pose: 'join' });
  if (!shy || loud(c)) company(c, m[k + 'i'], 0);
}

/** Those who play the sailors, the trees and the other army. Where the light never goes. */
const EXTRAS: Place[] = [[-5.6, -3.2], [5.8, -3.4], [6.2, 2.6], [-6.2, 0.4], [6.3, -0.6]], ELSEWHERE: Place[] = [[-6.4, -4.6], [6.4, -4.6], [-6.5, 2.4], [6.5, 1], [0.5, -4.7], [-6.5, -1.4]];
/** So many on the boards at once, no more: fight.ts counts the same way. */
const BOARDS = 19;
/** They come on where nobody looks just now. Whoever finds no such place waits behind the scenery for one. */
function extras(c: C, s: Scene) {
  const m = c.counters, k = s.id + '/', all = 2 + Math.min(4, c.players.length), come = m[k + 'come'] ?? 0;
  if (come >= Math.min(all, EXTRAS.length) || m[k + 'done'] !== undefined) return;
  // The boards hold so many. Whoever is late for the scene does not squeeze in between those who fight there by now.
  if (c.alive('extras') + c.alive('company') >= BOARDS) return;
  // The lens is several steps behind the player. An empty place just
  // behind his shoulder is often in the middle of the picture.
  const g = host(c);
  const free = ([u, v]: Place) => {
    const at = stagePoint(u, v);
    return !c.near(at, 6.5) && !onIt(c, at, 0.9) && !c.sees(at, 40) &&
      !c.players.some(p => p.stance !== 'dead' && pictured(g, p, ...at, -0.15));
  };
  const place = [EXTRAS[come], ...EXTRAS, ...ELSEWHERE].find(free);
  if (!place) return;
  const [u, v] = place;
  c.act({ spawn: { unit: s.units[come % s.units.length], at: stagePoint(u, v), group: 'extras', pose: 'patrol', yaw: Math.atan2(u, v + 6) + 0.145, fixed: true, passive: true } });
  m[k + 'come'] = come + 1;
  // Whoever comes on late finds the others already at it.
  if (m[k + 'st'] === WRONG || loud(c)) c.act({ group: 'extras', pose: 'join' });
}

/** What goes over the stage. It never costs more than a bruise, and it never comes without being seen. */
function event(c: C, s: Scene) {
  const m = c.counters, k = s.id + '/', t = since(c, k + 'event'), what = m[k + 'event'] === undefined ? null : s.cues[m[k + 'i']]?.event;
  if (!what || t > LASTS[what]) return;
  const lamp = c.prop('mark')?.position, stamp = m[k + 'event'];
  for (const p of c.players) {
    const key = 'swept/' + p.id;
    if (!upon(p) || m[key] === stamp || [lamp, c.prop('mark2')?.active ? c.prop('mark2')!.position : undefined].some((l) => l && Math.hypot(p.position[0] - l[0], p.position[2] - l[2]) < POOL + 0.3)) continue;
    const [u, v] = across(p.position[0], p.position[2]), low = p.stance === 'crouch' || p.stance === 'dive';
    const [x, , z] = stagePoint(0, 0), to = (a: number, b: number): Vec3 => { const q = stagePoint(a, b); return [q[0] - x, 2.2, q[2] - z]; };
    let push: Vec3 | null = null;
    // Whoever jumps, jumps over it.
    if (what === 'wave' && Math.abs(u - waveAt(t)) < 0.7 && p.position[1] < STAGE + 0.5) push = to(6.5, 0.5);
    if (what === 'charge' && Math.abs(u) < 3.6 && Math.abs(v - chargeAt(t)) < 0.7) push = to(u < 0 ? -4 : 4, 5);
    if (what === 'arrows' && t > 0.6 && t < 1.1 && !low) push = to(0, 0.8);
    if (what === 'beam' && Math.hypot(u - beamAt(t)[0], v - beamAt(t)[1]) < 1.5 && Math.hypot(p.velocity[0], p.velocity[2]) > 0.8) push = to(0, 0.8);
    if (!push) continue;
    m[key] = stamp;
    strike(p, p.velocity[0] + push[0], p.velocity[2] + push[2]);
    if (what !== 'beam') p.velocity[1] = Math.max(p.velocity[1], push[1]);
    if (p.health > 30) { const from: Vec3 = [p.position[0] - push[0], STAGE + 1, p.position[2] - push[2]]; p.health -= 4; host(c).events.push({ type: 'playerHurt', player: p.id, from, amount: 4 }); }
    c.act({ signal: 'event/takes' });
  }
}
export const waveAt = (t: number) => -8.5 + (17 * t) / LASTS.wave;
export const chargeAt = (t: number) => -5.5 + (11 * t) / LASTS.charge;
export const beamAt = (t: number): Place => [5.5 * Math.sin((t / LASTS.beam) * Math.PI * 2), 1 + 1.6 * Math.cos((t / LASTS.beam) * Math.PI * 3)];

/** Where he stands while there is a scene, and what he does: at his desk, or in a light that nobody wanted. */
export function reads(c: C) {
  const boss = c.boss('herald'), g = host(c), s = sceneOf(c);
  if (!boss?.health) return;
  const m = c.counters, k = (s?.id ?? '') + '/', v = g.s.army.view, i = v.id.indexOf(boss.id), down = since(c, 'h/down') >= 0 && since(c, 'h/down') < 3.2, his = m[k + 'st'] === HIS && m[k + 'at'] !== undefined, lamp = pool(c), dead = c.big === 'cut' && since(c, 'big/still') >= 0 ? c.players.find(upon) : undefined, to: Vec3 = dead ? [dead.position[0] + 1.1, 0, dead.position[2]] : down ? [v.x[i], 0, v.z[i]] : his && lamp ? lamp : DESK;
  const dx = to[0] - v.x[i], dz = to[2] - v.z[i], d = Math.hypot(dx, dz), step = Math.min(d, (his ? 3.8 : 1.6) / 30), [hx, , hz] = stagePoint(0, 11);
  if (d > 0.05) { v.x[i] += (dx / d) * step; v.z[i] += (dz / d) * step; }
  v.y[i] = g.world.groundHeight(v.x[i], v.z[i], STAGE + 0.6);
  turnTo(g, i, d > 0.3 ? Math.atan2(-dx, -dz) : Math.atan2(v.x[i] - hx, v.z[i] - hz), 0.16);
  const anim = down ? 'getUp' : d > 0.3 ? his ? 'run' : 'walk' : his ? 'cheer' : dead ? 'pray' : m[k + 'at'] !== undefined && since(c, k + 'at') < 2.5 ? 'point' : 'idle';
  v.anim[i] = ANIMS.indexOf(anim);
  v.phase[i] = down ? Math.min(0.99, since(c, 'h/down') / 3.2) : (v.phase[i] + (anim === 'walk' ? 0.045 : 0.02)) % 1;
}
/** What the prompter would whisper again. The swords are ordered once: after that somebody says what the ropes are good for. */
export const whisper = (c: C): Action => { const s = sceneOf(c), i = c.counters[c.id + '/i'] ?? 0; return s && i >= 0 && !over(c, s.id) ? (s.cues[i].real ? lines.hintWeight : s.cues[i].say) : lines.idleScene; };
