import type { Game } from './index.ts';
import { Button, type Vec3 } from '../shared/types.ts';
import { dist } from './state.ts';
import { muster, regroup, populate, queuePopulation, regionOf, chance, watch, within } from './population.ts';
import { Land } from './land.ts';
import { hunters, limitOf } from './director.ts';

/** Names the mistake at load time instead of in the middle of a game. */
function check(g: Game) {
  const { acts = [], areas, objectives, id } = g.mission,
    wrong = (what: string) => {
      throw new Error(id + ': ' + what);
    };
  if (objectives.length) wrong('a mission has acts or objectives, not both');
  if (new Set(acts.map((a) => a.id)).size < acts.length) wrong('two acts share an id');
  for (const act of acts) {
    if ((act.goal?.trim().split(/\s+/).length ?? 0) > 4) wrong('the goal of ' + act.id + ' has more than four words');
    if (!act.region.length) wrong(act.id + ' has no region');
    const names = [...act.region, act.beacon, ...(act.population ?? []).flatMap((p) => [p.at, ...(p.route ?? [])])];
    for (const name of names) if (typeof name === 'string' && !areas[name]) wrong(act.id + ' uses no such area: ' + name);
    if (new Set(act.beats?.map((b) => b.id)).size < (act.beats?.length ?? 0)) wrong('two beats share an id in ' + act.id);
  }
}
export function startActs(g: Game) {
  check(g);
  g.land = new Land(g.world, g.mission);
  queuePopulation(g);
  enterAct(g, 0);
}
function beacon(g: Game): Vec3 | null {
  const { beacon } = g.mission.acts![g.s.step],
    at = typeof beacon === 'function' ? beacon(g.runtime) : beacon;
  return at ? [...g.point(at)] : null;
}
/** Makes an act current from any state. Acts in between leave their settled state behind. */
export function enterAct(g: Game, index: number, finished = false) {
  const s = g.s,
    acts = g.mission.acts!,
    act = acts[index];
  for (let i = Math.max(0, s.step + (finished ? 1 : 0)); i < index; i++) g.runtime.run(acts[i].settle);
  s.step = index;
  s.since = s.acts.progressAt = s.time;
  s.baseline = s.kills;
  s.acts.seen = false;
  s.acts.retries = 0;
  s.acts.closest = Infinity;
  s.next = '';
  s.objective = act ? { id: act.id, act: index, goal: act.goal, target: null, progress: 0, startTick: s.time } : null;
  g.events.push({ type: 'mission', id: g.mission.id, phase: act?.id ?? 'complete' });
  if (!act) return;
  s.director.enabled = !act.quiet;
  s.director.next = s.time + 180;
  s.acts.nextSpecial = s.time + 900;
  s.acts.anchorAt = s.time;
  g.runtime.run(act.arrive);
  s.objective!.target = beacon(g);
  if (!s.time) populate(g, 60);
  s.checkpoint = true;
}
/** A restart of the current act, after the checkpoint has been loaded. */
export function retryAct(g: Game, retries: number) {
  const s = g.s;
  s.acts.retries = retries;
  s.acts.heat = {};
  s.acts.announced = [];
  s.acts.nextGift = s.time;
  s.acts.mood = 'rest';
  s.acts.moodAt = s.acts.anchorAt = s.acts.progressAt = s.time;
  s.acts.restUntil = s.time + 270;
  s.director.next = s.time + 270;
  s.acts.calmUntil = s.time + 270;
  regroup(g);
}
function work(g: Game) {
  const s = g.s;
  let progress = 0;
  g.mission.props?.forEach((def, i) => {
    const prop = s.props[i];
    if (!def.work || !prop.active) return;
    const busy = s.players.some(
      (p, k) =>
        p.health > 0 &&
        s.kit[k].frame.buttons & Button.use &&
        dist(prop.position, p.position) < (def.radius ?? 2) ** 2 &&
        !g.world.covered(p.position[0], p.position[1] + 1, p.position[2], ...prop.position),
    );
    const key = 'work/' + def.id;
    if (busy) {
      s.counters[key] = (s.counters[key] ?? 0) + 1;
      s.acts.progressAt = s.time;
    }
    progress = Math.max(progress, g.runtime.work(def.id));
    if (s.counters[key] >= def.work * 30) {
      if (def.repeat) s.counters[key] = 0;
      g.runtime.activate(i);
    }
  });
  if (s.objective) s.objective.progress = progress;
}
function arrivals(g: Game) {
  const list = g.s.acts.sends;
  for (let i = 0; i < list.length; i++) {
    const { at, units, from, contingent, group } = list[i];
    if (g.s.time < at || g.s.time < g.s.acts.calmUntil) continue;
    // Wait for room, but not for ever: the author wanted them.
    if (g.s.time - at < 600 && hunters(g) + units.length > Math.max(units.length, limitOf(g) * 1.4)) continue;
    // Look further and further around the named place until nobody can see it.
    const { land } = g,
      reach = 8 + (g.s.time - at) / 2;
    let best = -1,
      near = reach * reach;
    for (let t = 0; t < 60; t++) {
      const k = Math.floor(chance(g) * land.count),
        d = (land.x[k] - from[0]) ** 2 + (land.z[k] - from[2]) ** 2;
      if (d < near && land.acts[k]) {
        near = d;
        best = k;
      }
    }
    if (best >= 0 && muster(g, units, best, group, contingent)) list.splice(i--, 1);
  }
}
export function actTick(g: Game) {
  const s = g.s,
    ctx = g.runtime,
    acts = g.mission.acts!,
    act = acts[s.step];
  if (!act || !s.objective) return;
  watch(g);
  work(g);
  arrivals(g);
  // A fixed beacon is set once, so that a { target } action can still move it.
  if (typeof act.beacon === 'function') s.objective.target = beacon(g);
  for (const beat of act.beats ?? []) {
    const key = act.id + '/' + beat.id,
      was = s.acts.beats[key];
    if (was && beat.once !== false) continue;
    const now = beat.when(ctx);
    if (!now) s.acts.beats[key] = false;
    if (!now || was || s.time - s.acts.lastBeat < (beat.gap ?? 0) * 30) continue;
    s.acts.beats[key] = true;
    s.acts.lastBeat = s.acts.progressAt = s.time;
    ctx.run(beat.actions);
  }
  if (s.time % 30 === 0) {
    const target = s.objective.target;
    let near = Infinity;
    if (target) for (const p of s.players) if (p.health) near = Math.min(near, Math.sqrt(dist(p.position, target)));
    if (near < s.acts.closest - 4) {
      s.acts.closest = near;
      s.acts.progressAt = s.time;
    } else if (s.time - s.acts.progressAt >= 45 * 30) {
      s.acts.progressAt = s.time;
      ctx.run(act.nudge?.(ctx));
    }
  }
  // Nothing moves on while everybody lies on the ground. It would save them like that.
  if (!s.players.some((p) => p.health > 0)) return;
  if (s.next) {
    const to = s.next === 'complete' ? acts.length : acts.findIndex((a) => a.id === s.next);
    if (to < 0) throw new Error('Unknown act ' + s.next);
    return enterAct(g, to);
  }
  // Furthest first. Ground shared with the current act belongs to the current act.
  const here = regionOf(g, s.step);
  for (let j = acts.length - 1; j > s.step; j--) {
    const done = acts[j].done(ctx);
    // "Nobody of them is left" is also true before they exist. Only a change counts.
    if (!done) s.acts.open[j] = true;
    const region = regionOf(g, j);
    if (
      (done && s.acts.open[j]) ||
      s.players.some((p) => p.health > 0 && within(region, p.position) && !within(here, p.position))
    )
      return enterAct(g, j);
  }
  if (act.done(ctx)) enterAct(g, s.step + 1, true);
}
export type Send = { at: number; units: import('../shared/types.ts').UnitId[]; from: Vec3; group: string } & {
  contingent?: import('./mission.ts').Contingent;
};
