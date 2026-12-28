// node --experimental-strip-types tools/lab/follow.ts [seed] [minutes]
// A sighted follower, not a pixel detector. Actors, poses and lights come from the
// stage; a ray can reject them. No mission route, objective or act goes to the hands.
import { writeFileSync } from 'node:fs';
import { Session } from '../../src/lab/session.ts';
import { isComplete, actOf } from '../../src/lab/adapter.ts';
import { Turns } from '../../src/client/core/turns.ts';
import { locate } from '../../src/client/stage/lines.ts';
import { loadScore } from '../../src/client/stage/missions.ts';
import type { Frame } from '../../src/client/stage/score.ts';
import { Button as B, type Snapshot, type Vec3, type SimEvent } from '../../src/shared/types.ts';
import type { Game } from '../../src/sim/index.ts';
import { levelFor, simBuild } from './level.ts';
import { Stage } from './witness.ts';
import { person } from './person.ts';

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const angle = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type Cue = { at: Vec3; seen: number; why: string; score: number };
function senses(world: Game['world']) {
  let hold = -Infinity,
    board = -Infinity,
    remembered: Cue | null = null,
    familiar = '',
    heard = -1000;
  const previous = new Map<string, Vec3>();
  // Remember the floor we just traversed. A bright doorway we came
  // through is not a new destination when we turn to face a pursuer.
  const steps: Vec3[] = [];
  return (frame: Frame, events: SimEvent[], at: Vec3, yaw: number, driving: boolean, tick: number) => {
    const ideas: Cue[] = [];
    if (tick % 15 === 0) {
      steps.push([...at]);
      if (steps.length > 60) steps.shift();
    }
    if (remembered && driving !== (remembered.why === 'tail lamps')) remembered = null;
    const visible = (p: Vec3, up: number) =>
      flat(p, at) < (driving ? 85 : 42) &&
      Math.abs(wrap(angle(at, p) - yaw)) < 1.04 &&
      !world.covered(at[0], at[1] + 1.55, at[2], p[0], p[1] + up, p[2]);
    for (const e of events)
      if (e.type === 'line') {
        if (/get in|take it/i.test(e.id)) board = tick;
        if (/stand back|wait here|hold on/i.test(e.id)) hold = tick + 300;
        if (/get under|come through|follow me/i.test(e.id)) hold = -Infinity;
        const mouth = locate(e, frame);
        if (
          mouth.source !== 'actor' ||
          mouth.guess ||
          flat(mouth.position, at) > 18 ||
          !/come|follow|here|through|take|past|way|run|down|turn|stay|stairs|get under|stand back/i.test(mouth.id)
        )
          continue;
        heard = tick;
        familiar = String(mouth.entity);
        ideas.push({ at: [mouth.position[0], mouth.position[1] - 1.45, mouth.position[2]], seen: tick, why: 'call', score: 75 });
      }
    for (const n of frame.notes) {
      const p = n.position,
        d = flat(at, p);
      if (n.model === 'actor' && !driving && visible(p, 1.35)) {
        const old = previous.get(n.key);
        previous.set(n.key, [...p]);
        const going = old && flat(old, p) > 0.03 && flat(old, p) < 2;
        const hand = ['point', 'urge', 'beckon', 'wave'].includes(n.pose ?? '');
        const known = (n.key === familiar && tick - heard < 300) || n.role === 'courier';
        if (!known && !hand && !(going && n.pose === 'flee')) continue;
        ideas.push({
          at: [...p],
          why: known ? 'friend' : hand ? 'gesture' : 'running',
          seen: tick,
          score: (known ? 100 : hand ? 70 : 47) - d + (going ? 5 : 0),
        });
      } else if (n.model === 'light' && d > 3 && visible(p, 0) && (n.cd ?? 0) >= 350 && !driving) {
        const y = world.groundHeight(p[0], p[2], p[1] + 0.2);
        if (!Number.isFinite(y) || Math.abs(y - at[1]) > 3) continue;
        if (steps.some((s) => Math.abs(s[1] - y) < 1.7 && flat(s, p) < 4.5)) continue;
        ideas.push({ at: [p[0], y, p[2]], why: 'light', seen: tick, score: Math.min(36, Math.log(n.cd!) * 4) - d * 0.5 });
      } else if (driving && n.model === 'sedan' && d > 5 && visible(p, 1)) {
        const old = previous.get(n.key);
        previous.set(n.key, [...p]);
        if (!old || flat(old, p) < 0.05) continue;
        ideas.push({ at: [...p], seen: tick, why: 'tail lamps', score: 75 - d / 3 });
      }
    }
    if (driving)
      for (const car of frame.s.vehicles) {
        if (car.kind !== 'sedan' || flat(car.position, at) < 5 || !visible(car.position, 0.95)) continue;
        const moving = Math.hypot(...car.velocity) > 0.3;
        const lit = frame.notes.some(
          (n) => (n.model === 'led' || n.model === 'ledRed') && n.color !== undefined && n.color >> 16 > 2 * ((n.color >> 8) & 255) && flat(n.position, car.position) < 3
        );
        if (lit || moving) ideas.push({ at: [...car.position], why: 'tail lamps', seen: tick, score: 100 - flat(car.position, at) / 3 });
      }
    // A rotating amber work light over a cab is a stronger signal than a
    // distant window. Once its headlamps come on, get in when the door opens.
    if (!driving)
      for (const car of frame.s.vehicles) {
        if (car.kind !== 'pickup' || car.health <= 0) continue;
        const lamp = frame.notes.find((n) => n.model === 'led' && (n.size ?? 0) >= 2 && flat(n.position, car.position) < 1 && visible(n.position, 0));
        if (lamp || (tick - board < 600 && flat(at, car.position) < 4)) ideas.push({ at: [...car.position], seen: tick, why: 'beacon', score: 130 });
      }
    const best = ideas.sort((a, b) => b.score - a.score)[0];
    if (
      best &&
      (!remembered ||
        best.score >= remembered.score - 15 ||
        tick - remembered.seen > (remembered.why === 'beacon' ? 180 : 60) ||
        flat(remembered.at, at) < 1.7)
    )
      remembered = best;
    if (remembered && tick - remembered.seen > (driving ? 100 : 180)) remembered = null;
    return { cue: remembered, visible, wait: tick < hold };
  };
}
const mission = '01-quiet-hours',
  seed = Number(process.argv[2] ?? 1),
  max = Number(process.argv[3] ?? 12) * 1800;
const g = new Session({ mission, seed, players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor(mission))());
const { game } = g,
  h = game.s,
  actor = person(game, seed),
  see = senses(game.world),
  stage = new Stage((await loadScore(mission))!);
const turns = new Turns(),
  acts = new Set(game.mission.acts?.map((a) => a.id));
let s: Snapshot = {
  tick: 0,
  players: h.players,
  soldiers: h.army.view,
  vehicles: h.vehicles,
  objective: h.objective,
  props: h.props,
  people: h.people,
  pickups: h.pickups,
};
let events: SimEvent[] = [],
  done = false,
  downs = 0,
  listen: SimEvent[] = [],
  observed: ReturnType<typeof see> | null = null;
const rows: unknown[] = [],
  lines: unknown[] = [],
  trace: unknown[] = [];
let search = 0,
  sweep = 0;
while (g.tick < max) {
  const t = g.tick,
    p = s.players[0],
    at = p.position,
    driving = p.vehicle !== null;
  listen.push(...turns.pass(events, t / 30, mission, acts));
  if (!observed || t % 3 === 0) {
    observed = see(stage.read(game, s, listen), listen, at, actor.look[0], driving, t);
    listen = [];
  }
  const { cue, visible } = observed;
  const anonymous: Snapshot = {
    ...s,
    objective: { id: 'follow', progress: 0, target: cue?.at ?? null },
    props: [],
    people: [],
    vehicles: s.vehicles.filter((v) => v.id === p.vehicle || flat(at, v.position) < 5),
    pickups: s.pickups?.filter((u) => flat(at, u.position) < 5 && visible(u.position, 0.25)),
  };
  // Watch a visible moving person rather than looking around while
  // following them. Keep both hands free for fighting once armed.
  actor.gaze =
    p.unarmed && !driving && cue && flat(at, cue.at) > 1 && cue.why !== 'light'
      ? [angle(at, cue.at), Math.max(-0.45, Math.min(0.22, Math.atan2(cue.at[1] - at[1], flat(at, cue.at)) - 0.07))]
      : null;
  const input = actor.play(anonymous);
  // Close the last few steps on clear ground. The ordinary player's
  // long-distance plan can run past someone who has just stopped.
  if (
    p.unarmed &&
    p.health < 100 &&
    !driving &&
    cue?.why === 'friend' &&
    t - cue.seen < 4 &&
    flat(at, cue.at) < 7 &&
    Math.abs(at[1] - cue.at[1]) < 0.6 &&
    !game.world.covered(at[0], at[1] + 0.5, at[2], cue.at[0], cue.at[1] + 0.5, cue.at[2])
  ) {
    const off = angle(at, cue.at) - input.yaw;
    const speed = Math.min(1, Math.max(0, flat(at, cue.at) - 0.45));
    input.moveX = -Math.sin(off) * speed;
    input.moveY = Math.cos(off) * speed;
    input.buttons &= ~(B.sprint | B.jump);
  }
  search = cue ? 0 : search + 1;
  if (!driving && cue?.why === 'beacon' && p.use === 'drive' && t % 8 === 0) input.buttons |= B.use;
  if (p.use === 'work' || (p.use && p.use !== 'drive' && p.use !== 'carry' && t % 12 === 0)) input.buttons |= B.use;
  if (!cue && driving) {
    // Keep the engine running while scanning the road.
    input.moveY = input.moveX = 0;
    input.buttons &= ~B.use;
    // Do not add the search step to the view *after* the chase camera
    // recentres it. That can leave the driver staring through the back.
    sweep = wrap((search > 1 ? sweep : actor.look[0]) + 0.044);
    actor.brought(sweep);
    input.yaw = actor.look[0];
  }
  if (!cue && !(input.buttons & (B.fire | B.aim)) && !driving) {
    input.moveX = input.moveY = 0;
    // If we are still looking after a second, turn completely around.
    // Otherwise the chase camera can return to the same direction each tick.
    sweep = wrap((search > 30 ? sweep : actor.look[0]) + (search > 30 ? 0.07 : 0.045));
    actor.brought(sweep);
    input.yaw = actor.look[0];
  }
  if (observed.wait && p.unarmed) {
    input.moveX = input.moveY = 0;
    input.buttons &= ~(B.jump | B.sprint);
  }
  if (t < 570) {
    input.moveX = input.moveY = input.buttons = 0;
  }
  if (t % 30 === 0)
    rows.push([t / 30, actOf(s), ...at.map(Math.round), cue?.why, ...(cue?.at ?? []).map(Math.round), p.use, p.vehicle, Math.round(p.health)]);
  ({ snapshot: s, events } = g.step([input], actor.look));
  for (const e of events) {
    if (e.type === 'brought') actor.brought(e.yaw);
    if (e.type === 'playerDowned') downs++;
    if (e.type === 'mission' || e.type === 'line') lines.push([t, e]);
  }
  if (!(s.tick % 3)) trace.push([s.tick, actOf(s), ...s.players[0].position, ...actor.look, s.players[0].vehicle]);
  if (isComplete(events)) {
    done = true;
    break;
  }
}
console.log({ done, seed, downs, seconds: g.tick / 30 });
for (const [name, obj] of Object.entries({ rows, lines, trace, recording: g.recording(simBuild()) }))
  writeFileSync((process.env.OUT_DIR ?? '.') + '/' + name + '.json', JSON.stringify(obj));
