import type { Vec3 } from '../../../shared/types.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import { HALF, LAMPS, LENA, NET, RAILS, RAMP, cornerOf, TO, WINDOWS, areas, course, inTower, levels, nets, spot } from '../../../../content/missions/09-top-down/places.ts';
import { tell } from '../film/scenes/top-down.ts';
import { clamp, face, mix, type Frame, type Note, type Score } from '../score.ts';
import { along, embrace, since } from '../meet.ts';
import { gestured, inHand, MORE } from '../gestures.ts';
import { floors, openings } from './09-floors.ts';
import { free, life } from './09-life.ts';
import { lampOf, ways } from './09-ways.ts';

/** The pieces as they are at this tick, for things that hang on them. */
const tipping = new Course(course);
export const topDown: Score = (f) => {
  tell(f.has('guard/found'));
  if (f.has('kellam/fall/6') || f.is('complete')) { siblings(f); return after(f); }
  roof(f);
  cloths(f);
  floors(f);
  pieces(f);
  lean(f);
  climbing(f);
  guard(f);
  road(f);
  sling(f);
  dust(f);
  life(f);
  ways(f);
  stayed(f);
  siblings(f);
};

// ---- People who were still at work when the tower was taken, on nine, before anything leans. Drawing only, tools/characters/people.
function stayed(f: Frame) {
  if (!f.is('knocking', 'door', 'down') || !f.s.players.some((p) => Math.abs(p.position[1] - levels[8]) < 5)) return;
  // Two at the window towards the engines. One films what comes, the other has stopped believing it.
  f.actor('stayed/films', 'student', spot(9, 1, 11), 'film', TO.engines);
  f.actor('stayed/sees', 'office', spot(9, 2.1, 10.9), 'mouth', TO.engines + 0.25);
  // And one who will not go without the suitcase, and does not get it as far as the stairs.
  f.actor('stayed/case', 'elder', spot(9, 5.6, 4.2), 'case', TO.hill);
}

// ---- Lena at the van, and her brother, who has lived on nine for two days. Drawing only, tools/characters/people.
/** Where he was before the act begins: from then on the simulation has both of them in the van. */
let him: { t: number; at: Vec3 } | null = null;
function siblings(f: Frame) {
  const she = f.notes.find((n) => n.key === 'person:sister'), he = f.notes.find((n) => n.key === 'guard' || n.key === 'person:guard');
  if (him && him.t > f.t) him = null;
  if (f.is('last')) stood.clear();
  if (she && !f.is('drive')) she.ground = true;
  if (!f.is('last', 'drive', 'out', 'look', 'complete') || !she) return;
  const van = f.s.vehicles.find((v) => v.kind === 'suburban');
  if (van) tail(f, van);
  if (!f.is('drive')) {
    if (he) him = { t: f.t, at: [...he.position] };
    // She does not take her eyes off the place where they will put their man down.
    if (f.is('last') && she.pose === 'wait') { she.pose = 'mouth'; she.yaw = face(she.position, areas.litter.center as Vec3); }
    if (van && !f.is('last')) for (const n of [she, he]) if (n && Math.hypot(n.position[0] - van.position[0], n.position[2] - van.position[2]) < 1.2) rides(f, n, van, n === she);
    return;
  }
  if (!van) return;
  const home = LENA, off = f.has('drive/off'), near = he && him && Math.hypot(him.at[0] - home[0], him.at[2] - home[2]) < 14 ? him.at : null;
  // Somebody is at the wheel, or somebody has come in later: both of them sit.
  const t = since(f, 'siblings', f.elapsed < 1.5);
  if (off || t < 0) {
    jumpsIn(f, she, van, true);
    // Once he gets out, to somebody who kneels beside it, and in again.
    // The same line as in drive.ts of the mission: past the door he stands in the road. Measured across the van, for at speed its picture is a little ahead of him.
    const yaw = heading(van), dx = he ? he.position[0] - van.position[0] : 9, dz = he ? he.position[2] - van.position[2] : 9, over = dx * Math.cos(yaw) - dz * Math.sin(yaw), across = Math.abs(over);
    const visiting = f.has('drive/found') && (!f.has('drive/touched') || f.recent('drive/touched', 3));
    if (he && visiting && across > 0.5 && across < 1.65) f.holdDoor?.(van.id, over > 0 ? 'doorRR' : 'doorRL');
    if (he && !visiting && near && stood.has(false)) {
      // The greeting may still be on screen when a friend takes the
      // wheel. Rejoin his actual run round the van before taking the
      // seat. A fixed boarding timer used to put him back on the road.
      const was = stood.get(false)!;
      if (across < 1.05 && Math.hypot(dx, dz) < 1.4) rides(f, he, van, false);
      const to = he.position, d = Math.hypot(...to.map((v, i) => v - was.at[i]));
      const step = Math.max(0, f.t - was.t) * 5.5;
      if (d > step) {
        he.position = mix(was.at, to, step / d);
        he.yaw = face(was.at, to);
        he.pose = across < 1.4 && Math.hypot(dx, dz) < 2 ? 'hide' : 'run';
      }
      if (across < 1.65 && Math.hypot(dx, dz) < 2 && he.pose !== 'sit') f.holdDoor?.(van.id, 'doorRL');
      if (he.pose === 'sit') stood.delete(false);
      else stood.set(false, { t: f.t, at: [...he.position] });
    } else if (he && across < 1.05 && Math.hypot(dx, dz) < 3) {
      jumpsIn(f, he, van, false);
      // On his way to a door he slides along the seat, and from its edge his feet go down to the street.
      if (visiting && he.pose === 'sit' && Math.abs(over + 0.45) > 0.06) he.position = f.at(van.position, over, 0.47 * (1 - clamp((across - 0.65) / 0.4)), dx * Math.sin(yaw) + dz * Math.cos(yaw), yaw);
    }
    else if (he) for (const n of f.notes) if (n.key === 'person:last') he.yaw = face(he.position, n.position);
    // A seat is measured from the van. On the sloping road beside the
    // door, match the ground under each person's feet instead.
    for (const n of [she, he]) if (n && (n.pose === 'walk' || n.pose === 'run' || n.pose === 'wait')) n.ground = true;
    return;
  }
  she.position = [...home];
  she.ground = true;
  if (he && near) he.ground = true;
  greets(f, she, he, van, t, near);
  for (const n of [she, he]) if (n) stood.set(n === she, { t: f.t, at: [...n.position] });
}
/** Where the fists of somebody who draws at a cloak are, before his feet (`drag` in tools/characters/army/gestures.py), and where `cloakCorner` ends. */
const FISTS: Vec3 = [0, 0.53, -0.46], CORNER: Vec3 = [-0.43, 0.02, 0.76];
/** Lena has the back open as soon as somebody comes with their man, and it stays open at the carts. It shuts behind him once he lies in it. */
function tail(f: Frame, van: Van) {
  const patient = f.notes.find((n) => n.key === 'person:last');
  if (!patient) return;
  const yaw = heading(van), dx = patient.position[0] - van.position[0], dz = patient.position[2] - van.position[2], z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  if (f.has('drive/home') || (Math.hypot(dx, dz) < 13 && z > 2)) f.holdDoor?.(van.id, 'tailgate');
  if (!f.has('last/home') && !f.has('drive/home') && !f.is('drive')) return;
  // He cannot walk. On his back over the edge of the boot, feet first, and there he stays until his brother has his head in his hands.
  patient.ground = false;
  // He belongs to it. Else he counts as somebody who stands where a car is, and lies on the road beside the back wheel all the way down.
  patient.dismount = van.id;
  patient.pose = 'wait';
  patient.pitch = 1.5;
  patient.yaw = yaw;
  const at = patient.position;
  patient.position = f.at(at, 0, 0.1, -0.87, yaw);
  // One of theirs: on his cloak, in the green of his house, and the helmet he had on beside his head. Seen from the moment he lies.
  if (f.is('last') || z > 2.2) return;
  f.put('last/cloak', 'laidCloak', f.at(at, 0, 0.02, 0, yaw), { yaw });
  // He pulls at the cloth, and not at the chest that else belongs to somebody who bends like that.
  const men = f.s.soldiers;
  let fists: Vec3 | null = null;
  for (let i = 0; i < men.count; i++) if (gestured(men, i) === MORE.drag && Math.hypot(men.x[i] - van.position[0], men.z[i] - van.position[2]) < 8) {
    inHand.bare.add(men.id[i]);
    fists = f.at([men.x[i], men.y[i], men.z[i]], ...FISTS, men.yaw[i]);
  }
  // One corner of it in both hands of the man who draws him out. He has picked it up in a moment. It is as long as the way from the edge to his fists, wherever he stands just now.
  if (!fists || !f.has('last/held') || f.has('last/loose')) return;
  const edge = f.at(at, -0.15, 0.033, 1.1, yaw), [x, y, far] = [fists[0] - edge[0], fists[1] - edge[1], fists[2] - edge[2]], wide = Math.hypot(x, far);
  const taken = Math.min(1, 0.45 + f.age('last/held') / 0.35);
  f.put('last/corner', 'cloakCorner', edge, { yaw: Math.atan2(x, far) - Math.atan2(CORNER[0], CORNER[2]), pitch: Math.atan2(CORNER[1], Math.hypot(CORNER[0], CORNER[2])) - Math.atan2(y, wide), size: (taken * Math.hypot(wide, y)) / Math.hypot(...CORNER) });
}
/** They have found each other, and then they get in. */
function greets(f: Frame, she: Note, he: Note | undefined, van: Van, t: number, near: Vec3 | null) {
  let left = t - 2.2, from = LENA;
  if (he && near) {
    he.position = [...near];
    const far = Math.hypot(near[0] - from[0], near[2] - from[2]);
    left = embrace(f, 'siblings/hug', she, he, Math.max(2, 4.2 - far / 3), Math.min(1.7, Math.max(1.4, far / 4)));
    if (left <= 0) return;
    from = [...she.position];
  } else if (he && Math.hypot(he.position[0] - van.position[0], he.position[2] - van.position[2]) < 1.35) rides(f, he, van, false);
  if (left <= 0) { she.pose = 'mouth'; she.yaw = face(from, areas.litter.center as Vec3); return; }
  aboard(f, she, van, from, 1.6 * left, true);
  if (he && near) aboard(f, he, van, [...he.position], 1.6 * left, false);
}
/** Where the two of them were drawn last while they were not in it yet, and when. */
const stood = new Map<boolean, { t: number; at: Vec3 }>();
/** Whoever starts the engine at once does not wait for them. Then they are in with a few quick steps, and not from one picture to the next. */
function jumpsIn(f: Frame, n: Note, van: Van, front: boolean) {
  rides(f, n, van, front);
  const was = stood.get(front), k = was ? (f.t - was.t) / 0.8 : 1;
  if (!was || k < 0 || k >= 1) return void stood.delete(front);
  const to = n.position;
  if (Math.hypot(was.at[0] - to[0], was.at[2] - to[2]) < 0.4) return;
  f.holdDoor?.(van.id, front ? 'doorFR' : 'doorRL');
  n.position = mix(was.at, to, k);
  const atSeat = Math.hypot(n.position[0] - to[0], n.position[2] - to[2]) < 0.7;
  n.pose = atSeat ? 'sit' : 'walk';
  n.ground = !atSeat;
  n.yaw = face(was.at, to);
}
type Van = Frame['s']['vehicles'][number];
const heading = ({ rotation: [x, y, z, w] }: Van) => Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
/** Beside the wheel, or behind it. */
function rides(f: Frame, n: Note, van: Van, front: boolean) {
  n.ground = false;
  // Of this van, or its own side pushes whoever sits in it out again: Lena sat on nothing beside the bonnet.
  n.dismount = van.id;
  n.yaw = heading(van);
  n.position = f.at(van.position, front ? 0.44 : -0.44, 0.47, front ? -0.08 : 0.86, n.yaw);
  n.pose = 'sit';
}
// Go around the nearer end. From the litter they start at the tailgate,
// so a straight line to the bonnet cuts right through the back seats.
function aboard(f: Frame, n: Note, van: Van, from: Vec3, metres: number, front: boolean) {
  const yaw = heading(van), at = (x: number, z: number) => f.at(van.position, x, 0, z, yaw);
  const dx = from[0] - van.position[0], dz = from[2] - van.position[2];
  const x = dx * Math.cos(yaw) - dz * Math.sin(yaw), z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  const side = front ? 1 : -1, end = z < 0 ? -3.3 : 3.3, door = at(1.5 * side, front ? -0.08 : 0.86);
  const way = [from];
  if (x * side < 1.2) {
    if (x * side < -1.2 && Math.abs(z) < 3.3) way.push(at(-1.5 * side, end));
    way.push(at(1.5 * side, end));
  }
  way.push(door);
  const step = along(way, metres);
  let atDoor = metres;
  for (let i = 1; i < way.length; i++) atDoor -= Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]);
  if (atDoor > -0.75 && atDoor < 1.2) f.holdDoor?.(van.id, front ? 'doorFR' : 'doorRL');
  if (step.end) {
    rides(f, n, van, front);
    const k = clamp(atDoor / 1.1);
    n.position = mix(door, n.position, k);
    if (k < 0.65) n.pose = 'hide';
    return;
  }
  n.dismount = van.id;
  n.position = step.at;
  n.yaw = step.yaw;
  n.pose = 'walk';
}

// ---- Roof
function roof(f: Frame) {
  if (!f.s.players.some((p) => p.position[1] > levels[9])) return;
  // The railing goes with the corner it stands on.
  RAILS.forEach((r, i) => { const c = cornerOf(r); if (!f.has('kellam/fall/' + (c < 0 ? 2 : c))) f.put('rail' + i, 'rail', spot(12, r[0], r[1]), { yaw: TO.engines + r[2], far: 45 }); });
  // The one red thing up here, and what the first stone is for.
  if (!f.has('stone/hit')) f.put('standard', 'flag', areas.corner.center, { size: 2.4, yaw: TO.hill + 0.12 * Math.sin(f.t * 2.1), roll: 0.05 * Math.sin(7 * f.t), pitch: 0.03 * Math.sin(5 * f.t) });
  // Somebody has run a radio off a car battery, on a crate, and left the lamp on.
  const at = areas.radio.center, live = f.active('radio') || f.active('answer'), call = f.has('radio/calls') ? f.age('radio/calls') : 99;
  // It stands in the corner and looks out of it.
  const looks = -0.75, post = f.at(at, 0.22, 0, -0.22), taken = f.recent('radio/on', 1.4) || f.recent('radio/answer', 1.4);
  f.put('radioBody', 'radioPost', post, { yaw: looks });
  f.put('radioHand', 'radioHandset', f.at(post, -0.3, taken ? 0.75 : 0.615, taken ? -0.2 : -0.1, looks), { yaw: looks + 0.5, roll: taken ? 0.8 : 0 });
  // It speaks: the light on it goes with the words.
  // After raising the aerial somebody must come back to answer.
  // Keep the handset lit until they do, even after a late join.
  const speaks = live && (f.active('answer') || call % 8 < 3.4) && Math.sin(f.t * 17) + Math.sin(f.t * 7.3) > -0.3;
  if (live || f.recent('radio/on', 8)) f.put('radioLed', 'led', f.at(post, 0.06, 0.69, -0.17, looks), { yaw: looks, size: speaks ? 1 : 0.5 });
  f.lamp('radioLamp', f.at(post, 0.33, 0.605, -0.08, looks), true, 150);
  // The corner hides the handset from the starting side of the
  // roof. Let its light reach the near face while the receiver is live.
  // It is day up here: with a fiftieth of this nobody saw it from the stairs he comes up by.
  if (live) f.light('radioGlow', f.at(at, 1.25, 1, 0), 20000 + (speaks ? 9000 : 0), 11, 0xffb868);
}

// ---- Red cloth
function cloths(f: Frame) {
  // A warm pool over the rolls gives way to daylight through a usable
  // window. It goes dark as soon as the cloth goes out and the horn sounds.
  const goal = f.is('cloth') && f.s.objective;
  if (goal && goal.target && goal.goal === 'Reach the red floor') {
    // Spill onto the wall over the entrance too. The lower landing is
    // hidden until the player is already on the first flight.
    const [x] = inTower(goal.target[0], goal.target[2]);
    const stair = x < -3 ? -7.1 : 1.1;
    const level = Math.min(8, Math.max(6, Math.min(...f.s.players.filter(p => p.health > 0).map(p => 1 + levels.filter(y => y < p.position[1] - 0.35).length))));
    f.light('cloth/stair', spot(level, stair + 0.95, 0.45, 1.9), 1050, 7, 0xff9040);
    f.light('cloth/bend', f.at(goal.target, 0, 1.35), 710, 6, 0xffbb7a);
  }
  if (goal && goal.target && goal.goal === 'Hang at the window')
    f.light('cloth/daylight', f.at(goal.target, 0, 1.8), 1350, 8, 0xcfe7ff);

  for (const id of ['roll0', 'roll1', 'roll2']) {
    if (goal && goal.goal === 'Take red cloth' && f.active(id)) f.light(id + '/lamp', f.at(id, 0, 1.2), 420, 4.2, 0xffae68);
    for (const k of [0, 1, 2]) f.put(id + '/' + k, 'spool', f.at(id, k * 0.34 - 0.34, 0.06, 0.05 * k), { size: 1.5, yaw: 0.2 * k });
  }
  // A cut length of cloth goes under the side straps. The reel stays on the table.
  for (const p of f.s.players) {
    const on = f.has('cloth/on/' + p.id) ? f.age('cloth/on/' + p.id) : Infinity, off = f.has('cloth/off/' + p.id) ? f.age('cloth/off/' + p.id) : Infinity;
    if (on >= off || on === Infinity || p.health <= 0) continue;
    f.put('carried/' + p.id, 'clothRoll', p.position, { carrier: p.id, slung: true });
  }
  const hung: Vec3[] = [];
  WINDOWS.forEach((w, i) => {
    const cue = 'cloth/window/' + i;
    if (!f.has(cue)) return;
    hung.push(w.at);
    if (f.has('kellam/fall/' + (w.level === 6 ? 5 : 6))) return;
    // Torn off, the last one is a rag on the sill.
    const torn = f.has('cloth/torn') && f.age(cue) > f.age('cloth/torn') && f.age(cue) - f.age('cloth/torn') < 45 ? clamp(f.age('cloth/torn') / 1.2) : 0;
    // It falls open, and then the wind has it.
    const t = f.age(cue), open = clamp(t / 0.7), front = w.side === 'front', yaw = front ? TO.engines : TO.hill, size = 0.34;
    f.put('far/' + cue, 'curtain', spot(w.level, front ? w.x : 11.15, front ? 12.35 : w.y, 0.7 - 1.15 * open), { yaw, size: size * (0.35 + 0.65 * open) * (1 - 0.72 * torn), pitch: 0.1 + 0.06 * Math.sin(f.t * 3.1 + i) + 0.5 * (1 - open), roll: 0.03 * Math.sin(f.t * 2.3 + i), far: 230 });
    if (t < 9) f.light('red/' + i, spot(w.level, front ? w.x : 9.2, front ? 10.4 : w.y, 1.6), 260, 6, 0xff3a22);
  });
  openings([...hung, ...free]);
}

// ---- The big pieces. src/client/stage/heave.ts draws them wherever they are. This is only what lies about on them and beside them.
function pieces(f: Frame) {
  const { course: state } = f.s;
  if (!state) return;
  const started = (id: string) => { const at = state.starts[course.pieces!.findIndex((p) => p.id === id)]; return at > 0 && f.s.tick > at; };
  if (f.s.players.some((p) => p.position[1] < levels[2])) {
    f.lamp('rampLamp', spot(1, RAMP.x - 3.6, RAMP.y - 1.7, 0.02), true, 260);
    for (let i = 0; i < 5; i++) f.put('timber' + i, 'pole', spot(1, 29.6 + 0.12 * i, RAMP.y + 1.9, 0.1 + 0.1 * (i % 2)), { yaw: TO.hill, pitch: -Math.PI / 2, size: 1, far: 40 });
  }
  // What is left of the canopy. It can be climbed.
  if (started('heap')) {
    f.put('far/heapScree', 'scree', spot(1, -3.3, 32.9, -1.5), { size: 0.66, far: 230 });
    for (let i = 0; i < 8; i++) f.put('heapRock' + i, 'rock', spot(1, -10.5 + 2.1 * i, 28.6 + ((i * 3.3) % 8), -1.15 + 0.2 * Math.sin(i * 5)), { size: 1.6 + 0.5 * Math.sin(i * 3), yaw: i, far: 150 });
  }
  // Where the pond half came down.
  if (f.has('eight/falls') && f.age('eight/falls') > 3.4)
    for (const [i, [x, y, size]] of ([[-31, 5, 1.1], [-30, -7, 0.9], [-36, -1, 0.7]] as const).entries()) f.put('far/half' + i, 'scree', spot(1, x, y, -1.4), { size, yaw: i * 1.9, far: 260 });
}

// ---- The moment. Paper, dust and one lamp that hangs straight down whatever the floor does.
function lean(f: Frame) {
  // The mason loses his footing, catches the edge, then climbs back
  // over it. The guard pulls up beside him on the same ledge.
  if (f.is('lean') && f.has('eight/slides')) {
    const mason = f.notes.find(n => n.key === 'person:mason');
    if (mason && !f.has('mason/hangs') && f.recent('eight/slides', 0.5)) mason.pose = 'trip';
    if (mason && f.recent('mason/up', 0.8)) mason.pose = 'vault';
    const guard = f.notes.find(n => n.key === 'person:guard');
    if (guard && f.recent('eight/slides', 3)) {
      const [x, z] = inTower(guard.position[0], guard.position[2]);
      if (Math.abs(x - HALF.crack) < 0.65 && Math.abs(z - 3.2) < 1.1 && guard.position[1] < levels[7] + 0.08 && guard.position[1] > levels[7] - 1.9) {
        guard.pose = 'vault';
        guard.yaw = TO.hill;
        guard.leftHand = spot(8, HALF.crack + 0.06, z + 0.24, 0.02);
        guard.rightHand = spot(8, HALF.crack + 0.06, z - 0.24, 0.02);
      }
    }
  }
  if (f.has('eight/groan') && !f.has('eight/falls')) {
    // Behind the boards somebody has left a work light on. It is what shows through the split.
    f.lamp('splitLamp', spot(8, 1.6, 4.4, 0.02), true, 420);
  }
  // Shores against the boards, on the side everybody comes from.
  if (!f.has('eight/goes') && f.s.players.some((p) => Math.abs(p.position[1] - levels[7]) < 4))
    for (const [i, y] of [1.4, 4.2, 7, 9.8, -9.6, -13].entries()) {
      f.put('shore' + i, 'pole', spot(8, -3.1, y, 0.02), { yaw: TO.hill, pitch: -0.62, size: 1.25, far: 26 });
      f.put('shoreFoot' + i, 'plank', spot(8, -3.2, y, 0.04), { yaw: TO.engines, size: 0.7, far: 20 });
    }
  const falling = f.has('eight/falls') ? f.age('eight/falls') : 0;
  if (!f.has('eight/goes') || falling > 5) return;
  const t = f.age('eight/goes'), first = f.s.players[0]?.position;
  if (!first) return;
  // One of the lamps over the slope still burns. It hangs from the ceiling of the half, swings with every jolt and throws its light about.
  if (f.s.course) {
    tipping.state = f.s.course;
    const [x, y] = LAMPS[0], pose = tipping.pose(tipping.piece('things'), f.s.tick), at = toWorld(pose, [x - HALF.x, levels[8] - levels[6] - 0.3, HALF.y - y]), jolt = [0.8, 4.4, 7.9, 11.1, 15.8].reduce((a, s) => (t > s ? t - s : a), 9);
    const a = (0.06 + 0.5 * Math.exp(-0.45 * jolt)) * Math.sin(3.1 * jolt), away = spot(8, 0, 0), to = spot(8, 1, 0.5), dim = 0.8 + 0.2 * Math.sin(f.t * 31) * Math.exp(-1.6 * jolt);
    if (falling < 1.5) f.light('slopeLamp', [at[0] + (to[0] - away[0]) * a * 0.95, at[1] - 0.95 * Math.cos(a) - 0.1, at[2] + (to[2] - away[2]) * a * 0.95], 620 * dim, 11, 0xffe2b0);
  }
  // Daylight and dust stand in the crack along its whole length.
  for (let i = 0; i < 9; i++) {
    const y = i < 6 ? 1.2 + 2 * i : -9.4 - 2 * (i - 6), k = (t * 0.5 + i * 0.37) % 1;
    if (falling < 4) f.put('crack' + i, 'dust', spot(8, -1.4 - 1.6 * clamp((t - 3) / 9), y, 0.3 + 2.6 * k), { yaw: TO.engines + i, size: 0.7 + 0.8 * k, far: 40 });
  }
  if (t > 4) f.light('crackLight', spot(8, -1.6, 5, 2.4), 900 * clamp((t - 4) / 3), 13, 0xdfe8f0);
  // Everything that was on the desks goes down the slope.
  if (t > 3.6 && !falling)
    for (let i = 0; i < 20; i++) {
      const k = ((t - 3.6) * 0.22 + i * 0.171) % 1, y = -8 + ((i * 7.3) % 19);
      f.put('slope' + i, 'leaf', spot(8, -2 - 13 * k, y > -8 && y < 0.6 ? y + 9 : y, 2.4 - 4.6 * k * clamp((t - 4) / 7) + 0.3 * Math.sin(i + 6 * k)), { pitch: 9 * k + i, roll: 7 * k, yaw: i });
    }
}

// ---- The nets on the west corner
function climbing(f: Frame) {
  for (const { id, level, y } of nets) {
    // The third one hangs in front of a window that is still whole. It is shut until that window is gone, and not cut.
    const waits = id === 'net8' && !f.has('eight/goes'), cut = !waits && f.s.course?.shut.includes(id), late = cut && f.has('cloth/nets') ? f.age('cloth/nets') - 5 : 0;
    if (cut && (late < 0 || late > 2.6 || !f.has('cloth/nets'))) continue;
    const foot = levels[2], top = levels[level - 1] + 1.9, n = Math.ceil((top - foot) / 8), size = (top - foot) / n / 8;
    for (let k = 0; k < n; k++) {
      // Rope, two nets wide, and it gives in the wind.
      const at = spot(3, NET - 0.34, y, (k + 0.5) * 8 * size - 4.9 * late * late);
      if (at[1] < foot - 3) continue;
      for (const s of [0, 1]) f.put(`far/${id}/${k}/${s}`, 'mesh', f.at(at, (s - 0.5) * 1.5 * size + 0.75 * size, 0, 0.02 * Math.sin(f.t * 1.7 + k), TO.hill), { yaw: TO.hill, roll: Math.PI / 2 + 0.4 * late, size, pitch: 0.012 * Math.sin(f.t * 1.4 + k), far: 200 });
    }
    // Hooks over the sill, and a plank to step in on.
    if (!cut && !waits) f.put(id + '/sill', 'plank', spot(level, 10.4, y, 0.02), { yaw: TO.engines + Math.PI, size: 0.8 });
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
  // How he has lived since December 30: the store behind the door, with everything along its left wall.
  if (Math.abs(f.s.players[0].position[1] - levels[8]) < 9 && !f.has('kellam/fall/3')) {
    f.put('guardBed', 'litter', spot(9, -7.1, -13.4, 0.1), { yaw: TO.engines });
    f.put('guardFlask', 'flask', spot(9, -6.3, -12.7), { yaw: 1 });
    f.put('guardBag', 'bag', spot(9, -7, -11.6), { yaw: 0.6 });
    f.lamp('guardLamp', spot(9, -6.35, -13), true, 240);
    f.put('pipe', 'pole', spot(9, -3.75, -10.98), { size: 1.02 });
  }
  // At the wall beside the door until somebody is in there with him, and then a step towards them.
  const wall = spot(9, -4.2, -11.4), came = f.has('guard/found') ? clamp(f.age('guard/found') / 1.1) : 0;
  if (came < 1 && Math.hypot(n.position[0] - areas.post.center[0], n.position[2] - areas.post.center[2]) < 2.5) {
    n.position = [0, 1, 2].map((k) => wall[k] + (n.position[k] - wall[k]) * came) as Vec3;
    if (!came) {
      // With a wrench against the pipe: three, and three.
      const k = f.has('nine/knock') ? f.age('nine/knock') : 9, beat = k < 1.1 ? k % 0.36 : k < 2.4 && k > 1.3 ? (k - 1.3) % 0.36 : 9, hit = Math.exp(-beat * 9);
      n.yaw = TO.engines;
      n.pose = 'wait';
      n.rightHand = f.at(wall, 0.3, 1.24, -0.2 - 0.12 * hit, n.yaw);
      f.put('wrench', 'pipeWrench', f.at(wall, 0.3, 1.26, -0.22 - 0.12 * hit, n.yaw), { yaw: n.yaw, pitch: 0.3 - 0.3 * hit });
      return;
    }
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
    f.put('far/beam' + s, 'ledWhite', f.at(van.position, ...lampOf(s), yaw), { size: 1.5 * on, far: 260 });
    f.light('far/head' + s, f.at(van.position, 0.72 * s, 0.9, -3.6, yaw), 2600 * on, 16, 0xffe6b8, 240);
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
  if (inside && (f.recent('stone/hit', 2) || f.recent('lobby/pillars', 2) || f.recent('five/askew', 1.5) || f.recent('eight/groan', 3))) f.put('powder', 'dust', f.at(first, 0, 2.4 - (f.t % 1.2) * 2, -1.21), { yaw: f.t });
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
