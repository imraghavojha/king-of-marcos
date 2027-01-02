import type { Game } from './index.ts';
import { type PlayerState, type Vec3, type VehicleId } from '../shared/types.ts';
import { guardOf } from './pressure.ts';
import { newMotion, support } from '../shared/movement.ts';
import { addVehicle } from './vehicles.ts';
import { LOOK, MARKER } from '../shared/goals.ts';
import { missionsHand } from './hand.ts';
import { dist } from './state.ts';
import { grips, propInReach } from './offers.ts';
import { away, chance, muster, populate, queuePopulation, regionOf, regroup, watch, within } from './population.ts';
import { Land } from './land.ts';
import { lastLook, markShifted, markSwung } from './heave.ts';
import { remapSet, setTick } from './stage-set.ts';
import { arrived, feedTick, nearDoor } from './feed.ts';
import { hunters, limitOf } from './director.ts';
import { bigHolds, bigLeave, bigRaise, bigRetry, bigTick, checkBig } from './big.ts';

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
  checkBig(g);
  if (g.mission.startOnGround) {
    const [x, , z] = g.mission.start,
      earth = g.world.ground?.heightAt(x, z, 'ground') ?? 0;
    g.mission = { ...g.mission, start: [x, g.world.groundHeight(x, z, earth + 1), z] };
  }
  g.land = g.world.land = new Land(g.world, g.mission);
  g.world.stale.length = 0;
  if (g.mission.startOnGround) {
    const main = g.land.of[0],
      from = g.land.near(g.mission.start, 40, g.land.part[main[0]]);
    if (from < 0) throw new Error(g.mission.id + ': no ground to begin on near ' + g.mission.start);
    const n = g.land.spread(from, 6);
    g.s.players.forEach((p, i) => (p.position = g.land.point(g.land.reached[Math.min(n - 1, i * 3)])));
  }
  queuePopulation(g);
  enterAct(g, 0);
}
function beacon(g: Game): Vec3 | null {
  const { beacon } = g.mission.acts![g.s.step],
    at = typeof beacon === 'function' ? beacon(g.runtime) : beacon;
  return at ? [...g.point(at)] : null;
}
// A quiet act may have no caption of its own. Keep the spoken line and
// give Tab a short answer using the actual interaction at the beacon.
// Never overwrite instructions supplied by a mission while it plays.
function guidance(g: Game) {
  const { objective, props } = g.s;
  if (!objective) return;
  const authored = g.mission.acts![g.s.step]?.goal;
  if (authored) {
    // A temporary instruction may be cleared between two steps of a
    // set piece. Tab can still show the purpose of the whole act.
    // An empty one means: that is done, and until the next act there is nothing to tell him.
    if (objective.goal !== '') objective.goal ||= authored;
    return;
  }
  const key = 'guidance/' + g.s.step;
  const def = g.mission.props ?? [];
  const label = (i: number) => i === -1 ? LOOK : i === -2 ? MARKER : def[i]?.says;
  if (objective.goal && objective.goal !== label(g.s.counters[key])) return;
  const at = objective.target;
  let match = at ? -2 : -1, near = 9;
  if (at) for (let i = 0; i < props.length; i++) {
    const says = def[i]?.says;
    if (!props[i].active || !says || says.trim().split(/\s+/).length > 4) continue;
    const d = dist(at, props[i].position);
    if (d < near) { near = d; match = i; }
  }
  g.s.counters[key] = match;
  objective.goal = label(match);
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
  g.safe('leaving big', bigLeave);
  s.acts.closest = Infinity;
  s.next = '';
  s.objective = act ? { id: act.id, act: index, goal: act.goal, target: null, progress: 0, startTick: s.time } : null;
  g.events.push({ type: 'mission', id: g.mission.id, phase: act?.id ?? 'complete' });
  if (!act) return;
  s.director.enabled = !act.quiet;
  s.director.noWaves = act.quiet === 'no waves';
  s.acts.stillAt = s.time;
  s.stroll = act.pace === 'walk';
  if (act.breath) s.acts.calmUntil = Math.max(s.acts.calmUntil, s.time + act.breath * 30);
  s.acts.nextMob = s.time + 1500;
  s.director.next = s.time + 30 * Math.max(6, act.pressure?.every?.[0] ?? 0);
  s.acts.nextSpecial = s.time + 900;
  s.acts.anchorAt = s.time;
  g.runtime.run(act.arrive);
  // What this act draws stands before anybody is posted in it. A guard was put on the ground where a wagon came a moment later, and stood in its hay.
  g.safe('setTick', setTick);
  g.safe('beacon', () => { s.objective!.target = beacon(g); });
  if (act.cars) g.safe('parked cars', () => parkCars(g, act.cars!));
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
  s.acts.nextMob = s.time + 1500;
  s.acts.calmUntil = s.time + 270;
  // The map of the town knows nothing of pieces that move. Whoever stands on one stays there.
  const c = g.world.course,
    kept = s.players.map((p) => (c && c.under(p.position, s.time) >= 0 ? ([...p.position] as Vec3) : null));
  regroup(g);
  s.players.forEach((p, i) => kept[i] && (p.position = kept[i]));
  bigRetry(g);
  // A restored wind-up is already inside the director's rest period.
  // Give each member the same breathing room as after a friend's rescue.
  for (const p of s.players) {
    const guard = guardOf(g,p), until = s.time + 75;
    guard.strike = Math.max(guard.strike, until);
    guard.shot = Math.max(guard.shot, until);
    guard.grab = Math.max(guard.grab, until);
    guard.shove = Math.max(guard.shove, until);
    guard.helps = Math.max(guard.helps ?? 0, until);
  }
}
/** Puts cars in the street, facing along it, where there is room to drive off. The first one near the players. */
function parkCars(g: Game, cars: readonly VehicleId[]) {
  const { land, world: w, s } = g,
    list = land.of[s.step],
    taken: Vec3[] = s.vehicles.map((v) => v.position);
  cars.forEach((kind, n) => {
    for (let t = 0; t < 400; t++) {
      const i = list[Math.floor(chance(g) * list.length)],
        at = land.point(i),
        d = away(g, at[0], at[2]);
      if (land.gone(i) || land.kind(i) !== 'street' || taken.some((p) => Math.hypot(p[0] - at[0], p[2] - at[2]) < 45)) continue;
      if (n ? d < 45 : d < 12 || d > 60) continue;
      if (w.blocked(...at, 1.7, 1.6)) continue;
      // The direction in which the street goes on longest, both ways.
      let best = 0,
        yaw = 0;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 8,
          free = (sign: number) => {
            let r = 0;
            while (r < 20 && land.at(at[0] - Math.sin(a) * sign * (r + 1), at[1], at[2] - Math.cos(a) * sign * (r + 1), 1.5 + r * 0.1) >= 0) r++;
            return r;
          },
          room = free(1) + Math.min(6, free(-1));
        if (room > best) {
          best = room;
          yaw = a;
        }
      }
      if (best < 14) continue;
      addVehicle(g, kind, at, yaw);
      taken.push(at);
      return;
    }
  });
}
// A checkpoint can be pending for many ticks. Never turn a fall, a failed play or
// the frame before a wipe into the new place to retry.
export function sound(g: Game) {
  const s = g.s;
  if (s.retry || !s.players.some(p => p.health > 0)) return false;
  if (!s.time) return true;
  if (s.missiles.some(m => m.enemy)) return false;
  return s.players.every(p => {
    if (p.health <= 0) return true; // regroup brings them back to a friend
    if (!p.position.every(Number.isFinite) || p.position[1] < -500 || p.stunt || p.hooked !== undefined || p.draggedBy !== undefined || p.netTicks) return false;
    if (p.vehicle !== null) return s.vehicles.some(v => v.id === p.vehicle && v.health > 0);
    if (p.stance === 'air' || p.stance === 'dive' || p.stance === 'mantle') return false;
    if (p.swimming || p.deck !== undefined || (g.world.course?.under(p.position, s.time) ?? -1) >= 0) return true;
    const [x,y,z] = p.position;
    return Math.abs(support(g.world,x,z,y+0.39) - y) < 0.25;
  });
}

// Use the quiet gaps in long acts, not just the first one a director calls
// a rest. Leave authored checkpoint timing alone while a set piece owns it.
function rememberRest(g: Game) {
  const {s} = g;
  if (s.time % 30 || s.time - s.acts.lastSave < 30*35 || s.checkpoint || s.retry ||
      (s.acts.big && s.acts.big.step >= 0 && !s.acts.big.over)) return;
  if (s.players.some(p => p.health < 50 || p.swimming || p.deck !== undefined) ||
      g.runtime.intensity > 0.25 || !sound(g)) return;
  const {army:a} = s, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !a.passive[i] &&
      s.players.some(p => Math.hypot(v.x[i]-p.position[0],v.y[i]-p.position[1],v.z[i]-p.position[2]) < 14)) return;
  s.checkpoint = true;
}
/** While somebody still stands, nobody stays dead. He catches up from where no enemy is. */
function comeBack(g: Game) {
  const s = g.s,
    { fallen } = s.acts,
    { land } = g,
    friend = s.players.find((p) => p.health > 0);
  s.players.forEach((p, i) => {
    if (p.stance !== 'dead' || !friend) {
      delete fallen[p.id];
      return;
    }
    fallen[p.id] ??= s.time;
    if (s.time - fallen[p.id] < 60) return;
    if (bigRaise(g, i)) return;
    const from = land.near(friend.position, 8);
    if (from < 0) {
      stand(g, i, friend.position);
      return;
    }
    const n = land.spread(from, 28),
      a = s.army,
      v = a.view;
    let best = from,
      score = -Infinity;
    for (let t = 0; t < 14; t++) {
      const j = land.reached[Math.floor(chance(g) * n)];
      let enemy = 25;
      for (let k = 0; k < v.count; k++)
        if (a.hp[k] > 0 && !v.pose[k]) enemy = Math.min(enemy, Math.hypot(v.x[k] - land.x[j], v.z[k] - land.z[j]));
      const mark = enemy - land.cost(j) * 0.2;
      if (mark > score) {
        score = mark;
        best = j;
      }
    }
    stand(g, i, land.point(best));
  });
}
function stand(g: Game, i: number, at: Vec3) {
  const p = g.s.players[i],
    k = g.s.kit[i];
  p.position = [...at];
  p.velocity = [0, 0, 0];
  p.motion = newMotion();
  p.stance = 'stand';
  // Being helped up in time is worth more than this.
  p.health = 45;
  k.bleed = k.rescue = 0;
  g.events.push({ type: 'playerRevived', player: p.id, by: null });
}
function work(g: Game) {
  const s = g.s;
  let progress = 0;
  g.mission.props?.forEach((def, i) => {
    const prop = s.props[i];
    if (!def.work || !prop.active) return;
    // Four hands are faster than two. Nobody ever needs them.
    const at = s.players.filter((p) => grips(g, p, 'prop', i) && propInReach(g, p, i, 0.3)), hands = at.length;
    const key = 'work/' + def.id;
    if (hands) {
      s.counters[key] = (s.counters[key] ?? 0) + 1 + 0.6 * (hands - 1);
      s.acts.progressAt = s.time;
    }
    progress = Math.max(progress, g.runtime.work(def.id));
    if (s.counters[key] >= def.work * 30) {
      if (def.repeat) s.counters[key] = 0;
      g.runtime.activate(i, true, at[0]?.id);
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
      const k = Math.floor(chance(g) * land.town),
        d = (land.x[k] - from[0]) ** 2 + (land.z[k] - from[2]) ** 2;
      if (d < near && land.acts[k]) {
        near = d;
        best = k;
      }
    }
    // From three players on they come round the nearest corner, if there is one where nobody looks.
    if (!units.some((u) => PLACED.has(u)) && g.s.time - at < 300) {
      const p = nearestTo(g, from),
        close = p ? nearDoor(g, p) : -1;
      if (close >= 0 && muster(g, units, close, group, contingent, { plan: list[i].plan })) {
        arrived(g, p!, close);
        list.splice(i--, 1);
        continue;
      }
    }
    // Through a door means that one, and not a place somewhere near it.
    if (list[i].atDoor || list[i].quick) best = land.near(from, 3);
    if (best >= 0 && muster(g, units, best, group, contingent, { plan: list[i].plan, atDoor: list[i].atDoor, quick: list[i].quick })) list.splice(i--, 1);
  }
}
/** Riders need room, and climbers their wall. */
const PLACED = new Set(['cavalry', 'climber', 'sapper', 'engineer']);
function nearestTo(g: Game, [x, , z]: Vec3) {
  let best: PlayerState | undefined,
    least = Infinity;
  for (const p of g.s.players) {
    const d = p.health > 0 ? Math.hypot(p.position[0] - x, p.position[2] - z) : Infinity;
    if (d < least) [best, least] = [p, d];
  }
  return best;
}
/** Lets the map catch up with what fell or was pushed aside during this tick. */
export function mapTick(g: Game, steps = 250) {
  const { stale } = g.world,
    s = g.s;
  if (!g.land) return;
  g.land.tick = s.time;
  const { wide, soon } = s.acts;
  for (let k = 0; k < s.players.length; k++) {
    // Every four seconds a new wide field, prepared over the 25 ticks before.
    const phase = (s.time + k * 30) % 120;
    if (wide[k] === undefined) wide[k] = g.land.near(s.players[k].position, 4);
    if (phase === 0) soon[k] = g.land.near(s.players[k].position, 4);
    if (soon[k] === undefined || phase > 25) continue;
    if (phase < 25) g.crowd.prepare(g.land, k, soon[k], phase === 0);
    else {
      wide[k] = soon[k];
      g.crowd.swap(k);
    }
  }
  if (stale.length) {
    g.land.refresh(stale);
    stale.length = 0;
  }
  // A house that comes down changes thousands of squares. Nobody notices whether the last way is open a second later.
  g.land.settle(steps);
}
/** Square metres of ground up to which a piece counts as a door, a gate or a bench. */
const DOOR = 20;
/** After a checkpoint: the undamaged town, and then everything that was broken by then. */
export function remap(g: Game) {
  const w = g.world,
    { land } = g,
    c = w.course;
  if (!land) return;
  const on = (p: PlayerState) => p.vehicle !== null || land.near(p.position, 1) >= 0 || !!(c && c.under(p.position, g.s.time) >= 0);
  land.reset();
  w.stale.length = 0;
  // What is on its way, in the order in which the map saw it go.
  const going = new Map((c?.state.starts ?? []).flatMap((_, i) => { const at = lastLook(c!, i, g.s.time); return at === undefined ? [] : [[i, at] as const]; }).sort((a, b) => a[1] - b[1]));
  // The ground under the things of the stage at once, a tenth of a second where most of them have changed (14): they are small, somebody may stand
  // beside one, and with their ways open later than before the save the same minute went another way.
  remapSet(g);
  // And doors and gates, for the same reason: somebody stands in every doorway. Whole floors and halls that moved are left for the seconds after.
  for (const [i, share] of c?.state.opens ?? []) if (share) markSwung(g, i);
  // A moving piece can block a route without breaking a single wall. A queued start
  // still lies ahead, so only rebuild footprints that have already changed.
  const wide: number[] = [];
  if (c) c.state.starts.forEach((start, i) => {
    if (going.has(i) || !(start && start < g.s.time) && !c.state.gone.includes(i)) return;
    const [x, z, X, Z] = c.bounds(i, g.s.time);
    if ((X - x) * (Z - z) > DOOR) wide.push(i);
    else markShifted(g, i);
  });
  land.refresh(w.stale);
  w.stale.length = 0;
  land.settle();
  for (const i of wide) markShifted(g, i);
  for (let i = 0; i < w.hp.length; i++) if (!(w.hp[i] > 0) && w.boxes[i].panel.health > 0 && w.boxes[i].owner === i) w.markStale(i);
  for (const car of w.lot?.changed ?? []) for (const at of [car.home, car.state]) w.stale.push([at.x - 3, at.z - 3, at.x + 3, at.z + 3]);
  // While something is on its way all of it at once, and then that piece where the map saw it last: the squares beside a broken wall would else find it where it hangs now.
  if (going.size) {
    const look = () => { land.refresh(w.stale); w.stale.length = 0; land.settle(); };
    look();
    for (const [i, at] of going) { markShifted(g, i); markShifted(g, i, at); c!.now = at; look(); }
    c!.now = g.s.time;
  }
  // What is gone is gone at once. The ways through what is broken follow in the next two seconds or so, while everybody still keeps
  // away. Only if somebody was saved on ground the undamaged town does not have, behind a wall that fell, all of it is needed now,
  // and when a save is loaded into a new game, where nobody waits for a step. Nothing here may ask what was broken before the restart:
  // the same checkpoint has to go on in the same way every time.
  const all = !g.ran || g.s.players.some((p) => !on(p));
  mapTick(g, all ? Infinity : undefined);
}
export function actTick(g: Game) {
  const s = g.s,
    ctx = g.runtime,
    acts = g.mission.acts!,
    act = acts[s.step];
  if (!act || !s.objective) return;
  if (g.mission.clock) s.hour = ((s.hour ?? 10) + g.mission.clock / 1800) % 24;
  rememberRest(g);
  // Solo has two seconds to hold Use. Leave nearly two more to begin it,
  // then enough time for the checkpoint curtain to open within five.
  if (s.players.length === 1 && s.players[0].stance === 'downed' && s.kit[0].self)
    s.kit[0].bleed = Math.min(s.kit[0].bleed, 114);
  g.safe('watch', watch);
  g.safe('come back', comeBack);
  g.safe('work', work);
  g.safe('arrivals', arrivals);
  g.safe('feed', feedTick);
  // A fixed beacon is set once, so that a { target } action can still move it.
  if (typeof act.beacon === 'function') g.safe('beacon', () => { s.objective!.target = beacon(g); });
  // From here on it is the mission's own code. What comes before belongs to the army, the rounds of the squads above all (hand.ts).
  missionsHand(g, (g) => {
    g.safe('act big', bigTick);
    for (const beat of act.beats ?? []) g.safe('beat ' + act.id + '/' + beat.id, () => {
      const key = act.id + '/' + beat.id,
        was = s.acts.beats[key];
      if (was && beat.once !== false) return;
      const now = beat.when(ctx);
      if (!now) s.acts.beats[key] = false;
      if (!now || was || s.time - s.acts.lastBeat < (beat.gap ?? 0) * 30) return;
      s.acts.beats[key] = true;
      s.acts.lastBeat = s.acts.progressAt = s.time;
      ctx.run(beat.actions);
    });
    if (s.time % 30 === 0) {
      const target = s.objective?.target;
      let near = Infinity;
      if (target) for (const p of s.players) if (p.health) near = Math.min(near, Math.sqrt(dist(p.position, target)));
      if (near < s.acts.closest - 4) {
        s.acts.closest = near;
        s.acts.progressAt = s.time;
      } else if (s.time - s.acts.progressAt >= 45 * 30) {
        s.acts.progressAt = s.time;
        // A player can stop at several forks. Keep the next direction, but
        // don't repeat the same recording every time the idle timer fires.
        // Signals, reinforcements and other consequences keep their cadence.
        g.safe('nudge', () => {
         for (const action of act.nudge?.(ctx) ?? []) {
          if ('line' in action) {
            const key = 'nudge/' + action.line;
            if (s.acts.beats[key]) continue;
            s.acts.beats[key] = true;
          }
          ctx.act(action);
         }
        });
      }
    }
    g.safe('act order', moveOn);
  });
  guidance(g);
}
/** Is this act over, or has somebody gone ahead into another one? */
function moveOn(g: Game) {
  const s = g.s, ctx = g.runtime, acts = g.mission.acts!, act = acts[s.step];
  // Nothing moves on while everybody lies on the ground. It would save them like that.
  if (!s.players.some((p) => p.health > 0)) return;
  if (s.next) {
    const to = s.next === 'complete' ? acts.length : acts.findIndex((a) => a.id === s.next);
    if (to < 0) { const { next } = s; s.next = ''; throw new Error('Unknown act ' + next); }
    // A stale or duplicate signal used to run arrive again every tick,
    // resetting elapsed and preventing the current goal from completing.
    if (to > s.step) return enterAct(g, to);
    s.next = '';
  }
  if (bigHolds(g)) return;
  // Furthest first. Ground shared with the current act belongs to the current act.
  const here = regionOf(g, s.step);
  for (let j = acts.length - 1; j > s.step; j--) {
    // One that cannot be asked must not keep them from the others.
    let done = false;
    g.safe('later act ' + acts[j].id, () => { done = acts[j].done(ctx); });
    // "Nobody of them is left" is also true before they exist. Only a change counts.
    if (!done) s.acts.open[j] = true;
    const region = regionOf(g, j);
    if (
      (done && s.acts.open[j]) ||
      (acts[j].enter !== 'done' && s.players.some((p) => p.health > 0 && within(region, p.position) && !within(here, p.position)))
    )
      return enterAct(g, j);
  }
  let over = false;
  g.safe('act ' + act.id, () => { over = act.done(ctx); });
  if (over) enterAct(g, s.step + 1, true);
}
export type Send = { at: number; units: import('../shared/types.ts').UnitId[]; from: Vec3; group: string } & {
  contingent?: import('./mission.ts').Contingent;
  plan?: string;
  atDoor?: boolean;
  quick?: number;
};
