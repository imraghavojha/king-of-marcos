// npm run lab -- moments 09 [--game 8080] [--draw] [--seeds 3]   Can anybody miss the big moment? docs/SETPIECES.md, "The test".
// Every failure comes with a picture of what that player saw: from the real game, or with --draw only as a drawing, which needs no GPU.
// `npm run lab -- 09` and `all` play the same games and list the failures in LAB.md.
import { OWN } from '../../src/client/core/strikes.ts';
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { Button as B, type InputFrame, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { Mission, SimOptions } from '../../src/sim/index.ts';
import { actOf, acts as actsOf, bigActs, bigStep, guideOf, hasMoment, isComplete, led, mattersNow, turning, waitsFor } from '../../src/lab/adapter.ts';
import { Session, type Recipe, type Recording } from '../../src/lab/session.ts';
import { REPORTS, saveReport } from '../../server/lab.ts';
import { toWorld } from '../../src/shared/course.ts';
import { levelFor, simBuild } from './level.ts';
import { person } from './person.ts';
import { contender } from './plays.ts';
import { flat } from './players.ts';
import { pool, worker } from './pool.ts';
import { route } from './route.ts';
import { loaded, stage, until } from './stage.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import type { Frame, Score } from '../../src/client/stage/score.ts';
import { addCulprit, Audience, drawing, missed, type Culprit, type Seen, type Ways } from './view.ts';
import { Stage } from './witness.ts';

/** How somebody misses a film: the ways the document names, and one who does nothing wrong. */
export const HABITS = ['plays along', 'looks away', 'stops', 'runs back', 'shoots elsewhere', 'goes down', 'stays behind'] as const;
export type Habit = (typeof HABITS)[number];
/** The one who wants to get on. After his bouts he does not become obedient either: he always takes the view back to his way. */
export const IMPATIENT: Habit = 'runs back';
/** What counts against a moment. Six of the seven have to see it, and the impatient one may miss it. That it never begins or cannot be reached counts with him too. */
export const counted = (w: { habit: Habit; misses: Miss[] }): Miss[] => (w.habit === IMPATIENT ? w.misses.filter((m) => m.rule !== 'moment missed') : w.misses);
export interface Miss { rule: 'moment missed' | 'moment never began' | 'moment out of reach'; what: string; step: string; player: number; tick: number; at: Vec3; act: string; picture: string }
export interface Watched { habit: Habit; misses: Miss[]; /** Steps that somebody missed while he refused with a hand on the mouse, one for each time. */ allowed: string[]; seen: Seen[]; recording: Recording; acts: string[] }

/**
 * Both keep a hand on the mouse, and nothing but waiting for them helps against that. If they did it again at every step, no step of
 * the length docs/SETPIECES.md wants could ever be seen. So they do it twice: when the view is first led there, which a trigger that
 * waits can take, and once more in the middle. Each time may cost them one step and no more.
 * Nobody is knocked down at every step either. That happens twice as well, at the start and in the middle, but it may cost nothing: he is
 * up again, helped or carried on within six seconds, and sees the rest. The other habits start anew at every step.
 */
const HANDS: readonly Habit[] = ['runs back', 'shoots elsewhere'], FALLS: Habit = 'goes down', /** Six seconds. */ UP = 6 * 30;
/** A person misbehaves for this long, and then goes on as people do. */
const SULK = 12 * 30, /** And this long to turn round again. */ TURN = 45, LONGEST = 7 * 1800, /** Long enough to look for it for a minute, and to be led there. */ PATIENCE = 4 * 1800;

const places = new Map<string, string>();
/** The first act in which something big begins soon. Pieces are often started by code, so the only way to know is to play. */
function placeOf(mission: string, level: () => SimOptions & { mission: Mission }): string {
  const known = places.get(mission) ?? bigActs(level().mission)[0];
  if (known !== undefined) return known;
  let found = '';
  for (const { id } of actsOf(level().mission)) {
    const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: id }, level()), who = person(session.game, 1), g = session.game.s;
    let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [];
    session.do({ do: 'god', on: true });
    while (session.tick < 150 * 30 && !isComplete(events) && !mattersNow(session.game).length) ({ snapshot: s, events } = session.step([who.play(s)], who.look));
    if (mattersNow(session.game).length) { found = id; break; }
  }
  places.set(mission, found);
  return found;
}

/** True when it is certain that nobody gets there on foot. A thing that can be worked, or a line to climb, may be the way. */
function outOfReach(g: Session['game'], from: Vec3, to: { at: Vec3; radius: number }): boolean {
  const { world, s } = g, floor = world.groundHeight(to.at[0], to.at[2], to.at[1] + 1.2), at: Vec3 = [to.at[0], floor > to.at[1] - 3 ? floor : to.at[1], to.at[2]];
  const r = route(world, from, at, Math.max(1.2, to.radius * 0.7), 60_000, 1.6, true);
  // A tiny patch is a spot the search does not understand, such as a table.
  if (r.reached || !r.exhausted || r.size < 60) return false;
  const near = (p: Vec3) => route(world, from, [p[0], world.groundHeight(p[0], p[2], p[1] + 0.3), p[2]], 2.2, 20_000).reached;
  const course = world.course, ends = (course?.def.lines ?? []).flatMap((l) => { const pose = l.on ? course!.poseAt(course!.piece(l.on), s.time) : null; return [l.points[0], l.points.at(-1)!].map((p) => (pose ? toWorld(pose, p) : p)); });
  return !(s.props ?? []).some((q) => q.active && near(q.position)) && !ends.some(near) && !(course?.def.edges ?? []).length;
}

/** The first fall after which he never saw this part well. What he saw of it before he fell does not count. */
export const unseen = <F extends { tick: number }>(falls: readonly F[], tries: readonly Seen[]) => falls.find((d) => { const then = tries.filter((x) => x.to > d.tick + 5); return then.length > 0 && then.every((x) => missed(x)); });

/** Plays from the act of the big moment, and misbehaves whenever a new part of it begins. */
export function watch(mission: string, level: () => SimOptions & { mission: Mission }, build: string, habit: Habit, seed = 1, which?: string, /** Puts the people of the mission's stage script before the lens as well. */ score: Score | null = null): Watched {
  const once = watchFrom(mission, level, build, habit, seed, which, undefined, score);
  if (!once.misses.some((m) => m.rule === 'moment never began')) return once;
  // The lab puts players into the act somewhere. In the real game they come out of the act before, perhaps on a crane that sets them down in the middle of it.
  const { acts = [] } = level().mission, at = acts.findIndex((a) => a.id === (which ?? placeOf(mission, level)));
  if (at < 1 || !acts[at].big) return once;
  const again = watchFrom(mission, level, build, habit, seed, acts[at].id, acts[at - 1].id, score);
  return again.misses.some((m) => m.rule === 'moment never began') ? once : again;
}
/** `from`: the act to start in, if it is not the one with the moment. */
function watchFrom(mission: string, level: () => SimOptions & { mission: Mission }, build: string, habit: Habit, seed: number, which?: string, from?: string, score: Score | null = null): Watched {
  const options = level(), act = which ?? placeOf(mission, level), own = bigActs(options.mission).includes(act), crew = habit === 'stays behind' ? 2 : 1;
  const recipe: Recipe = { mission, seed, players: ([{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }] as Recipe['players']).slice(0, crew), ...(act && { act: from ?? act }) };
  const session = new Session(recipe, options), { game } = session, { world } = game, g = game.s, audience = Object.assign(new Audience(world), { own: OWN.has(recipe.mission) }), who = recipe.players.map((_, i) => person(game, seed + i * 31, i)), wins = recipe.players.map((_, i) => contender(game, i));
  if (habit === IMPATIENT) who[0].impatient = true;
  const known = new Set<string>();
  let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [], began = -1, quiet = 0, away: [number, number] | null = null, back: Vec3 | null = null, elsewhere = 0, home = 0;
  const trail: Vec3[] = [], pictures = new Map<Seen, string>(), acts = [actOf(s)];
  const first: Vec3 = [...s.players[0].position], hands = HANDS.includes(habit), bouts: number[] = [], rest = new Map<Seen, { ticks: number; good: number; was: number }>();
  // The second time begins at a step in the middle that may be missed, with another seed at another one. A moment without such a step is refused only once.
  const ids = own ? options.mission.acts!.find((a) => a.id === act)!.big!.steps.filter((x) => !x.onlyDrawn).map((x) => x.id) : [], sacred = own ? turning(options.mission, act) : new Set<string>();
  const middle = ids.slice(1, -1).filter((id) => !sacred.has(id)), second = middle.length ? middle[((middle.length >> 1) + seed - 1) % middle.length] : '';
  // Falling is forgiven nowhere, so where there is nothing but first hit and finish between the ends it may be there.
  const inner = middle.length ? middle : ids.slice(1, -1), later = new Set(inner.slice(((inner.length >> 1) + seed - 1) % (inner.length || 1)));
  const falls: { tick: number; step: string; up: number }[] = [];
  let bout = -1, over = false;
  /** Who else stands there. As in the game, everything that has happened since the last look is told to them. */
  let people = score && new Stage(score), frame: Frame | null = null, news: SimEvent[] = [];
  /** From now on he does what his habit is, with the thing that matters at this place. */
  const defy = (at: Vec3) => {
    const p = s.players[0].position, to = Math.atan2(p[0] - at[0], p[2] - at[2]);
    bout = session.tick; away = [to + Math.PI, 0]; elsewhere = to + 1.9; back = trail.at(-17) ?? trail[0]; home = to + Math.PI;
    if (hands) bouts.push(bout);
  };
  let came = 0;
  session.do({ do: 'god', on: true });
  while (session.tick < (own && began < 0 && !from ? PATIENCE : LONGEST)) {
    const t = session.tick, sulks = bout >= 0 && t - bout < SULK && habit !== 'plays along';
    if (t % 15 === 0) trail.push([...s.players[0].position]);
    const frames = who.map((w, i): InputFrame => {
      const misbehaves = sulks && (habit === 'stays behind' ? i === 1 : i === 0);
      const idle = habit === 'stays behind' && i === 1;
      w.gaze = null;
      // Whoever stands still or has looked away leaves the mouse alone. Only the game can bring them back.
      w.rest = idle || (misbehaves && (habit === 'stops' || (habit === 'looks away' && t - bout >= 15)));
      if (!misbehaves) { /* As people play. */ }
      else if (habit === 'looks away' && t - bout < 15) w.gaze = away;
      else if (habit === 'runs back' && back) { const p = s.players[0].position; if (flat(p, back) > 2) home = Math.atan2(p[0] - back[0], p[2] - back[2]); w.gaze = [home, 0]; }
      else if (habit === 'shoots elsewhere') w.gaze = [elsewhere, 0];
      const f = w.play(led(game, s));
      if (habit === 'stays behind' && i === 1) return { ...f, moveX: 0, moveY: 0, buttons: 0 };
      if (!misbehaves) return wins[i](f, (yaw) => { w.gaze = [yaw, 0]; });
      if (habit === 'stops' || habit === 'looks away') return { ...f, moveX: 0, moveY: 0, buttons: 0 };
      if (habit === 'shoots elsewhere') return { ...f, moveX: 0, moveY: 0, buttons: B.aim | (t % 12 < 3 ? B.fire : 0) };
      if (habit === 'runs back' && back) { const p = s.players[0].position, h = Math.atan2(p[0] - back[0], p[2] - back[2]) - f.yaw, on = flat(p, back) > 1 ? 1 : 0; return { ...f, moveX: -Math.sin(h) * on, moveY: Math.cos(h) * on, buttons: B.sprint | (t % 20 === 0 ? B.jump : 0) }; }
      return f;
    });
    ({ snapshot: s, events } = session.step(frames, ...who.map((w) => w.look)));
    for (const e of events) if (e.type === 'brought') who[s.players.findIndex((p) => p.id === e.player)]?.brought(e.yaw);
    if (own && began < 0) { const wait = waitsFor(game); if (wait && s.players.some((p) => wait.inside(p.position))) came++; }
    // On the way there may be another moment. That one is watched by itself, and nobody refuses anything yet.
    const early = !!from && began < 0 && actOf(s) !== act, matters = early ? [] : mattersNow(game), fresh = matters.filter((m) => !known.has(m.step));
    if (people) {
      news.push(...events);
      if (session.tick % 3 === 0) { try { frame = people.read(game, s, news); } catch { people = frame = null; } news = []; }
    }
    audience.after(session.tick, s, events, who.map((w) => w.look), matters, guideOf(game), frame);
    // What the worst picture looked like can only be drawn now.
    for (const seen of audience.watching) if (seen.worst?.tick === session.tick) pictures.set(seen, drawing(world, s, seen.worst.eye, matters.filter((m) => m.step === seen.step), `${habit}, "${seen.step}": ${Math.round(seen.worst.sight.reached * 100)}% of the rays arrive, ${Math.round(seen.worst.sight.height * 100)}% of the height`));
    if (hands) {
      const lead = guideOf(game), defiant = bout >= 0 && session.tick - bout <= SULK + TURN;
      if (own && lead && !bouts.length && !early) defy(lead.at);
      for (const x of audience.watching) { const r = rest.get(x) ?? { ticks: 0, good: 0, was: 0 }; if (!defiant) { r.ticks++; r.good += x.good - r.was; } r.was = x.good; rest.set(x, r); }
    }
    const fell = falls.at(-1), me = s.players[0];
    if (fell && fell.up < 0 && session.tick > fell.tick && ((me.health > 0 && me.stance !== 'downed' && me.stance !== 'dead') || me.draggedBy !== undefined)) fell.up = session.tick;
    if (fresh.length) {
      for (const m of fresh) known.add(m.step);
      if (began < 0) session.do({ do: 'god', on: false });
      began = session.tick;
      if (habit === FALLS) {
        const last = falls.at(-1);
        if (!last || (falls.length === 1 && last.up >= 0 && session.tick - last.tick > UP && (own ? fresh.some((m) => later.has(m.step)) : known.size > 2))) {
          defy(fresh[0].middle);
          session.do({ do: 'down', player: 0 });
          // Somebody who cannot be hurt just now has not fallen. The next step tries again.
          if (g.players[0].health <= 0) falls.push({ tick: session.tick, step: fresh[0].step, up: -1 });
        }
      } else if (!hands || !bouts.length || (bouts.length === 1 && (own ? fresh.some((m) => m.step === second) : known.size > 2) && session.tick - bout > SULK)) defy(fresh[0].middle);
    }
    if (actOf(s) !== acts.at(-1)) acts.push(actOf(s));
    quiet = matters.length ? 0 : quiet + 1;
    over ||= isComplete(events) || (began >= 0 && own && (actOf(s) !== act || bigStep(game) === 'over'));
    if (isComplete(events) || (began >= 0 && quiet > (own && (actOf(s) !== act || bigStep(game) === 'over') ? 3 : 45) * 30)) break;
  }
  const misses: Miss[] = [], add = (rule: Miss['rule'], what: string, step: string, player: number, tick: number, picture: string, at?: Vec3) => misses.push({ rule, what, step, player, tick, at: at ?? [...(s.players[player] ?? s.players[0]).position], act: own ? act : acts.filter(Boolean).at(-1) ?? '', picture });
  // Pieces that begin together are one part of the moment. Seeing one of them well is seeing it.
  const parts = new Map<string, Seen[]>(), all = audience.finish().filter((x) => x.ticks > 5), firsts = new Map<string, number>();
  for (const x of all) firsts.set(x.step, Math.min(firsts.get(x.step) ?? Infinity, x.from));
  const starts = [...new Set([...firsts.values()].sort((a, b) => a - b))].filter((v, i, list) => !i || v - list[i - 1] >= 30), partOf = (x: Seen) => starts.filter((v) => v <= firsts.get(x.step)!).at(-1)!;
  for (const x of all) { const key = `${x.player} ${partOf(x)}`, list = parts.get(key); if (list) list.push(x); else parts.set(key, [x]); }
  const allowed: string[] = [], left = [...bouts];
  for (const list of parts.values()) {
    // Whoever dies plays it again. What counts is whether he ever got to see it.
    const why = list.map((x) => ({ x, reason: missed(x) }));
    const blind = unseen(falls, list);
    if (why.some((w) => !w.reason) && !blind) continue;
    const { x, reason } = (blind ? why.filter((w) => w.x.to > blind.tick + 5) : why).reduce((a, b) => (b.x.good / b.x.ticks > a.x.good / a.x.ticks ? b : a));
    // Missed because he would not look, and seen as soon as he did. Each refusal may cost one step, and both together never more than a third of the moment. Never the first hit, and never the finish.
    const r = rest.get(x), i = sacred.has(x.step) ? -1 : left.findIndex((b) => b <= x.to && b + SULK + TURN >= x.from);
    if (i >= 0 && r && (allowed.length + 1) * 3 <= parts.size && x.good / x.ticks <= 0.5 && (r.ticks < 15 || r.good / r.ticks > 0.5)) { left.splice(i, 1); allowed.push(x.step); continue; }
    add('moment missed', `${habit}${x.player ? ', second player' : ''}: ${blind ? `after the fall in "${blind.step}", ` : ''}"${x.step}" ${reason}${list.length > 1 ? `, at best in ${list.length} tries` : ''}`, x.step, x.player, x.worst?.tick ?? x.to, pictures.get(x) ?? '', x.worst?.at);
  }
  for (const [i, d] of falls.entries()) {
    const long = ((d.up < 0 ? session.tick : d.up) - d.tick) / 30, what = `${habit} in "${d.step}"${falls.length > 1 ? ` (fall ${i + 1} of ${falls.length})` : ''}`;
    if (d.up < 0 || d.up - d.tick > UP) add('moment missed', `${what}: ${d.up < 0 ? `not up again, nobody helps or carries him, for ${long.toFixed(1)} s until the end` : `up again only after ${long.toFixed(1)} s`}. ${UP / 30} s are allowed`, d.step, 0, d.tick + UP, '');
    else if (own && !over) add('moment missed', `${what}: the moment did not go on to its end after it`, d.step, 0, session.tick, '');
  }
  // It has to move him or make him fight. Not in every part: the last look back is quiet on purpose. And only somebody who takes part can tell.
  const busy = all.reduce((n, x) => n + x.busy, 0), long = all.reduce((n, x) => n + x.ticks - x.calm, 0);
  // Five seconds with a weapon in the hand are too little to say anything.
  if (habit === 'plays along' && long > 150 && busy / long < 0.3) { const x = all[0]; add('moment missed', `${habit}: nothing asked this player to move or fight for ${Math.round((1 - busy / long) * 100)}% of the moment${all.some((o) => o.calm) ? ', not counting the time with weapons down' : ''}`, x.step, 0, x.to, pictures.get(x) ?? ''); }
  if (began < 0) {
    const played = `${habit}: ${Math.round(session.tick / 30)} s of play from "${act || 'the beginning'}"`, wait = own ? waitsFor(game) : null;
    if (!wait) add('moment never began', `${played}, and nothing ${own ? 'began' : 'moved'}`, '', 0, session.tick, '');
    else if (came) add('moment never began', `${played}. Somebody stood in "${wait.name}" for ${Math.round(came / 30)} s, and it did not begin`, '', 0, session.tick, '');
    else if (outOfReach(game, first, wait) && outOfReach(game, s.players[0].position, wait)) add('moment out of reach', `there is no way on foot to "${wait.name}", where it waits. The act can never end`, '', 0, session.tick, '', wait.at);
    else add('moment never began', `${played}, and nobody got to "${wait.name}", where it waits`, '', 0, session.tick, '');
  }
  return { habit, misses, allowed, seen: audience.done, recording: session.recording(build), acts };
}

/** The best look anybody got at each part, in order. */
function best(seen: Seen[]): string {
  const list = new Map<string, number>();
  for (const x of seen) if (x.ticks > 5) { const key = `${x.player ? '2nd: ' : ''}${x.step}`; list.set(key, Math.max(list.get(key) ?? 0, x.good / x.ticks)); }
  return [...list].map(([step, v]) => `${step} ${Math.round(v * 100)}%`).join(', ');
}

/** One step of a moment as one player saw it: whether it counts as seen, the share of its time in sight, its length and the seconds until he had turned to it. */
export interface Look { step: string; player: number; seen: boolean; share: number; secs: number; late: number | null; why?: string }
/** The best try at every step, in order. */
export function looks({ seen, misses }: Pick<Watched, 'seen' | 'misses'>): Look[] {
  const out = new Map<string, Look>();
  for (const x of seen) if (x.ticks > 5) {
    const key = `${x.player} ${x.step}`, was = out.get(key), share = x.good / x.ticks, miss = misses.find((m) => m.rule === 'moment missed' && m.step === x.step && m.player === x.player);
    if (!was || share > was.share) out.set(key, { step: x.step, player: x.player, seen: !miss, share, secs: x.ticks / 30, late: x.late === null || x.late === undefined ? null : x.late / 30, ...(miss && { why: miss.what }) });
  }
  return [...out.values()];
}
export interface Told1 { place: string; seed: number; habit: Habit; /** Counts against the moment as a whole: it never began, or nobody gets there. */ never: string; looks: Look[] }
export interface Verdict { place: string; step: string; /** How many of the kinds saw it, seed by seed. */ seen: number[]; of: number; passes: boolean; missed: { habit: Habit; seed: number; share: number; secs: number; why: string }[]; /** Games that ended before this step began. They count neither way, but somebody should look why. */ absent: { habit: Habit; seed: number }[] }
/** Step by step over all seeds. In one seed a step passes if everybody but the impatient one saw it, and over all if it passes in two of three. With one seed that one decides. */
export function verdicts(told: readonly Told1[]): Verdict[] {
  const out: Verdict[] = [];
  for (const place of [...new Set(told.map((t) => t.place))]) {
    const mine = told.filter((t) => t.place === place), seeds = [...new Set(mine.map((t) => t.seed))].sort((a, b) => a - b), steps = [...new Set(mine.flatMap((t) => t.looks.map((l) => l.step)))];
    for (const step of steps.length ? steps : ['']) {
      // Most games never come to it: it belongs to a later act or to another end.
      if (mine.filter((t) => t.looks.some((l) => l.step === step)).length * 2 < mine.filter((t) => !t.never).length) continue;
      const missed: Verdict['missed'] = [], absent: Verdict['absent'] = [], seen: number[] = [];
      let good = 0;
      for (const seed of seeds) {
        const games = mine.filter((t) => t.seed === seed), blind = games.filter((t) => {
          const look = t.looks.filter((l) => l.step === step).sort((a, b) => +a.seen - +b.seen || a.share - b.share)[0];
          if (!look && !t.never) absent.push({ habit: t.habit, seed });
          if (!t.never && (!look || look.seen)) return false;
          missed.push({ habit: t.habit, seed, share: look?.share ?? 0, secs: look?.secs ?? 0, why: t.never || look?.why || '' });
          return true;
        });
        seen.push(games.length - blind.length - absent.filter((a) => a.seed === seed).length);
        if (!blind.some((t) => t.habit !== IMPATIENT || t.never)) good++;
      }
      out.push({ place, step, seen, of: Math.max(...seeds.map((s) => mine.filter((t) => t.seed === s).length)), passes: good * 3 >= seeds.length * 2, missed, absent });
    }
  }
  return out;
}
/** As a page: every step that does not pass, and in one line the others. */
export function verdictText(list: readonly Verdict[]): string {
  return [...new Set(list.map((v) => v.place))].map((place) => {
    const mine = list.filter((v) => v.place === place), bad = mine.filter((v) => !v.passes), fine = mine.filter((v) => v.passes);
    const blame = (v: Verdict) => [...new Set(v.missed.map((m) => m.habit))].map((h) => `${h} ${v.missed.filter((m) => m.habit === h).map((m) => `${m.share > 0.5 ? 'long enough, but too small or down too long' : `${Math.round(m.share * 100)}%`} (seed ${m.seed})`).join(', ')}`).join('; ');
    // Where a shot at the table breaks up the supper, that is so on purpose.
    const gone = mine.filter((v) => v.absent.length);
    return [`${place}: ${bad.length ? 'NO' : 'yes'}`, ...bad.map((v) => `  NO   ${v.step || '(never began)'}: seen by ${v.seen.join(', ')} of ${v.of}. In sight for ${blame(v)}`), ...(fine.length ? [`  yes  ${fine.map((v) => `${v.step} ${v.seen.join('/')}`).join(', ')}`] : []), ...(gone.length ? [`  not played to this step: ${gone.map((v) => `${v.step} by ${[...new Set(v.absent.map((a) => a.habit))].map((h) => `${h} (seed ${v.absent.filter((a) => a.habit === h).map((a) => a.seed).join(', ')})`).join(', ')}`).join('; ')}`] : [])].join('\n');
  }).join('\n');
}

/** The first hit and the finish of every place, and whether one of all the kinds missed them in any seed. The verdict above forgives the impatient one, this line does not. */
export function turnsText(list: readonly Verdict[], keys: ReadonlyMap<string, ReadonlySet<string>>): string {
  return [...keys].flatMap(([place, steps]) => {
    const mine = list.filter((v) => v.place === place && steps.has(v.step));
    return mine.length ? [`${place}: ${mine.map((v) => `${v.step} ${v.seen.join('/')}${v.missed.length ? ` MISSED by ${v.missed.map((m) => `${m.habit} (seed ${m.seed})`).join(', ')}` : ''}`).join('; ')}`] : [];
  }).join('\n');
}

/** What one kind of player had before the lens in one step of one game, over all tries at it. */
export interface Way1 extends Ways { step: string }
export function ways(seen: readonly Seen[], /** Names of houses by their number. */ houses?: ReadonlyMap<number, string>): Way1[] {
  const out = new Map<string, Way1>();
  for (const { step, ways: w } of seen) if (w) {
    let o = out.get(step);
    if (!o) out.set(step, (o = { step, pictures: 0, blocked: 0, there: 0, by: [] }));
    o.pictures += w.pictures; o.blocked += w.blocked; o.there += w.there;
    for (const c of w.by) addCulprit(o.by, { ...c, thing: c.thing.replace(/house (\d+)$/, (all, id) => { const name = houses?.get(+id); return name ? `${all} (${name})` : all; }) });
  }
  return [...out.values()];
}
/** The folder of a hero building in tools/city/heroes, and the name a mission gives to what it has built itself. */
export const housesOf = ({ cityIndex: c, mission }: SimOptions & { mission: Mission }): Map<number, string> => new Map([...(c?.buildings ?? []).flatMap((b, i): [number, string][] => { const name = c!.heroes?.[b.source]; return name ? [[i, name]] : []; }), ...(mission.structures ?? []).flatMap((b): [number, string][] => (b.name ? [[b.id, b.name]] : []))]);
/** Of the pictures of a step, so many may have something in the way. */
export const IN_WAY = 0.05;
type From = { habit: Habit; seed: number };
export interface Lens1 { place: string; step: string; /** Seed by seed, the pictures of all kinds together. */ seeds: { seed: number; pictures: number; share: number }[]; /** Over the bar in two of three seeds. */ over: boolean; /** Over all seeds. */ share: number; there: number; kinds: { habit: Habit; share: number; there: number }[]; /** The most first. `share`: of all pictures. `by`: the blocks or panels of it. */ things: { thing: string; share: number; by: (Culprit & From)[] }[] }
/** What stood in the way, step by step. It reports and decides nothing. */
export function lensOf(told: readonly { place: string; seed: number; habit: Habit; ways: readonly Way1[] }[]): Lens1[] {
  const out: Lens1[] = [];
  for (const place of [...new Set(told.map((t) => t.place))]) {
    const mine = told.filter((t) => t.place === place);
    for (const step of [...new Set(mine.flatMap((t) => t.ways.map((w) => w.step)))]) {
      const all = mine.flatMap((t) => t.ways.filter((w) => w.step === step && w.pictures).map((w) => ({ ...w, habit: t.habit, seed: t.seed })));
      const sum = (list: typeof all) => { const n = list.reduce((a, w) => a + w.pictures, 0); return { pictures: n, share: list.reduce((a, w) => a + w.blocked, 0) / n, there: list.reduce((a, w) => a + w.there, 0) / n }; };
      if (!all.length) continue;
      const { pictures, share, there } = sum(all), seeds = [...new Set(all.map((w) => w.seed))].sort((a, b) => a - b).map((seed) => { const { there: _, ...x } = sum(all.filter((w) => w.seed === seed)); return { seed, ...x }; });
      const things = new Map<string, (Culprit & From)[]>();
      for (const { by, habit, seed } of all) for (const c of by) {
        const list = things.get(c.thing) ?? [], o = list.find((x) => x.part === c.part);
        things.set(c.thing, list);
        if (!o) list.push({ ...c, habit, seed }); else { const better = c.worst > o.worst; addCulprit([o], c); if (better) Object.assign(o, { habit, seed }); }
      }
      out.push({ place, step, seeds, share, there, over: seeds.filter((x) => x.share >= IN_WAY).length * 3 >= seeds.length * 2,
        kinds: [...new Set(all.map((w) => w.habit))].map((habit) => { const { pictures: _, ...x } = sum(all.filter((w) => w.habit === habit)); return { habit, ...x }; }),
        things: [...things].map(([thing, by]) => ({ thing, share: by.reduce((n, c) => n + c.n, 0) / pictures, by: by.sort((a, b) => b.n - a.n) })).sort((a, b) => b.share - a.share) });
    }
  }
  return out;
}
export const ONLY = 'Only what the simulation knows is counted. Things that are only drawn (ropes, curtains, dust, smoke, flags) can hide the picture and are not in these numbers.';
const pct = (v: number) => `${Math.round(v * 100)}%`, spot = (p: Vec3) => p.map((v) => v.toFixed(1)).join(' ');
/** One line for each step over the bar, with what did it and where, and one for all the others. */
export function lensText(list: readonly Lens1[]): string {
  return [...[...new Set(list.map((l) => l.place))].map((place) => {
    const mine = list.filter((l) => l.place === place), over = mine.filter((l) => l.over), under = mine.filter((l) => !l.over);
    const say = ({ thing, share, by: [c] }: Lens1['things'][number]) => `${pct(share)} ${thing}${c.part ? `, mostly ${c.part}` : ''}, met at ${spot(c.at)}${thing.startsWith('piece ') ? ' of the piece' : ''}, hides ${c.player * 2 < c.matter ? 'what matters' : c.matter * 2 < c.player ? 'the player' : 'both'} (${c.habit}, seed ${c.seed}, ${Math.floor(c.tick / 1800)}:${((c.tick / 30) % 60).toFixed(1).padStart(4, '0')}, player at ${spot(c.me)})`;
    return [`${place}: ${over.length ? `${over.length} of ${mine.length} steps over` : 'all steps under'}`, ...over.map((l) => `  over ${l.step}: ${l.seeds.map((x) => pct(x.share)).join(', ')} blocked, what matters is in ${pct(l.there)} of the pictures. Worst for ${[...l.kinds].sort((a, b) => b.share - a.share).slice(0, 2).map((k) => `${k.habit} ${pct(k.share)}`).join(', ')}. ${l.things.slice(0, 3).map(say).join('; ')}`), ...(under.length ? [`  under ${under.map((l) => `${l.step} ${l.seeds.map((x) => pct(x.share)).join('/')} (there ${pct(l.there)})`).join(', ')}`] : [])].join('\n');
  }), ONLY].join('\n');
}

interface Turn { mission: string; act?: string; habit: Habit; seed: number }
type Told = Pick<Watched, 'habit' | 'misses' | 'allowed' | 'recording'> & { best: string; looks: Look[]; ways: Way1[] };

export async function moments(args: string[], project: string): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, all = !args[0] || args[0] === 'all' || args[0].startsWith('--');
  const build = simBuild(), wanted = (args[0]?.startsWith('yard-') ? [args[0]] : CAMPAIGN).filter((id) => all || id === args[0] || id.startsWith(`${args[0].padStart(2, '0')}-`)), list: { id: string; mission: string; miss: Miss }[] = [], told: (Told1 & { missed: boolean; counted: boolean; ways: Way1[] })[] = [];
  if (!wanted.length) { console.error('Which mission? npm run lab -- moments 09'); return 2; }
  const habits = HABITS.filter((h) => !option('habit') || h === option('habit')), turns: Turn[] = [], several = new Set<string>(), keys = new Map<string, Set<string>>(), /** One seed lets a single kind of player decide. */ seeds = option('seed') ? option('seed').split(',').map(Number) : Array.from({ length: Number(option('seeds', '3')) }, (_, i) => i + 1);
  for (const mission of wanted) {
    const m = (await levelFor(mission))().mission, own = bigActs(m);
    if (!hasMoment(m)) { if (!all) console.log(`${mission} has no big moment yet: its course has no piece that moves.`); continue; }
    if (own.length > 1) several.add(mission);
    for (const act of own) keys.set(`${mission}${own.length > 1 ? `, "${act}"` : ''}`, turning(m, act));
    for (const act of own.length ? own : [undefined]) for (const seed of seeds) for (const habit of habits) turns.push({ mission, habit, seed, ...(act && { act }) });
  }
  const saving: Promise<unknown>[] = [];
  await pool<Turn, Told>(fileURLToPath(import.meta.url), turns, build, ({ mission, act, habit, seed }, w) => {
    if (habit === habits[0]) console.log(`\n${mission}${several.has(mission) ? `, "${act}"` : ''}${seeds.length > 1 ? `, seed ${seed}` : ''}`);
    console.log(`${habit.padEnd(18)}${counted(w).length ? 'MISSED' : w.misses.length ? 'may miss' : 'saw it'}  ${w.best}${w.allowed.length ? `   (refused to look at ${w.allowed.join(' and ')}, one each time is allowed)` : ''}`);
    told.push({ place: `${mission}${several.has(mission) ? `, "${act}"` : ''}`, habit, seed, never: w.misses.find((m) => m.rule !== 'moment missed')?.what ?? '', looks: w.looks, ways: w.ways, missed: !!w.misses.length, counted: !!counted(w).length });
    const name = `moment-${mission}${several.has(mission) ? `-${act}` : ''}-${habit.replace(/\W+/g, '-')}-${seed > 1 ? `s${seed}-` : ''}`;
    // What an earlier run of this tool found for the same player. It may be repaired by now.
    if (existsSync(REPORTS)) for (const old of readdirSync(REPORTS)) if (old.startsWith(name) && /^\d+$/.test(old.slice(name.length))) rmSync(join(REPORTS, old), { recursive: true });
    for (const [i, miss] of w.misses.entries()) {
      const id = `${name}${i + 1}`, row = 27 * w.recording.recipe.players.length, ticks = Math.min(w.recording.ticks, miss.tick);
      const recording = { ...w.recording, ticks, inputs: Buffer.from(w.recording.inputs, 'base64').subarray(0, ticks * row).toString('base64'), commands: w.recording.commands.filter(([t]) => t < ticks), marks: w.recording.marks.filter(([t]) => t <= ticks) };
      saving.push(saveReport({ meta: { id, by: habit, mission, act: miss.act, note: `${miss.rule}: ${miss.what}`, rule: miss.rule, ticks, build, at: miss.at.map((v) => +v.toFixed(2)), as: miss.player }, recording, picture: miss.picture ? `data:image/svg+xml;base64,${Buffer.from(miss.picture).toString('base64')}` : null }));
      list.push({ id, mission, miss });
      console.log(`  ${miss.what}`);
    }
  });
  await Promise.all(saving);
  if (!turns.length) { console.log('No mission has a big moment yet.'); return 0; }
  // ---- The same second in the real game ----
  const real = list.filter((x) => x.miss.picture).slice(0, 12);
  if (real.length && !args.includes('--draw')) {
    const scene = await stage(option('port') ? `http://localhost:${option('port')}` : '', project, false);
    try {
      for (const { id, mission, miss } of real) {
        await scene.page.goto(`${scene.url}/?lab&play&film&mission=${mission}&report=${id}&tier=${option('tier', 'high')}&as=${miss.player}&from=${Math.max(0, miss.tick - 150) / 30}`);
        await loaded(scene.page); await until(scene.page, miss.tick); scene.whole();
        await scene.page.screenshot({ path: join(REPORTS, id, 'real.jpg'), type: 'jpeg', quality: 82 });
        writeFileSync(join(REPORTS, id, 'saw.txt'), miss.what);
        console.log(`picture: ${join(REPORTS, id, 'real.jpg')}`);
      }
    } catch (error) { console.error(`No real picture: ${String(error).split('\n')[0]}. The drawings are in the reports.`); } finally { await scene.close(); }
  }
  // ---- The measure ----
  const list_ = verdicts(told);
  if (habits.length === HABITS.length) console.log(`\nSeen by six of seven, only the impatient one (${IMPATIENT}) may miss it${seeds.length > 1 ? `, in two of three seeds (${seeds.join(', ')})` : ''}:\n${verdictText(list_)}${keys.size ? `\n\nFirst hit and finish, which nobody may miss:\n${turnsText(list_, keys)}` : ''}`);
  const near = lensOf(told);
  console.log(`\nSomething within 1.5 m of the lens that covers a third of the player or a quarter of what matters: under ${pct(IN_WAY)} of a step's pictures in two of three seeds. Only a report, it fails nothing:\n${lensText(near)}`);
  if (option('out')) writeFileSync(option('out'), JSON.stringify({ build, seeds, lens: near, told: told.map(({ missed: _, counted: __, ...t }) => t), verdicts: list_ }));
  return (habits.length === HABITS.length ? list_.some((v) => !v.passes) : told.some((x) => x.counted)) ? 1 : 0;
}

const levels = new Map<string, ReturnType<typeof levelFor>>(), scores = new Map<string, Promise<Score | null>>(), houses = new Map<string, Map<number, string>>();
worker<Turn, Told>(import.meta.url, async (t, build) => {
  if (!levels.has(t.mission)) levels.set(t.mission, levelFor(t.mission));
  if (!scores.has(t.mission)) scores.set(t.mission, loadScore(t.mission));
  const level = await levels.get(t.mission)!;
  if (!houses.has(t.mission)) houses.set(t.mission, housesOf(level()));
  const { habit, misses, allowed, recording, seen } = watch(t.mission, level, build, t.habit, t.seed, t.act, await scores.get(t.mission)!);
  return { habit, misses, allowed, recording, best: best(seen), looks: looks({ seen, misses }), ways: ways(seen, houses.get(t.mission)) };
});
