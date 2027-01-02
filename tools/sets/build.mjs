// Writes content/missions/NN/set.json: a body for everything that the score of a mission draws and that is solid (solid.mjs says what is).
//
//   tools/heavy.sh node --experimental-strip-types --no-warnings tools/sets/build.mjs 02 [--dry] [--part=0/2]
//
// Run it again whenever something was put on a stage, moved or taken away. tests/missions/set-bodies.test.mjs says when that has been forgotten.
// `--part` surveys only every so manyth act and keeps the rows; `--join` puts the parts together. For a long mission on a busy machine.
import { existsSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { COUNT, stall } from '../../content/missions/15-open-gym/herd.ts';
import { PIECE } from '../../src/shared/stage-set.ts';
import { tied } from '../../content/missions/02-toll-road/camp.ts';
import { body, difference, item, pose } from './compare.mjs';
import { DRAWN } from './moored.mjs';
import { fit } from './fit.mjs';
import { geometry, loadCars, scene, stageItem, support } from './scene.mjs';
import { bulky, FLOATS, SHAPES, surfaceOf, why } from './solid.mjs';
import { missionId, open, OVER, survey } from './survey.mjs';

/** Nobody comes near what is further from every walkable place than this, and a head or the roof of a car stays below the other. */
const FAR = 25,
  OVERHEAD = 2.6,
  /** So much of a box may stick out of a body that is there already. */
  PAD = 0.075,
  /** An animal is one rough box here and another one in the course (herd.ts of mission 15): with the ordinary rim forty-four horses stood there twice. */
  ANIMAL = 0.12;
const mm = (v) => Math.round(v * 1000) / 1000 || 0;

const fits = new Map();
/** Boxes of a model as it lies: only its turn on the ground is left out, because every turn has the same boxes. */
function boxesOf(note) {
  const hand = SHAPES[note.model],
    size = note.size ?? 1;
  // Blown over or on its side it is no longer that shape.
  if (hand?.boxes && (hand.sways || Math.abs(note.pitch ?? 0) + Math.abs(note.roll ?? 0) < 0.2))
    return hand.boxes.map((o) => ({
      ...o,
      at: o.at.map((v) => v * size),
      half: o.half.map((v) => v * size),
    }));
  const key = [note.model, mm(note.pitch ?? 0), mm(note.roll ?? 0), mm(size), note.height].join('/');
  if (!fits.has(key)) {
    const g = geometry(note);
    const all = g
      ? fit(g.position ?? g.attributes.position.array, g.index?.array ?? g.index, pose([0, 0, 0], 0, note.pitch, note.roll, size))
      : [];
    fits.set(key, hand?.keep ? all.filter((o) => hand.keep(o)) : all);
  }
  return fits.get(key);
}
/** In the world: [x, y, z, half, half, half, yaw, pitch?]. `y` is where the drawing really stands, on the ground or not. */
export function place(note, y = note.position[1]) {
  const c = Math.cos(note.yaw),
    s = Math.sin(note.yaw);
  return boxesOf(note).map(({ at: [x, up, z], half, yaw, pitch }) => {
    const b = [
      note.position[0] + x * c + z * s,
      y + up,
      note.position[2] + z * c - x * s,
      ...half,
      Math.atan2(Math.sin(yaw + note.yaw), Math.cos(yaw + note.yaw)),
    ];
    if (pitch) b.push(pitch);
    return b.map(mm);
  });
}
const v = new Vector3(),
  back = new Matrix4();
/** Is this box, but for a rim, inside one of these bodies? */
function inside(b, bodies, pad = PAD) {
  const m = pose([b[0], b[1], b[2]], b[6], b[7] ?? 0);
  return bodies.some((o) => {
    back.multiplyMatrices(o.inverse, m);
    for (let k = 0; k < 8; k++) {
      v.set(k & 1 ? b[3] : -b[3], k & 2 ? b[4] : -b[4], k & 4 ? b[5] : -b[5]).applyMatrix4(back);
      if (Math.abs(v.x) > o.half[0] + pad || Math.abs(v.y) > o.half[1] + pad || Math.abs(v.z) > o.half[2] + pad) return false;
    }
    return true;
  });
}
/** What is drawn without a note: horses that the score draws as animals, and what the city hangs on its panels. */
const others = (mission, act, world) => [...horses(mission, act), ...DRAWN.map((note) => ({ note, until: leaves(note, world) }))],
  MADE = new Set(['horse', ...DRAWN.map((n) => n.model)]);
/**
 * What hangs on a panel of the city goes with it. A piece of the course may take the panel along: in mission 5 the room that slides into the lake takes one
 * tour boat with it and pushes the other away. Their bodies stayed at the mooring, where nothing is drawn any more, and the room was carried through them.
 */
function leaves({ position }, world) {
  const { course } = world;
  return (course?.def.pieces ?? []).flatMap(({ id, from }, n) => {
    const base = from && world.panelBase(from.building);
    if (base === undefined) return [];
    // The drawing board gives the upper edge of a hull, the panel its middle.
    const on = course.taken[n].some((k) => {
      const [x, y, z] = world.boxes[base + k].panel.center;
      return Math.hypot(x - position[0], z - position[2]) < 0.05 && Math.abs(y - position[1]) < 0.5;
    });
    return on ? [PIECE + id] : [];
  });
}
function horses(mission, act) {
  const note = (key, position, yaw) => ({
    key,
    model: 'horse',
    position: [...position],
    yaw,
  });
  if (mission.startsWith('02-') && ['line', 'strip'].includes(act))
    return tied.map((h, k) => ({
      note: note('tied/' + k, h.position, h.yaw),
      until: [],
    }));
  if (mission.startsWith('15-') && !['officers', 'ridge', 'last', 'complete'].includes(act))
    return Array.from({ length: COUNT }, (_, k) => stall(k)).flatMap((h, k) =>
      h ? [{ note: note('herd/' + k, h.at, h.yaw), until: ['herd/go'] }] : [],
    );
  return [];
}

/** Rows of this mission as they come from the survey, with what is known only while its world is there: `y`, `covered`, `boxes`. */
export async function gather(id, only = () => true, change = (f) => f) {
  const o = await open(id, change),
    out = [];
  const solid = (n) => !why(n.model) && !String(n.key).startsWith('pickup') && geometryOf(n);
  // One act after the other, and nothing of it is kept: what is asked about an act holds on to the whole world of that act. All nine of mission 11 at once
  // were 4 GB, and the test died of it.
  for (const [index, act] of o.g.mission.acts.entries()) {
    if (!only(index)) continue;
    let s;
    const { rows } = survey(
      o,
      solid,
      (_, n, base, g) => (s = { ...seen(g), then: g.copy() }),
      (n) => n === index,
    );
    for (const h of others(id, act.id, o.g.world))
      rows.push({
        index,
        act: act.id,
        props: [],
        cars: false,
        moves: false,
        from: undefined,
        ...h,
      });
    // Its own act, and not the last one that was looked at: there the lake may have risen or a floor may be gone.
    o.g.restore(s.then);
    for (const r of rows) {
      const drawn = MADE.has(r.note.model) ? null : stageItem(r.note, o.g.world);
      if (drawn && !bulky(drawn.bounds)) continue;
      const y = drawn ? drawn.matrix.elements[13] : r.note.position[1],
        row = {
          act: r.act,
          index: r.index,
          key: r.note.key,
          model: r.note.model,
          until: r.until,
          ends: r.ends,
          with: r.with,
          from: r.from,
          props: r.props,
          y,
          ground: r.note.ground,
        };
      const low = drawn?.bounds.min.y ?? y,
        high = drawn?.bounds.max.y ?? y + 1.7;
      const [x, , z] = r.note.position;
      if (!s.near(x, z, low, high)) continue;
      row.at = r.note.position.map(mm);
      if (FLOATS.has(r.note.model) && s.water(x, z) > low + 0.4) {
        out.push({ ...row, why: 'floats' });
        continue;
      }
      // Never at rest, however long one waits.
      if (r.from?.after >= OVER) {
        out.push({ ...row, why: 'moves' });
        continue;
      }
      if (r.cars || r.moves) {
        const sways = SHAPES[r.note.model]?.sways;
        if (!sways || r.cars) {
          out.push({
            ...row,
            why: r.cars ? 'goes with a car or a person' : 'moves',
          });
          continue;
        }
      }
      const city = { items: drawn ? [drawn] : [], bodies: [] };
      support(o.g, city);
      // A door that is solid while its prop is active: `settle` of 06-home-court/solid.ts goes by the name, and so does this.
      const tied = r.props.filter((p) => p.id),
        doors = tied.filter((p) => p.active).flatMap((p) => s.door(p.id)),
        shut = s.bodies.filter((b) => !tied.some((p) => !p.active && b.key.startsWith(p.id + '/'))).concat(doors);
      // What a piece leaves behind is compared with where that piece has got to: some pieces are drawn by the score, and their body falls with them.
      if (r.from?.cue.startsWith(PIECE)) shut.push(...landed(o.g, r.from.cue.slice(PIECE.length)));
      // What is put on a moving piece has its body there, as a piece that rides along: the bales on the lift of mission 9. One that stays behind would hang in the shaft.
      else if (r.from) shut.push(...aboard(o.g));
      const bodies = drawn
        ? [...shut, ...city.bodies].filter((b) => b.bounds.clone().expandByScalar(0.1).intersectsBox(drawn.bounds))
        : shut.filter((b) => b.bounds.distanceToPoint(v.set(x, y + 1, z)) < 0.4);
      if (drawn && bodies.length && !SHAPES[r.note.model]?.own?.test(r.note.key) && !difference(drawn, bodies)) {
        out.push({ ...row, why: 'has a body' });
        continue;
      }
      const whole = place(r.note, y),
        boxes = whole.filter((b) => !inside(b, bodies, drawn ? PAD : ANIMAL));
      // Nothing in it is as long as a hand: a net of wire, a bunch of keys.
      if (!whole.length) continue;
      // Or there is so little left over beside that body that it is a handle or a rim.
      if (boxes.length < whole.length && boxes.reduce((sum, b) => sum + 8 * b[3] * b[4] * b[5], 0) < 0.012) {
        out.push({ ...row, why: 'has a body' });
        continue;
      }
      out.push({ ...row, boxes });
    }
  }
  return out;
}
/** The bodies of the pieces that ride on another one and are only there from some signal on. */
function aboard(g) {
  const c = g.world.course,
    riders = (c?.def.pieces ?? []).filter((p) => p.on !== undefined && p.late && !p.keys.length);
  return riders.flatMap((p) => landed(g, p.id).filter((b) => b.key.startsWith('course/' + p.id + '/')));
}
const falls = new WeakMap();
/** The bodies of the course long after this piece has begun to move. */
function landed(g, id) {
  const c = g.world.course,
    { state, now } = c;
  if (!falls.has(state)) falls.set(state, new Map());
  const all = falls.get(state);
  if (!all.has(id)) {
    const starts = [...state.starts];
    starts[c.piece(id)] = now;
    c.state = { ...state, starts };
    c.now = now + OVER * 30;
    try {
      all.set(id, scene(g, { notes: [], m: g.mission, age: () => -1, is: () => false }).bodies);
    } finally {
      c.state = state;
      c.now = now;
    }
  }
  return all.get(id);
}
function geometryOf(n) {
  try {
    return !!geometry(n);
  } catch {
    return false;
  }
}
/** The bodies of an act and its floors, kept after the world has gone on to the next one. */
function seen(g) {
  const s = scene(g, {
    notes: [],
    m: g.mission,
    age: () => -1,
    is: () => false,
  });
  const cells = new Map(),
    w = g.world;
  // The ground of every act and not only of this one: he may go back to where he was, and what stands there is still drawn.
  for (const i of new Set((g.land?.of ?? []).flatMap((o) => [...o]))) {
    const p = g.land.point(i),
      k = Math.floor(p[0] / 8) + '/' + Math.floor(p[2] / 8);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(p);
  }
  return {
    bodies: s.bodies,
    water: (x, z) => w.waterHeight(x, z),
    door: (id) =>
      (g.mission.structures ?? [])
        .filter((b) => b.name === id)
        .flatMap((b) =>
          b.panels.flatMap((p, i) =>
            [p, ...(p.furniture ?? [])].map((o, k) =>
              body(b.name + '/' + i + '/' + k, o.half, pose(o.center, o.yaw, o.pitch), { source: 'structure', id: b.id }),
            ),
          ),
        ),
    near(x, z, low, high) {
      const reach = Math.ceil(FAR / 8);
      let close = false;
      const ground = w.groundHeight(x, z, low + 0.7);
      for (let a = -reach; a <= reach; a++)
        for (let b = -reach; b <= reach; b++)
          for (const p of cells.get(Math.floor(x / 8) + a + '/' + (Math.floor(z / 8) + b)) ?? []) {
            const far = Math.hypot(p[0] - x, p[2] - z);
            if (far > FAR) continue;
            close = true;
            if (far < 6 && low < p[1] + OVERHEAD && high > p[1]) return true;
          }
      return close && low < ground + OVERHEAD && high > ground + 0.1;
    },
  };
}

/** Many rows become one thing: the same boxes in several acts, and under several conditions. */
export function join(rows) {
  const things = new Map();
  for (const r of rows) {
    if (!r.boxes) continue;
    const id = r.model + JSON.stringify(r.boxes);
    if (!things.has(id))
      things.set(id, {
        key: r.key,
        model: r.model,
        surface: surfaceOf(r.model),
        boxes: r.boxes,
        when: new Map(),
      });
    else if (r.key < things.get(id).key) things.get(id).key = r.key;
    const w = {};
    if (r.until.length) w.until = [...new Set(r.until)].sort();
    if (r.ends?.length) w.ends = [...new Set(r.ends)].sort();
    if (r.with?.length) w.with = [...new Set(r.with)].sort();
    if (r.from) w.from = [r.from.cue, Math.ceil(r.from.after * 30)];
    const on = r.props.filter((p) => p.id && p.active).map((p) => p.id),
      off = r.props.filter((p) => p.id && !p.active).map((p) => p.id),
      at = r.props.filter((p) => p.at).map((p) => [p.at, ...p.position.map(mm)]);
    if (on.length) w.on = [...new Set(on)].sort();
    if (off.length) w.off = [...new Set(off)].sort();
    if (at.length) w.at = at;
    const when = things.get(id).when,
      k = JSON.stringify(w);
    if (!when.has(k)) when.set(k, { acts: [], ...w });
    if (!when.get(k).acts.includes(r.index)) when.get(k).acts.push(r.index);
  }
  return {
    things: [...things.values()]
      .map((t) => ({
        ...t,
        // In one order, however the acts were shared out among those who surveyed them.
        when: [...t.when]
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([, w]) => ({
            ...w,
            acts: w.acts.sort((a, b) => a - b),
          })),
      }))
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.boxes[0][0] - b.boxes[0][0] || a.boxes[0][2] - b.boxes[0][2])),
  };
}
export const print = (set) => '{"things":[\n' + set.things.map((t) => JSON.stringify(t)).join(',\n') + '\n]}\n';

/** Differences between what the score draws today and what is written down, in words. */
export function differs(now, kept) {
  const id = (t) => JSON.stringify([t.model, t.surface, t.boxes, t.when]),
    out = [];
  for (const [a, b, says] of [
    [now, kept, 'is drawn and has no body'],
    [kept, now, 'has a body and is not drawn like that'],
  ]) {
    const there = new Set(b.things.map(id));
    for (const t of a.things) if (!there.has(id(t))) out.push(`${t.key} (${t.model}) at ${t.boxes[0].slice(0, 3)} ${says}`);
  }
  return out;
}

if (process.argv[1]?.endsWith('sets/build.mjs')) {
  const args = process.argv.slice(2),
    id = missionId(args.find((a) => /^\d\d$/.test(a))),
    number = id.slice(0, 2),
    part = args
      .find((a) => a.startsWith('--part='))
      ?.slice(7)
      .split('/')
      .map(Number);
  const root = 'reports/sets/rows';
  mkdirSync(root, { recursive: true });
  let rows = [];
  if (args.includes('--join'))
    for (let k = 0; existsSync(`${root}/${number}-${k}.json`); k++) rows.push(...JSON.parse(readFileSync(`${root}/${number}-${k}.json`)));
  else {
    await loadCars();
    rows = await gather(id, part ? (i) => i % part[1] === part[0] : () => true);
    // Another time there were more parts.
    if (part) for (let k = part[1]; existsSync(`${root}/${number}-${k}.json`); k++) rmSync(`${root}/${number}-${k}.json`);
    if (part) writeFileSync(`${root}/${number}-${part[0]}.json`, JSON.stringify(rows));
  }
  const set = join(rows);
  const count = {};
  for (const r of rows) ((count[r.why ?? 'gets one'] ??= {})[r.model] ??= new Set()).add(r.key);
  for (const [w, models] of Object.entries(count))
    console.log(
      number,
      w + ':',
      Object.entries(models)
        .map(([m, keys]) => m + ' ' + keys.size)
        .sort()
        .join(', '),
    );
  console.log(
    number,
    set.things.length,
    'things',
    set.things.reduce((n, t) => n + t.boxes.length, 0),
    'boxes',
  );
  if (!part && !args.includes('--dry')) writeFileSync(`content/missions/${id}/set.json`, print(set));
  process.exit(0);
}
