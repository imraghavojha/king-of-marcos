import { ANIMS } from '../../src/shared/constants.ts';
import { Button as B, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, acts, bigActs, bigStep, guideOf, hasMoment, isComplete, isRestore, led, mattersNow } from '../../src/lab/adapter.ts';
import { Session, type Recipe, type Recording } from '../../src/lab/session.ts';
import { flat } from './players.ts';
import { person } from './person.ts';
import { Lens, sight } from './view.ts';

/** Times are steps of the simulation, thirty for each second. */
export interface Moment { tick: number; what: string; act: string }
export interface Plan {
  recording: Recording; from: number; to: number; moments: Moment[];
  /** What the player's eyes had in front of them in the chosen part. */
  share: { wall: number; people: number; fight: number }; acts: string[]; ended: string;
  /** For each step of the chosen part: 1 in a fight, 2 with nobody alive within 30 m, 4 with a blast, a shot or a new scene, which may change the picture at once. */
  marks: number[];
  /** Of a film of the big moment: its steps, and how much of each was seen well by whoever played along. Times are steps of the simulation. */
  /** The same for the whole game. Only on the way from plan() to planMoment(). */
  marks_?: number[];
  steps?: { id: string; from: number; to: number; seen: number }[];
}

const DEATH = ANIMS.indexOf('death');
/** How long a scene with its own camera keeps the player's hands off the keys. The simulation does not know about scenes. */
const SCENE = 19 * 30;

/** Plays a mission like a person and finds the stretch most worth watching. */
export function plan(mission: string, level: () => SimOptions & { mission: Mission }, build: string, { seconds = 90, act = '', at = -1, seed = 1, minutes = 11, waits = false, until = null as ((game: Session['game'], s: Snapshot, events: readonly SimEvent[], look: readonly [number, number]) => boolean) | null } = {}): Plan {
  const recipe: Recipe = { mission, seed, players: [{ id: 0, character: 'raghav', name: '' }], ...(act && { act }) }, session = new Session(recipe, level()), who = person(session.game, seed), length = Math.round(seconds * 30);
  const g = session.game.s, score: number[] = [], notes: Moment[] = [], marks: number[] = [], wall: number[] = [], people: number[] = [], fight: number[] = [], passed: string[] = [];
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [], still = 0, now = '', ended = '';
  const most = until ? minutes * 1800 : act || at >= 0 ? Math.max(length, Math.round(at * 30) + length) + 30 : minutes * 1800, first = acts(session.mission)[0]?.id ?? '';
  const spot = { at: [...g.players[0].position] as Vec3, since: 0 };
  while (session.tick < most) {
    const t = session.tick, frame = who.play(led(session.game, s));
    if (t < still) { frame.moveX = frame.moveY = 0; frame.buttons = 0; }
    // Films only: whoever was thrown down takes his hands off until he stands, so that the fall and the rise are seen in their own time.
    if (waits && s.players[0].floored) { frame.moveX = frame.moveY = 0; frame.buttons &= ~(B.jump | B.aim | B.fire | B.dive | B.sprint); }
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
    if (until?.(session.game, s, events, who.look)) break;
  }
  const sum = (list: number[], a: number, b: number) => list.slice(a, b).reduce((x, y) => x + y, 0), total = score.length, span = Math.min(length, total);
  let from = Math.max(0, Math.round(at * 30));
  if (!act && at < 0) { let best = -1e9; for (let a = 0; a + span <= total; a += 60) { const v = sum(score, a, a + span) + (now && a < SCENE && first ? -400 : 0); if (v > best) { best = v; from = a; } } }
  const to = Math.min(total, from + span);
  return { recording: session.recording(build), from, to, moments: choose(notes.filter((n) => n.tick > from + 30 && n.tick < to - 15), score), share: { wall: sum(wall, from, to) / span, people: sum(people, from, to) / span, fight: sum(fight, from, to) / span }, acts: passed, ended: ended || now, marks: marks.slice(from, to), ...(until && { marks_: marks }) };
}

/** Seconds before the warning, and after the look back. */
const BEFORE = 10, AFTER = 5;
/** The big moment of a mission from beginning to end, as somebody sees it who plays along. Null: it has none, or nobody got into it. */
export function planMoment(mission: string, level: () => SimOptions & { mission: Mission }, build: string, { act = '', seed = 0, waits = false } = {}): Plan | null {
  const { mission: m } = level(), own = bigActs(m), where = act || own[0] || '';
  if (!hasMoment(m)) return null;
  let spare: Plan | null = null;
  // Somebody who dies in the middle of it plays a part twice. That is no film. Another try usually goes straight through.
  for (const n of seed ? [seed] : [1, 2, 3, 4, 5]) {
    let lens: Lens | null = null, over = -1, last = -1, again = false;
    const steps: (NonNullable<Plan['steps']>[number] & { good: number; ticks: number; best: number; at: number })[] = [], big = own.includes(where);
    const p = plan(mission, level, build, { act: where, seed: n, waits, minutes: big ? 8 : 11, until(game, s, events, look) {
      const view = (lens ??= new Lens(game.world)).step(s, s.players[0], look, events, guideOf(game)), t = s.tick;
      if (isRestore(events) && steps.length) again = true;
      for (const x of mattersNow(game)) {
        let step = steps.find((o) => o.id === x.step);
        if (!step) steps.push((step = { id: x.step, from: t, to: t, seen: 0, good: 0, ticks: 0, best: -1, at: t }));
        const what = sight(game.world, view, s.players[0], x, undefined, s.soldiers), worth = (what.good ? 1 : 0) + what.reached * what.height;
        step.to = last = t; step.ticks++; if (what.good) step.good++;
        // Not the first second of it: there one still sees the end of the step before.
        if (step.ticks === 30) step.best = -1;
        if (worth > step.best) { step.best = worth; step.at = t; }
      }
      if (over < 0 && steps.length && (big ? bigStep(game) === 'over' || actOf(s) !== where : t - last > 20 * 30)) over = big ? t : last;
      return over >= 0 && t >= over + AFTER * 30;
    } });
    // The mission can end with it.
    if (over < 0 && p.ended === 'complete') over = last;
    // Without steps of its own a moment is every piece that moves, and some only twitch.
    if (!big) steps.splice(0, steps.length, ...steps.filter((x) => x.ticks >= 30));
    if (over < 0 || !steps.length) continue;
    const from = Math.max(0, steps[0].from - BEFORE * 30), to = Math.min(p.recording.ticks, over + AFTER * 30), marks = p.marks_!.slice(from, to), count = (bit: number) => marks.filter((v) => v & bit).length / Math.max(1, marks.length);
    const film: Plan = { ...p, from, to, marks, share: { ...p.share, fight: count(1), people: 1 - count(2) }, acts: [where || actOf_(p)], steps: steps.map(({ id, from, to, good, ticks }) => ({ id, from, to, seen: good / ticks })), moments: steps.map((x) => ({ // The last half second often belongs to the cut that follows.
      tick: Math.min(x.at, to - 15, x.ticks > 60 ? x.to - 15 : x.to), what: x.id, act: where })) };
    delete film.marks_;
    if (!again) return film;
    spare ??= film;
  }
  return spare;
}
const actOf_ = (p: Plan) => p.acts.filter(Boolean).at(-1) ?? '';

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
