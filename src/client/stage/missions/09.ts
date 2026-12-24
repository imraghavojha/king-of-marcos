import { Course, toWorld, type Block, type Pose } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { NET, RAILS, RAMP, cornerOf, TO, WINDOWS, areas, course, inTower, levels, nets, spot } from '../../../../content/missions/09-top-down/places.ts';
import { SCENES } from '../film/index.ts';
import { above, down, tell } from '../film/scenes/top-down.ts';
import { clamp, face, type Frame, type Score } from '../score.ts';
import { floors, openings } from './09-floors.ts';

// The two scenes of this mission: { signal: 'film/roof' } and { signal: 'film/down' }.
Object.assign(SCENES, { roof: above, down });

export const topDown: Score = (f) => {
  tell(f.has('guard/found'));
  if (f.has('kellam/fall/6') || f.is('complete')) return after(f);
  roof(f);
  cloths(f);
  floors(f);
  pieces(f);
  climbing(f);
  guard(f);
  road(f);
  sling(f);
  dust(f);
};

// ---- Roof
function roof(f: Frame) {
  if (!f.s.players.some((p) => p.position[1] > levels[9])) return;
  // The railing goes with the corner it stands on.
  RAILS.forEach((r, i) => { const c = cornerOf(r); if (!f.has('kellam/fall/' + (c < 0 ? 2 : c))) f.put('rail' + i, 'rail', spot(12, r[0], r[1]), { yaw: TO.engines + r[2], far: 45 }); });
  // The one red thing up here, and what the first stone is for.
  if (!f.has('stone/hit')) f.put('standard', 'flag', areas.corner.center, { size: 2.4, yaw: TO.hill + 0.12 * Math.sin(f.t * 2.1), roll: 0.05 * Math.sin(7 * f.t), pitch: 0.03 * Math.sin(5 * f.t) });
  // Somebody has run a radio off a car battery, on a crate, and left the lamp on.
  const at = areas.radio.center, live = f.active('radio'), call = f.has('radio/calls') ? f.age('radio/calls') : 99;
  f.put('radioCrate', 'crate', at, { yaw: 0.6, size: 1.25 });
  f.put('radioPower', 'battery', f.at(at, 0.62, 0, 0.1), { yaw: 0.9 });
  f.put('radioBody', 'battery', f.at(at, 0, 0.62), { yaw: 0.6, size: 1.15 });
  f.put('radioMast', 'broom', f.at(at, 0.1, 0.9), { size: 0.5 });
  // It speaks: the light on it goes with the words.
  const speaks = live && call % 8 < 3.4 && Math.sin(f.t * 17) + Math.sin(f.t * 7.3) > -0.3;
  if (live || f.recent('radio/on', 8)) f.put('radioLed', 'led', f.at(at, -0.1, 0.78, 0.14, 0.6), { yaw: 0.6, size: speaks ? 1.6 : 0.8 });
  f.lamp('radioLamp', f.at(at, -0.3, 0.62, 0.12), true, 150);
  if (live) f.light('radioGlow', f.at(at, 0, 1.3, 0.4), 260 + (speaks ? 160 : 0), 7, 0xffb868);
}

// ---- Red cloth
function cloths(f: Frame) {
  for (const id of ['roll0', 'roll1', 'roll2']) {
    if (!f.active(id)) continue;
    for (const k of [0, 1, 2]) f.put(id + '/' + k, 'spool', f.at(id, k * 0.34 - 0.34, 0.06, 0.05 * k), { size: 1.5, yaw: 0.2 * k });
  }
  // On the shoulder and over the back of whoever has one, so that the other three can see who.
  for (const p of f.s.players) {
    const on = f.has('cloth/on/' + p.id) ? f.age('cloth/on/' + p.id) : Infinity, off = f.has('cloth/off/' + p.id) ? f.age('cloth/off/' + p.id) : Infinity;
    if (on >= off || on === Infinity || p.health <= 0) continue;
    f.put('carried/' + p.id, 'spool', p.position, { carrier: p.id, size: 1.7 });
    f.put('trail/' + p.id, 'curtain', f.at(p.position, -0.2, 0.98 + 0.03 * Math.sin(f.t * 9), 0.26, p.yaw), { yaw: p.yaw, size: 0.075, pitch: 0.12 + 0.02 * Math.hypot(p.velocity[0], p.velocity[2]) });
  }
  const hung: Vec3[] = [];
  WINDOWS.forEach((w, i) => {
    const cue = 'cloth/window/' + i;
    if (!f.has(cue)) return;
    hung.push(w.at);
    if (f.has('kellam/fall/' + (w.level === 6 ? 5 : 6))) return;
    // It falls open, and then the wind has it.
    const t = f.age(cue), open = clamp(t / 0.7), front = w.side === 'front', yaw = front ? TO.engines : TO.hill, size = 0.34;
    f.put('far/' + cue, 'curtain', spot(w.level, front ? w.x : 11.15, front ? 12.35 : w.y, 0.7 - 1.15 * open), { yaw, size: size * (0.35 + 0.65 * open), pitch: 0.1 + 0.06 * Math.sin(f.t * 3.1 + i) + 0.5 * (1 - open), roll: 0.03 * Math.sin(f.t * 2.3 + i), far: 230 });
    if (t < 9) f.light('red/' + i, spot(w.level, front ? w.x : 9.2, front ? 10.4 : w.y, 1.6), 260, 6, 0xff3a22);
  });
  openings(hung);
}

// ---- The big pieces, wherever they are at this tick: the floor that tips, its edge, the strip between the stairs, the rubble
const ground = new Course(course);
/** Yaw, pitch and roll of a rotation, column by column, in the order the stage turns things. */
const angles = (r: number[]) => ({ yaw: Math.atan2(r[6], r[8]), pitch: Math.asin(-clampOne(r[7])), roll: Math.atan2(r[1], r[4]) });
const clampOne = (v: number) => Math.max(-1, Math.min(1, v));
const times = (a: number[], b: number[]) => [0, 3, 6].flatMap((j) => [0, 1, 2].map((i) => a[i] * b[j] + a[i + 3] * b[j + 1] + a[i + 6] * b[j + 2]));
const turned = (yaw: number, pitch: number) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch); return [a, 0, -b, b * d, c, a * d, b * c, -d, a * c]; };
/** A slab of concrete out of the one flat piece of it the stage has: 1.42 by 1.07, laid side by side. */
function slab(f: Frame, key: string, pose: Pose, b: Block, big = 2.6, far?: number, model: 'plaster' | 'ridgeDeck' = 'plaster') {
  const [W, D, thick] = model === 'plaster' ? [1.42, 1.07, 0.026] : [2, 1.86, 0.08], face = model === 'plaster' ? turned(0, -Math.PI / 2) : turned(0, 0);
  const lie = turned(b.yaw ?? 0, b.pitch ?? 0), flat = angles(times(times(pose.r, lie), face)), [w, h, d] = b.half;
  const size = Math.min(big, (2 * d) / D, (2 * w) / W), nx = Math.ceil((2 * w - 0.02) / (W * size)), nz = Math.ceil((2 * d - 0.02) / (D * size));
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const x = nx > 1 ? (w - (W / 2) * size) * ((2 * i) / (nx - 1) - 1) : 0, z = nz > 1 ? (d - (D / 2) * size) * ((2 * k) / (nz - 1) - 1) : 0;
      // The top of it is where feet are. Neighbours differ by a hair, or they flicker where they overlap.
      const local = toWorld({ r: lie, p: b.at }, [x, h - thick * size - 0.004 * ((i + k) % 2), z]);
      f.put(`${key}/${i}/${k}`, model, toWorld(pose, local), { ...flat, size, far });
    }
}
function pieces(f: Frame) {
  if (!f.s.course) return;
  ground.state = f.s.course;
  ground.now = f.s.tick;
  const gone = f.s.course.gone, [eight, rim, sill, heap, ramp] = ['eight', 'rim', 'sill', 'heap', 'ramp'].map((id) => ground.piece(id));
  const started = f.s.course.starts[eight] > 0 && f.s.tick > f.s.course.starts[eight], here = (i: number) => !gone.includes(i);
  if (started && here(eight)) {
    slab(f, 'far/eight', ground.pose(eight), course.pieces![eight].blocks[0]);
    if (here(rim)) for (const s of [-1, 1]) slab(f, 'rim' + s, edge(ground.pose(rim)), { at: [0, 0, 0], half: [9.75, 0.14 * Math.sign(s) + 0.02, 0.42] }, 0.785);
    if (here(sill)) slab(f, 'sill', ground.pose(sill), course.pieces![sill].blocks[0]);
  }
  if (here(eight) && f.s.players.some((p) => Math.abs(p.position[1] - levels[7]) < 9)) {
    const pose = ground.pose(eight), { loose = [] } = course.pieces![eight];
    ground.loose(eight).forEach((s, k) => {
      const l = loose[k], late = s.off ? (f.s.tick - s.off) / 30 : 0;
      if (late > 2) return;
      const at = toWorld(pose, s.at), v = toWorld({ r: pose.r, p: [0, 0, 0] }, [s.vx, 0, s.vz]), turn = angles(times(pose.r, turned((l.yaw ?? 0) + 0.12 * Math.hypot(s.vx, s.vz), 0)));
      const p: Vec3 = [at[0] + v[0] * late, at[1] + v[1] * late - 4.9 * late * late, at[2] + v[2] * late];
      f.put('loose/' + k, l.model === 'desk' ? 'table' : 'chair', p, { ...turn, pitch: turn.pitch - 2.4 * late, size: l.model === 'desk' ? 1.25 : 1 });
      if (l.model === 'desk' && !late) f.put('loose/' + k + '/top', k % 2 ? 'phone' : 'parcel', toWorld(pose, [s.at[0] + 0.3, s.at[1] + 1, s.at[2]]), turn);
    });
  }
  if (f.s.players.some((p) => p.position[1] < levels[2])) {
    slab(f, 'ramp', ground.pose(ramp), course.pieces![ramp].blocks[0], 1.2, 60, 'ridgeDeck');
    f.lamp('rampLamp', spot(1, RAMP.x - 3.6, RAMP.y - 1.7, 0.02), true, 260);
    for (let i = 0; i < 5; i++) f.put('timber' + i, 'pole', spot(1, 29.6 + 0.12 * i, RAMP.y + 1.9, 0.1 + 0.1 * (i % 2)), { yaw: TO.hill, pitch: -Math.PI / 2, size: 1, far: 40 });
  }
  // What is left of the canopy. It can be climbed.
  if (f.s.course.starts[heap] > 0 && f.s.tick > f.s.course.starts[heap]) {
    const pose = ground.pose(heap);
    course.pieces![heap].blocks.forEach((b, k) => slab(f, 'far/heap' + k, pose, b, 2.2, 230));
    f.put('far/heapScree', 'scree', spot(1, -3.3, 32.9, -1.5), { size: 0.66, far: 230 });
    for (let i = 0; i < 8; i++) f.put('heapRock' + i, 'rock', spot(1, -10.5 + 2.1 * i, 28.6 + ((i * 3.3) % 8), -1.15 + 0.2 * Math.sin(i * 5)), { size: 1.6 + 0.5 * Math.sin(i * 3), yaw: i, far: 150 });
  }
}
/** The parapet on the edge of the floor, as a slab that stands. */
const edge = ({ r, p }: Pose): Pose => ({ r: times(r, turned(0, Math.PI / 2)), p: toWorld({ r, p }, [0, 0.4, -10.94]) });

// ---- The nets on the west corner
function climbing(f: Frame) {
  for (const { id, level, y } of nets) {
    const cut = f.s.course?.shut.includes(id), late = cut && f.has('cloth/nets') ? f.age('cloth/nets') - 5 : 0;
    if (cut && (late < 0 || late > 2.6 || !f.has('cloth/nets'))) continue;
    const foot = levels[2], top = levels[level - 1] + 1.9, n = Math.ceil((top - foot) / 8), size = (top - foot) / n / 8;
    for (let k = 0; k < n; k++) {
      // Rope, two nets wide, and it gives in the wind.
      const at = spot(3, NET - 0.34, y, (k + 0.5) * 8 * size - 4.9 * late * late);
      if (at[1] < foot - 3) continue;
      for (const s of [0, 1]) f.put(`far/${id}/${k}/${s}`, 'mesh', f.at(at, (s - 0.5) * 1.5 * size + 0.75 * size, 0, 0.02 * Math.sin(f.t * 1.7 + k), TO.hill), { yaw: TO.hill, roll: Math.PI / 2 + 0.4 * late, size, pitch: 0.012 * Math.sin(f.t * 1.4 + k), far: 200 });
    }
    // Hooks over the sill, and a plank to step in on.
    if (!cut) f.put(id + '/sill', 'plank', spot(level, 10.4, y, 0.02), { yaw: TO.engines + Math.PI, size: 0.8 });
  }
}

// ---- The night guard
function guard(f: Frame) {
  const n = f.notes.find((q) => q.key === 'person:guard');
  if (!n) return;
  // Under this name his lines come out of him.
  n.key = 'guard';
  n.role = 'owner';
  const near = f.s.players.map((p) => p.position).sort((a, b) => Math.hypot(a[0] - n.position[0], a[2] - n.position[2]) - Math.hypot(b[0] - n.position[0], b[2] - n.position[2]))[0];
  if (!f.has('guard/found')) {
    // By torchlight, with a wrench against the pipe: three, and three.
    const post = areas.nineEast.center, k = f.has('nine/knock') ? f.age('nine/knock') : 9, beat = k < 1.1 ? k % 0.36 : k < 2.4 && k > 1.3 ? (k - 1.3) % 0.36 : 9, hit = Math.exp(-beat * 9);
    if (Math.hypot(n.position[0] - post[0], n.position[2] - post[2]) > 2.5) return;
    const pipe = f.at(n.position, 0.42, 0, -0.42, n.yaw);
    n.pose = 'wait';
    n.rightHand = f.at(n.position, 0.3, 1.24, -0.32 - 0.12 * hit, n.yaw);
    f.put('pipe', 'pole', pipe, { size: 1.02 });
    f.put('wrench', 'staff', f.at(n.position, 0.34, 1.26, -0.34 - 0.12 * hit, n.yaw), { yaw: n.yaw + Math.PI / 2, size: 0.18 });
    // How he has lived since December 30.
    f.put('guardBed', 'litter', f.at(n.position, -1.3, 0.1, 0.5, n.yaw), { yaw: n.yaw });
    f.put('guardFlask', 'flask', f.at(n.position, -0.7, 0, -0.3, n.yaw));
    f.put('guardBag', 'bag', f.at(n.position, -1.2, 0, 1.6, n.yaw), { yaw: 0.6 });
    f.lamp('guardLamp', f.at(n.position, -0.72, 0.02, 0.1, n.yaw), true, 240);
    return;
  }
  // The last of the coffee goes into the lid, and the lid goes to whoever stands next to him.
  const t = f.has('guard/thermos') ? f.age('guard/thermos') : -1;
  if (t < 0 || t > 5.4 || !near) return;
  const yaw = face(n.position, near), pour = clamp((t - 0.5) / 0.7) - clamp((t - 2.4) / 0.6), offer = clamp((t - 2.9) / 0.7) - clamp((t - 4.6) / 0.6);
  n.yaw = yaw;
  const at = (x: number, y: number, z: number) => f.at(n.position, x, y, z, yaw), roll = -1.64 * pour;
  const bottle = at(-0.26 - 0.087 * pour, 1.14 + 0.172 * pour - 0.2 * offer, -0.384), lid = at(0.18 - 0.209 * pour, 1.106 + 0.1 * offer, -0.384 - 0.2 * offer);
  n.pose = 'read';
  n.leftHand = f.at(bottle, -0.06 * Math.sin(roll), 0.06 * Math.cos(roll), 0.035, yaw);
  n.rightHand = f.at(lid, 0.053, 0.051, 0.021, yaw);
  f.put('flask', 'flask', bottle, { yaw, roll });
  f.put('lid', 'cup', lid, { yaw });
  if (pour > 0.97) f.put('stream', 'stream', f.at(bottle, 0.316, -0.02, 0, yaw), { yaw });
  f.light('guardLight', at(0.3, 1.8, -0.7), 150, 4, 0xffd69a);
}

// ---- The van on the hill road, with its lights on: what everybody walks towards
function road(f: Frame) {
  const van = f.s.vehicles.find((v) => v.kind === 'suburban' && Math.hypot(v.position[0] - areas.van.center[0], v.position[2] - areas.van.center[2]) < 30);
  if (!van || !f.is('out')) return;
  const [x, y, z, w] = van.rotation, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x)), on = f.recent('van/horn', 0.5) ? 0.25 : 1;
  for (const s of [-1, 1]) {
    f.put('far/beam' + s, 'headlamp', f.at(van.position, 0.72 * s, 0.05, -2.62, yaw), { size: 1.7 * on, far: 260 });
    f.light('far/head' + s, f.at(van.position, 0.72 * s, 0.1, -3.6, yaw), 2600 * on, 16, 0xffe6b8, 240);
  }
}

// ---- The engine on the hill
function sling(f: Frame) {
  if (f.recent('sling/cut', 2)) {
    const t = clamp(f.age('sling/cut') / 1.4);
    f.put('loose', 'rope', f.at('engineHill', 0, 3.9 * (1 - t * t)), { roll: 1.55 * t, size: 1.86, far: 200 });
  }
  if (!f.active('sling')) return;
  f.put('sling', 'rope', f.at('sling', 0, 0.56), { size: 2.3, roll: 0.35, far: 200 });
  f.put('rag', 'band', f.at('sling', 0, 2.1), { size: 1.47, far: 200 });
  f.light('slingLight', f.at('sling', 0, 2.6), 1250, 5, 0xffba72, 200);
}

// ---- What every blow shakes loose
function dust(f: Frame) {
  const first = f.s.players[0]?.position;
  if (!first) return;
  const [x, y] = inTower(first[0], first[2]), inside = Math.abs(x + 3) < 14 && Math.abs(y + 2) < 14 && first[1] < levels[10] + 2;
  if (inside && (f.recent('stone/hit', 2) || f.recent('lobby/pillars', 2) || f.recent('eight/groan', 3))) f.put('powder', 'dust', f.at(first, 0, 2.4 - (f.t % 1.2) * 2, -1.21), { yaw: f.t });
  // A stone beside you costs nothing: a window wall, wind, and every paper in the room.
  if (f.recent('stone/beside', 5))
    for (let i = 0; i < 18; i++) {
      const t = clamp((f.age('stone/beside') - 0.08 * (i % 6)) / 4), a = i * 2.4;
      f.put('gust' + i, 'leaf', f.at(first, Math.sin(a) * (1 + 3 * t), 0.4 + 1.9 * Math.sin(t * 3.1) * (0.5 + 0.5 * Math.cos(a * 3)), Math.cos(a) * (1 + 3 * t) + 2 * t), { pitch: f.t * 5 + i, roll: f.t * 4, yaw: a });
    }
}

// ---- After it
function after(f: Frame) {
  // Separate low mounds leave the walk out and the camera unobstructed.
  for (const [i, p] of (['lobbyStair', 'screen', 'counter', 'canopy'] as const).entries()) f.put('far/mound' + i, 'scree', f.at(p, 0, i === 3 ? -0.93 : -0.27), { yaw: 1.78 * i, size: i === 3 ? 0.48 : 1.12, far: 230 });
  for (let i = 0; i < 14; i++) {
    const t = (i * 0.68 + f.t) % 9;
    f.put('sheet' + i, 'leaf', f.at('canopy', Math.sin(i * 41) * 14 + t * 0.61, 14 - t * 1.53, Math.cos(i * 87) * 8 + t * 1.8), { pitch: t * 2 + i, roll: t, yaw: i });
  }
}
