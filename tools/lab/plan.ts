import { ANIMS } from '../../src/shared/constants.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, acts, isComplete, led } from '../../src/lab/adapter.ts';
import { Session, type Recipe, type Recording } from '../../src/lab/session.ts';
import { flat } from './players.ts';
import { person } from './person.ts';

/** Times are steps of the simulation, thirty for each second. */
export interface Moment { tick: number; what: string; act: string }
export interface Plan {
  recording: Recording; from: number; to: number; moments: Moment[];
  /** What the player's eyes had in front of them in the chosen part. */
  share: { wall: number; people: number; fight: number }; acts: string[]; ended: string;
  /** For each step of the chosen part: 1 in a fight, 2 with nobody alive within 30 m, 4 with a blast, a shot or a new scene, which may change the picture at once. */
  marks: number[];
}

const DEATH = ANIMS.indexOf('death');
/** How long a scene with its own camera keeps the player's hands off the keys. The simulation does not know about scenes. */
const SCENE = 19 * 30;

/** Plays a mission like a person and finds the stretch most worth watching. */
export function plan(mission: string, level: () => SimOptions & { mission: Mission }, build: string, { seconds = 90, act = '', at = -1, seed = 1, minutes = 11 } = {}): Plan {
  const recipe: Recipe = { mission, seed, players: [{ id: 0, character: 'raghav', name: '' }], ...(act && { act }) }, session = new Session(recipe, level()), who = person(session.game, seed), length = Math.round(seconds * 30);
  const g = session.game.s, score: number[] = [], notes: Moment[] = [], marks: number[] = [], wall: number[] = [], people: number[] = [], fight: number[] = [], passed: string[] = [];
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [], still = 0, now = '', ended = '';
  const most = act || at >= 0 ? Math.max(length, Math.round(at * 30) + length) + 30 : minutes * 1800, first = acts(session.mission)[0]?.id ?? '';
  const spot = { at: [...g.players[0].position] as Vec3, since: 0 };
  while (session.tick < most) {
    const t = session.tick, frame = who.play(led(session.game, s));
    if (t < still) { frame.moveX = frame.moveY = 0; frame.buttons = 0; }
    ({ snapshot: s, events } = session.step([frame], who.look));
    for (const e of events) if (e.type === 'brought' && e.player === s.players[0].id) who.brought(e.yaw);
    const p = s.players[0], { seen } = who;
    let worth = Math.min(seen.near, 3) * 0.9 + Math.min(seen.crowd, 14) * 0.13 + (seen.driving ? 0.8 : 0) + (seen.fighting ? 0.5 : 0) - (seen.wall < 2.5 ? 2.2 : 0) - (p.health <= 0 ? 12 : 0) - (p.unarmed && seen.fighting ? 1.5 : 0);
    if (flat(p.position, spot.at) > 2.5) { spot.at = [...p.position]; spot.since = t; }
    // Twenty seconds in one place is a poor film, unless there is a fight.
    if (t - spot.since > 600 && !seen.fighting) worth -= 2;
    const note = (what: string, more: number) => { worth += more; notes.push({ tick: session.tick, what, act: actOf(s) }); };
    for (const e of events) {
      if (e.type === 'mission' && e.phase.startsWith('film/')) { still = t + SCENE; }
      if (e.type === 'soldierDeath' && flat(e.position, p.position) < 25) note('kill', 14);
      else if (e.type === 'explosion' && flat(e.position, p.position) < 60) note('explosion', 45);
      else if (e.type === 'collapse' && e.panels.length > 5) note('collapse', 50);
      else if (e.type === 'playerHurt') worth += 4;
    }
    if (actOf(s) !== now) { now = actOf(s); passed.push(now); if (t) note(`act ${now}`, 20); }
    if (seen.near >= 2 && t % 15 === 0) notes.push({ tick: session.tick, what: 'close', act: now });
    if (seen.crowd >= 9 && t % 15 === 0) notes.push({ tick: session.tick, what: 'crowd', act: now });
    if (seen.wall > 30 && !seen.fighting && t % 60 === 0) notes.push({ tick: session.tick, what: seen.driving ? 'drive' : 'view', act: now });
    let around = 0;
    for (let j = 0; j < s.soldiers.count && !around; j++) if (s.soldiers.anim[j] !== DEATH && Math.hypot(s.soldiers.x[j] - p.position[0], s.soldiers.z[j] - p.position[2]) < 30) around = 1;
    marks.push((seen.fighting ? 1 : 0) | (around ? 0 : 2) | (events.some((e) => e.type === 'explosion' || e.type === 'shot' || e.type === 'collapse' || e.type === 'playerHurt' || (e.type === 'mission' && /^(film|moment)/.test(e.phase))) ? 4 : 0));
    score.push(worth); wall.push(seen.wall < 2.5 ? 1 : 0); people.push(seen.near + seen.crowd > 0 ? 1 : 0); fight.push(seen.fighting ? 1 : 0);
    if (isComplete(events)) { ended = 'complete'; break; }
  }
  const sum = (list: number[], a: number, b: number) => list.slice(a, b).reduce((x, y) => x + y, 0), total = score.length, span = Math.min(length, total);
  let from = Math.max(0, Math.round(at * 30));
  if (!act && at < 0) { let best = -1e9; for (let a = 0; a + span <= total; a += 60) { const v = sum(score, a, a + span) + (now && a < SCENE && first ? -400 : 0); if (v > best) { best = v; from = a; } } }
  const to = Math.min(total, from + span);
  return { recording: session.recording(build), from, to, moments: choose(notes.filter((n) => n.tick > from + 30 && n.tick < to - 15), score), share: { wall: sum(wall, from, to) / span, people: sum(people, from, to) / span, fight: sum(fight, from, to) / span }, acts: passed, ended: ended || now, marks: marks.slice(from, to) };
}

/** Eight moments of different kinds, well apart, the best of each kind first. */
function choose(notes: Moment[], score: number[]): Moment[] {
  const out: Moment[] = [], kinds = new Map<string, number>(), rank = (n: Moment) => (score[n.tick - 1] ?? 0) - (kinds.get(n.what) ?? 0) * 25;
  while (out.length < 8) {
    const free = notes.filter((n) => out.every((o) => Math.abs(o.tick - n.tick) > 150));
    if (!free.length) break;
    const best = free.reduce((a, b) => (rank(b) > rank(a) ? b : a));
    out.push(best); kinds.set(best.what, (kinds.get(best.what) ?? 0) + 1);
  }
  return out.sort((a, b) => a.tick - b.tick);
}
