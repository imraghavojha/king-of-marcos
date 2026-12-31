// A whole game of a mission, played by the lab's player: is everything solid that the score draws, and is everything drawn that is solid?
//
//   tools/heavy.sh node --experimental-strip-types --no-warnings tools/sets/watch.mjs 02 [--seed=1] [--act=gate] [--minutes=20] [--without]
//
// The survey asks the score about one or two signals at a time. This one sees them come as they come in play. `--without`: the same without the set,
// for the time a step takes. Prints what differs, and writes reports/sets/watch/02.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadScore } from '../../src/client/stage/missions.ts';
import { isComplete, led } from '../../src/lab/adapter.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { Session } from '../../src/lab/session.ts';
import { SET_ID } from '../../src/shared/stage-set.ts';
import { levelFor } from '../lab/level.ts';
import { person } from '../lab/person.ts';
import { Stage } from '../lab/witness.ts';
import { body, difference, pose } from './compare.mjs';
import { DRAWN } from './moored.mjs';
import { geometry, loadCars, scene, stageItem, support } from './scene.mjs';
import { bulky, SHAPES, why } from './solid.mjs';
import { missionId } from './survey.mjs';

const EVERY = 30,
  /** Small things of a score are drawn from 26 or 30 m on (`far`). */
  SMALL = 24,
  RADIUS = 60;
export async function watch(id, { seed = 1, act, minutes = 20, without = false, until = Infinity, look = true } = {}) {
  const level = (await levelFor(id))(),
    mission = without ? { ...level.mission, set: undefined } : level.mission;
  const session = new Session(
      {
        mission: id,
        seed,
        players: [{ id: 0, character: 'raghav', name: '' }],
        ...(act && { act }),
      },
      { ...level, mission },
    ),
    { game: g } = session,
    hand = person(g, seed, 0),
    stage = new Stage(await loadScore(id)),
    found = new Map(),
    spent = [],
    began = Date.now(),
    things = mission.set?.things ?? [];
  const w = g.s;
  let s = {
      tick: 0,
      players: w.players,
      soldiers: w.army.view,
      vehicles: w.vehicles,
      objective: w.objective,
      props: w.props,
      people: w.people,
      pickups: w.pickups,
    },
    events = [],
    queue = [],
    last = new Map(),
    done = false,
    stopped = '';
  while (session.tick < minutes * 1800 && !done) {
    if ((Date.now() - began) / 1000 > until) {
      stopped = 'out of time';
      break;
    }
    const frame = hand.play(led(g, s)),
      eye = [...hand.look],
      from = process.hrtime.bigint();
    ({ snapshot: s, events } = session.step([frame], eye));
    for (const e of events) if (e.type === 'brought') hand.brought(e.yaw);
    spent.push(Number(process.hrtime.bigint() - from) / 1e6);
    queue.push(...events);
    if (isComplete(events)) done = true;
    if (!look || session.tick % EVERY) continue;
    const f = stage.read(g, s, queue.splice(0));
    if (!f) continue;
    const me = s.players[0].position,
      now = new Map(),
      notes = f.notes.filter(
        (n) => !why(n.model) && n.carrier === undefined && n.size !== 0 && n.model !== 'actor' && !String(n.key).startsWith('pickup'),
      );
    let walls, set;
    const base = g.world.panelBase(SET_ID),
      hulls = (t) => t.boxes.map((b) => body(t.key, b.slice(3, 6), pose([b[0], b[1], b[2]], b[6], b[7] ?? 0))),
      // `support` passes over what is lower than a step, and an ice box or a sack of flour is.
      own = () => (set ??= base === undefined ? [] : things.flatMap((t, i) => (g.world.active(base + i) ? hulls(t) : [])));
    const note = (kind, key, model, at, more) => {
      const k = kind + '|' + key + '|' + model + '|' + at.map((v) => Math.round(v)).join(',');
      const o = found.get(k) ?? {
        kind,
        key,
        model,
        at: at.map((v) => +v.toFixed(2)),
        act: g.mission.acts[g.s.step]?.id,
        tick: session.tick,
        seen: 0,
        ...more,
      };
      o.seen++;
      found.set(k, o);
    };
    for (const n of notes) {
      if (Math.hypot(n.position[0] - me[0], n.position[2] - me[2]) > RADIUS) continue;
      // Whatever lies on a car or hangs on it goes with the car.
      if (
        g.s.vehicles.some(
          (v) =>
            Math.hypot(v.position[0] - n.position[0], v.position[2] - n.position[2]) < 3.2 && Math.abs(v.position[1] - n.position[1]) < 2,
        )
      )
        continue;
      const id = n.key + '|' + n.model,
        was = last.get(id);
      now.set(id, n);
      if (
        !was ||
        was.position.some((v, k) => Math.abs(v - n.position[k]) > 0.03) ||
        Math.abs(was.yaw - n.yaw) > 0.03 ||
        (was.pitch ?? 0) !== (n.pitch ?? 0)
      )
        continue;
      let o = null;
      try {
        o = geometry(n) && stageItem(n, g.world);
      } catch {
        /* No mesh here. */
      }
      if (!o || !bulky(o.bounds)) continue;
      walls ??= scene(g, {
        notes: [],
        m: g.mission,
        age: () => -1,
        is: () => false,
      });
      const city = { items: [o], bodies: [] };
      support(g, city);
      const near = [...walls.bodies, ...city.bodies, ...own()].filter((b) => b.bounds.clone().expandByScalar(0.4).intersectsBox(o.bounds));
      const gap = SHAPES[n.model]?.boxes
        ? near.some((b) => b.bounds.distanceToPoint(o.bounds.getCenter(b.bounds.min.clone())) < 0.6)
          ? null
          : { kind: 'missing' }
        : difference(o, near);
      if (gap?.kind === 'missing')
        note('no body', n.key, n.model, n.position, {
          told: g.s.told.slice(-12).map((t) => t.id + '@' + t.at),
        });
    }
    last = new Map(notes.map((n) => [n.key + '|' + n.model, n]));
    if (base !== undefined)
      things.forEach((t, i) => {
        const [x, y, z] = t.boxes[0];
        if (
          !g.world.active(base + i) ||
          t.model === 'horse' ||
          DRAWN.some((n) => n.model === t.model) ||
          Math.hypot(x - me[0], z - me[2]) > SMALL
        )
          return;
        // The score of a tower leaves out the storeys he is not on.
        if (Math.abs(y - me[1]) > 3.4) return;
        const drawn = f.notes.some((n) => {
          if (n.model !== t.model || Math.hypot(n.position[0] - x, n.position[2] - z) > 14) return false;
          const o = stageItem(n, g.world);
          return o && hulls(t).some((h) => h.bounds.clone().expandByScalar(0.25).intersectsBox(o.bounds));
        });
        if (!drawn)
          note('no picture', t.key, t.model, [x, y, z], {
            when: t.when,
            told: g.s.told.slice(-12).map((o) => o.id + '@' + o.at),
          });
      });
    // Who has his middle in one of them, at the height of his shins, his hips or his chest?
    const within = (at, high) => {
      if (base === undefined) return null;
      for (const [i, t] of things.entries()) {
        if (!(g.world.hp[base + i] > 0) || Math.hypot(t.boxes[0][0] - at[0], t.boxes[0][2] - at[2]) > 8) continue;
        for (const [X, Y, Z, u, h, w, yaw, pitch] of t.boxes) {
          if (pitch) continue;
          const c = Math.cos(yaw),
            n = Math.sin(yaw),
            dx = at[0] - X,
            dz = at[2] - Z,
            deep = Math.min(u - Math.abs(dx * c - dz * n), w - Math.abs(dx * n + dz * c));
          if (deep > 0.06 && at[1] + 0.45 < Y + h && at[1] + high > Y - h) return t;
        }
      }
      return null;
    };
    for (const p of g.s.players)
      if (p.vehicle === null && p.health > 0) {
        const t = within(p.position, 1.6);
        if (t) note('player inside', t.key, t.model, p.position, {});
      }
    const { army } = g.s,
      { view } = army;
    for (let i = 0; i < view.count; i++) {
      if (!(army.hp[i] > 0)) continue;
      const at = [view.x[i], view.y[i], view.z[i]],
        t = within(at, 1.5);
      if (t) note('soldier inside', t.key, `${army.groups[army.group[i]]} ${UNITS[view.unit[i]]}`, at, {});
    }
    for (const n of f.notes)
      if (n.model === 'actor' && n.carrier === undefined && Math.hypot(n.position[0] - me[0], n.position[2] - me[2]) < RADIUS) {
        const t = within(n.position, 1.2);
        if (t) note('person inside', t.key, `${n.key} ${n.role} ${n.pose}`, n.position, {});
      }
  }
  spent.sort((a, b) => a - b);
  const at = (q) => +(spent[Math.floor(spent.length * q)] ?? 0).toFixed(2);
  return {
    mission: id,
    seed,
    act,
    ticks: session.tick,
    minutes: +(session.tick / 1800).toFixed(1),
    end: g.mission.acts[g.s.step]?.id,
    done,
    stopped,
    ms: {
      mean: +(spent.reduce((a, b) => a + b, 0) / spent.length).toFixed(3),
      half: at(0.5),
      p95: at(0.95),
      p99: at(0.99),
    },
    found: [...found.values()].sort((a, b) => b.seen - a.seen),
  };
}
if (process.argv[1]?.endsWith('sets/watch.mjs')) {
  const args = process.argv.slice(2),
    option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3),
    id = missionId(args.find((a) => /^\d\d$/.test(a)));
  await loadCars();
  const out = await watch(id, {
    seed: Number(option('seed') ?? 1),
    act: option('act'),
    minutes: Number(option('minutes') ?? 20),
    without: args.includes('--without'),
    look: !args.includes('--only-time'),
    until: Number(option('until') ?? 600),
  });
  mkdirSync('reports/sets/watch', { recursive: true });
  writeFileSync(
    `reports/sets/watch/${id.slice(0, 2)}${out.act ? '-' + out.act : ''}-${out.seed}${args.includes('--without') ? '-without' : ''}.json`,
    JSON.stringify(out, null, 1),
  );
  const { found, ...rest } = out;
  console.log(JSON.stringify(rest));
  for (const o of found)
    console.log(
      out.mission.slice(0, 2),
      o.kind,
      o.key,
      o.model,
      o.at.join(','),
      o.act,
      't' + o.tick,
      'x' + o.seen,
      (o.told ?? []).slice(-6).join(' '),
    );
  process.exit(0);
}
