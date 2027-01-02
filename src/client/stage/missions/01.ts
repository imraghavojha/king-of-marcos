import { SPECS } from '../../vehicles/specs.ts';
import { bridgeFire } from '../../render/grade.ts';
import { ANIMS } from '../../../shared/constants.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Pose } from '../people.ts';
import { crouches, BEHIND, filePastClub, GUIDE, IN, OUT, ROOTED, runner, RUNNERS } from '../../../../content/missions/01-quiet-hours/crowd.ts';
import { BANG, CARS, CONE, FIRES, GROUND, onCar as parkedAt, PIPE, SOOT, STARTER } from '../../../../content/missions/01-quiet-hours/dropped.ts';
import { LEAD, STAIR_DOOR } from '../../../../content/missions/01-quiet-hours/guide.ts';
import { face, type Score } from '../score.ts';
import { clamp, mix } from '../score.ts';
import { on as onWay } from '../../../sim/mover.ts';
import { crossingPace, crossingSide, passes, searcher } from '../../../../content/missions/01-quiet-hours/riders.ts';
import { batteryCharge, flatPhone, officeAmmo, yardBrick, BOX, BUZZER, court, CROSS, DOORSTEP, front4, LAMP, LANE, MOUTH, MECHANIC, truckAt, truckYaw, turnBoard, on as road, along, out, START, FAMILY, RIDES, WAYS } from '../../../../content/missions/01-quiet-hours/places.ts';
import { life } from './01-life.ts';

// What stays in Quiet Hours for as long as the world is in that state. Things
// that happen once, around the player, are moments and belong to ../film.
/** What the nine do at the shutter, once it is over: one films, two hold each other, one tends to one on the ground, one cannot stand still. */
const DOOR_POSES: Pose[] = ['film', 'hug', 'hug', 'tend', 'lie', 'head', 'despair', 'shawl', 'pace'];
/** The floodlight over the shutter: on an arm two metres out of the wall, down and away from the house. What it lights is the ground one runs to, not the wall. */
const FLOOD: Vec3 = front4(1.1, -2.2, 6.2),
  FLOOD_DIR: Vec3 = (() => {
    const b = front4(4.5, -2.2, 0),
      d = Math.hypot(b[0] - FLOOD[0], b[1] - FLOOD[1], b[2] - FLOOD[2]);
    return [(b[0] - FLOOD[0]) / d, (b[1] - FLOOD[1]) / d, (b[2] - FLOOD[2]) / d];
  })();
/**
 * What burns in the car park, each a seat of its own with dark between them: cars in their spaces, a balcony, rooms. One fire of six metres
 * was a wall with straight edges. Place, size when they come out, size after the stone has struck, seconds after it.
 */
const BURNS: [name: string, at: Vec3, before: number, after: number, late: number][] = [
  // An estate car, the second one of its row, and the smaller one two spaces on, which catches from it.
  ['estate', [3600.1, -31.6, -338.4], 2.3, 3.3, 0], ['next', [3601.5, -31.7, -343.7], 0, 1.7, 2.2],
  // The next row, further off: one low, one high behind it.
  ['row', [3611.2, -31.7, -340.7], 1.5, 2, 1], ['back', [3614.1, -31.8, -328.1], 2.7, 2.9, 0.4],
  // The end of building 3: what stood on the patio, and the balcony above it with the window behind.
  ['patio', court(-23.2, -13.7, -0.5), 1.4, 1.8, 0], ['balcony', court(-25.1, -13, 3.5), 2.6, 2.6, 0], ['upper', court(-20.7, -12.8, 7.2), 0, 2.5, 5],
];
/** Rooms behind the wall that has come down, each on its own floor: a, c, up, size, seconds after the others. */
const ROOMS: [a: number, c: number, up: number, size: number, late: number][] = [[-8.2, -12, 3.5, 2.1, 0.3], [-3.6, -12, 9.9, 3, 0], [2.2, -12, 6.6, 2.4, 0.8], [6.9, -12, 3.5, 2.8, 0.1], [8.6, -12, 9.9, 1.7, 1.4]];
/** Stairs, foot of the stairs, the north door and on through the house, the south door and on. Where each stands was measured: seen from most of the places where people were lost. */
const WAY_IN: [Vec3, number][] = [
  [[3542, -23.2, -268], 500], [[3536, -29.7, -274], 500],
  [[3564, -29.2, -283], 1500], [[3573, -29.1, -292], 500], [[3566, -28.6, -301], 500],
  [[3562, -29.5, -331], 1500], [[3569, -29.1, -323], 500], [[3576, -29.1, -316], 500],
];
/** Candela of a brake lamp on the wet ground: against fires of 17,000 it once was 200, and red was a fourteenth of all colour. */
const RED = 1500;
/** What burns beside the way from the shutter to the clubhouse: place, size. The pool furniture and the bins, where nobody has to pass. */
const GARDEN: [Vec3, number][] = [[[3566.4, -31.9, -335.4], 1.2]];
/** Which way somebody last went, and whether he has stood for half a second. From his steps, so that it is right however seldom one looks. */
const steps = new Map<string, { at: Vec3; t: number; yaw: number }>();
function trail(f: Parameters<Score>[0], id: string, p: Vec3): [boolean, number] {
  const was = steps.get(id);
  if (!was || f.t < was.t || Math.hypot(p[0] - was.at[0], p[2] - was.at[2]) > 0.4) steps.set(id, { at: [...p], t: f.t, yaw: was && f.t >= was.t ? face(was.at, p) : 0 });
  const now = steps.get(id)!;
  return [f.t - now.t > 0.5, now.yaw];
}
const still0 = (f: Parameters<Score>[0], id: string, p: Vec3) => trail(f, id, p)[0];
/** Somebody who is awake stands within sixteen metres. */
function fights(f: Parameters<Score>[0], at: Vec3) {
  const v = f.s.soldiers;
  for (let i = 0; i < v.count; i++) if (!v.pose?.[i] && v.anim[i] !== DEATH && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 16) return true;
  return false;
}
/** The rider who should be about here. Something may have held him up, so he is looked for and not reckoned. */
function rider(f: Parameters<Score>[0], x: number, z: number): { at: Vec3; yaw: number } | undefined {
  const v = f.s.soldiers;
  let best = 14, i = -1;
  for (let j = 0; j < v.count; j++) if (v.flags[j] & 8 && v.anim[j] !== DEATH) { const d = Math.hypot(v.x[j] - x, v.z[j] - z); if (d < best) [best, i] = [d, j]; }
  return i < 0 ? undefined : { at: [v.x[i], v.y[i], v.z[i]], yaw: v.yaw[i] };
}
/** How somebody waits who has got away: nobody stands. */
const LOW: Pose[] = ['cower', 'hide', 'huddle', 'cower', 'despair', 'hide'];
const DEATH = ANIMS.indexOf('death');
const ACTS = ['home', 'run', 'armed', 'truck', 'drive', 'overpass'];
/** Soot on the walls beside the burning rooms. Marks belong to the renderer and are placed once, not described in every frame. */
let sooted = 0;
function soot(f: Parameters<Score>[0]) {
  const stage = f.age('big/wing') > 5 ? 2 : f.age('big/corner') > 6 ? 1 : 0;
  if (stage === sooted || typeof document === 'undefined') return;
  const before = stage < sooted ? 0 : sooted;
  sooted = stage;
  void import('../../render/api.ts').then(({ render }) => {
    if (!before) render.decals.removeOwner('m1/soot');
    for (const [n, [a, c, up, size, out]] of SOOT.entries()) {
      const when = out === 'court' ? 1 : 2;
      if (when <= before || when > stage) continue;
      const at = court(a, c, up),
        to = out === 'court' ? court(a - 1, c, up) : court(a, c - 1, up);
      render.decals.add({ kind: 'soot', position: at, normal: [to[0] - at[0], 0, to[2] - at[2]], size, seed: 11 + n * 7.3, owner: 'm1/soot' });
    }
  });
}
// Reflectors continue round the bends even without a vehicle or a
// working headlamp. At junctions the close spacing shows the turn
// before the pickup gets to it. The open lane passes left of the bus.
const studs = (() => {
  const line = [], end = along(out[out.length - 1]).s;
  for (let s = START + 6; s < end; ) {
    const bend = s < 220 || s > end - 220 || Math.abs(s - 985) < 52;
    const offset = -2.8 * Math.max(0, 1 - Math.abs(s - 985) / 56);
    const at = road(s, offset).at, yaw = face(road(s - 3, offset).at, road(s + 3, offset).at);
    // The ramp climbs earlier than the surveyed road centreline.
    // Start the downward ground query above the lip.
    if (s >= 1235 && s < 1266) at[1] += 1.65;
    line.push({ at, yaw, bend, s });
    s += bend ? 4 : 16;
  }
  return line;
})();

export const quietHours: Score = (f) => {
  soot(f);
  f.put('gate/board', 'turnBoard', turnBoard.at, { yaw: turnBoard.yaw, far: 150 });
  // The paint alone stays dull against the dawn. One arrow after the other flares, towards the turn.
  // It stands still as long as somebody has to stay at the hood.
  if (!(f.is('truck') && f.active('cables'))) for (const [i, x] of [0.93, 0.08, -0.77].entries()) {
    const flare = Math.max(0, 1 - ((f.t * 1.5 - i * 0.22 + 9) % 1) / 0.55);
    if (flare < 0.04) continue;
    for (const [k, [dx, dy]] of ([[-0.29, 0], [-0.01, 0.235], [-0.01, -0.235], [0.27, 0.47], [0.27, -0.47]] as const).entries())
      f.put(`gate/arrow${i}.${k}`, 'arrowLamp', f.at(turnBoard.at, x + dx, 2.48 + dy, 0.2, turnBoard.yaw), { yaw: turnBoard.yaw, size: 0.35 + 0.65 * flare, far: 150 });
  }
  if (Math.sin(f.t * Math.PI * 2) > 0.45) {
    const lamp = f.at(bridgeFire.position, 0, 4, 0);
    f.put('bridge/lamp', 'led', lamp, { size: 2.3, color: 0xffac46, far: 1100 });
    f.light('bridge/flash', lamp, 5600, 32, 0xffac46, 1100);
  }
  const act = f.id === 'complete' ? ACTS.length : ACTS.indexOf(f.id);
  const people = f.s.people ?? [],
    truck = f.s.vehicles[0];
  life(f);
  const guide = f.s.players.length > 1 ? 'runner0' : 'mate';
  // The cap and orange sleeve belong to the same neighbour from the
  // kitchen to the bonnet. Look at the person we are waiting for.
  const direct = (position: Vec3, course: number) => {
    const [x, y, z] = position;
    const d = (p: Vec3) => Math.hypot(x - p[0], y - p[1], z - p[2]);
    const near = f.s.players.filter((p) => p.health > 0).sort((a, b) => d(a.position) - d(b.position))[0];
    // A prolonged stop is a silent invitation, even if he never had
    // to turn around and walk back. His last heading may be misleading.
    const waiting = f.t - (steps.get(guide)?.t ?? f.t) >= 2;
    if (act >= 2 && near && d(near.position) < 2.2) return { pose: 'wait' as Pose, yaw: course, rightHand: undefined };
    // Five seconds with one hand at his cap looked like a doll. He waves them on, looks to where they have to go, and waves again.
    if (near && waiting) return f.t % 3.6 < 2.3 ? { pose: 'wave' as Pose, yaw: face(position, near.position), rightHand: undefined } : { pose: 'listen' as Pose, yaw: course, rightHand: undefined };
    // In the windowed cross corridor the last step can be sideways.
    // Point down the hall, then into the stair mouth past the last window.
    const inCrossHall = y > -26 && y < -25 && x > 3523 && x < 3536 && z > -287 && z < -273 && Math.abs(x - z - 3810) < 1.6;
    if (act <= 1 && inCrossHall) {
      course = face(position, x < 3534.6 ? [3535.5, -25.36, -274.5] : STAIR_DOOR);
    }
    // When he has come back for someone, beckon instead of pointing back.
    const toward = near && Math.cos(face(position, near.position) - course) > 0.5;
    const point = near && !toward && d(near.position) < 9 && f.t % 3.6 < 2.2;
    const rightHand: Vec3 = [x - Math.sin(course) * 0.86, y + 1.4, z - Math.cos(course) * 0.86];
    return { pose: (point ? 'point' : 'beckon') as Pose, yaw: point || !near ? course : face(position, near.position), rightHand: point ? rightHand : undefined };
  };
  if (act === 0) {
    const note = f.notes.find((n) => n.key === 'person:' + guide);
    if (note) {
      note.role = 'courier';
      const [still, course] = trail(f, guide, note.position);
      if (f.elapsed > 24 && still) Object.assign(note, direct(note.position, course));
    }
  }
  // The horn can sound halfway across. Keep the same clothes and
  // the walking or running pose derived from successive positions.
  if (act <= 1 && !f.has('big/corner')) {
    for (const n of f.notes) if (n.key === 'person:runner2' || n.key === 'person:runner4') n.role = 'resident';
  }
  // Emergency lighting. The second flight must be visible before stepping off
  // the first. Once they have the leads, light the street doors.
  const returning = act === 2 && !f.active('leads');
  if (act === 0 || (act === 1 && !f.has('big/corner'))) {
    const up = f.s.players.some(p => p.position[1] > -30);
    if (up) {
      f.light('kitchen/counter', [3523.7, -23.45, -294.6], 265, 7, 0xffbb76);
      // The first ceiling panel in the hall, aimed through the doorway
      // and down onto the runner. A point inside the jamb lights both rooms.
      if (!f.s.lightsOut) f.put('flat/exit', 'light', [3526.893, -22.63, -291.602], { cd: 2375, radius: 8, color: 0xffc887, dir: [0, -1, 0], angle: 1.3 });
      // Once the last player passes the window, the lamp behind him
      // should no longer be the brightest thing in the hallway.
      const behind = f.s.players.reduce((v, p) => p.health > 0 && p.position[1] > -27
        ? Math.max(v, clamp((-278 - p.position[2]) / 5)) : v, 0);
      f.light('gallery/turn', [3525.4, -23.5, -284.6], 180 + 1320 * behind, 8, 0xffdfad);
      f.light('gallery/exit', [3534.2, -23.35, -273.1], 1250, 9, 0xffc887);
      // Light the step below each return. Narrow pools stay on the
      // appropriate floor instead of lighting the ceiling under the stairs.
      f.light('stairs/upperTurn', [3539.1, -25.45, -266.6], 790, 4, 0xffdda3);
      f.light('stairs/middle', [3536.9, -27.1, -269.65], 900, 4.5, 0xffdda3);
      f.light('stairs/lowerTurn', [3539.1, -28.7, -266.6], 790, 4, 0xffdda3);
    }
    // Amber nosings on the first two down steps of each landing.
    // The adjacent flight going up retains its plain concrete treads.
    for (const [landing, floor] of [-25.36, -28.61].entries()) {
      for (const [step, offset] of [1.46, 1.12].entries()) {
        const sill: Vec3 = [3537.54 - 0.716 * offset, floor - (1.65 - offset) * 0.49, -267.39 - 0.698 * offset];
        for (const side of [-1, 1])
          f.put('stairs/edge/' + landing + '/' + step + '/' + side, 'roadStud', f.at(sill, side * 0.75, 0, 0, -2.343),
            { yaw: -2.343, ground: true, far: 16, size: 0.7 });
      }
    }
    f.light('stairs/low', [3537.1, -30.3, -271.2], 820, 5, 0xffdda3);
    f.light('exit/turn', [3538.85, -29.95, -276.85], 1700, 9, 0xffecd1, 24);
    // The entrance to 3 is hidden by brick at the foot of the stairs.
    // Light the outside of the corner first, then the jamb across the lot.
    f.light('exit/spill', [3546.7, -29.95, -284.3], 1100, 9, 0xffdfad, 32);
    f.light('exit/bend', [3552.8, -29.6, -289.25], 2850, 10, 0xffd798, 36);
    f.put('arch/lamp', 'led', [3563.8, -29.04, -282.4], { color: 0xffdd94, size: 1.55, far: 65 });
    // A pair of flashing work lights marks the only open passage
    // across the yard. The windows have the same warm colour as the hall.
    const flash = Math.max(0, Math.cos(f.t * 4.4)) ** 4;
    for (const side of [-1, 1]) {
      const lamp = f.at([3563.8, -29.04, -282.4], side * 0.76, -0.08, 0, -0.8);
      f.put('arch/amber/' + side, 'led', lamp, { size: 1.55 + flash * 1.4, far: 55 });
    }
    f.light('arch/apron', [3563.3, -30.75, -283.8], 2400 * flash, 7, 0xff961a, 50);
    f.light('arch/path', [3562.5, -29.25, -282.7], 4200, 14, 0xffc778, 56);
    f.light('arch/hall', [3566.9, -29.6, -285.5], 1900, 10, 0xffdcaa, 42);
  }
  if (act === 2 && !returning) {
    f.light('hall/turn', [3576.5, -29.85, -374.5], 670, 11, 0xffbd71);
    f.light('hall/bend', [3566.5, -29.85, -366.5], 480, 12, 0xffc887);
    f.light('club/inside', [3525.5, -29.95, -366.4], 660, 11, 0xffc887);
    // Throw light onto the lounge floor beyond the computer room partition.
    f.light('club/jamb', [3517.35, -30.45, -363.68], 3200, 8, 0xffd596);
    const cables = f.at('lounge');
    f.put('club/case', 'case', cables, { ground: true, yaw: 1.5 });
    f.put('club/clips', 'cableEnds', f.at(cables, 0, 0.2, 0), { yaw: 1.5, size: 1.3 });
    f.light('club/leads', f.at(cables, 0, 1.15, 0), 1150, 7, 0xffc887);
  }

  // The missing phone leaves the room dark. A second handset would look like another find.
  if (act >= 2 && act <= 3) {
    const [x, , z] = flatPhone;
    if (f.s.pickups?.some((q) => q.reward === 'phone' && Math.hypot(q.position[0] - x, q.position[2] - z) < 0.3)) {
      const pulse = Math.max(0, Math.sin(f.t * 2.3)) ** 4;
      f.light('errand/ring', f.at(flatPhone, 0, 0.24), 2 + 16 * pulse, 2.1, 0xbfd8ff, 20);
    }
    // Someone left the long gun's case open and took only the gun.
    // Against the wall beside the door, open towards the lounge. What it holds lies before it.
    const WALL = -0.79;
    f.put('errand/case', 'case', f.at(officeAmmo, 0, 0, -0.48, WALL), { yaw: WALL, far: 25 });
    f.put('errand/lid', 'lid', f.at(officeAmmo, 0, 0.16, -0.71, WALL), { yaw: WALL, pitch: -1.85, far: 25 });
    // The old battery and a wheel chock left where the car stood.
    f.put('errand/battery', 'battery', f.at(yardBrick, -0.6, 0, -0.3), { yaw: 0.6, far: 32, ground: true });
    f.put('errand/glove', 'glove', f.at(yardBrick, -0.33, 0.04, 0.21), { pitch: 1.57, yaw: -0.5, far: 24 });
  }

  // The neighbour films the horse and only looks up when the horn goes.
  const neighbour = people.find((p) => p.id === 'neighbour');
  if (neighbour && act === 0) {
    f.notes = f.notes.filter((n) => n.key !== 'person:neighbour');
    f.actor('person:neighbour', 'neighbour', neighbour.position, 'film', face(neighbour.position, f.at('hedge')));
    f.light('neighbourPhone', f.at(neighbour.position, 0, 1.35), 9, 1.6, 0xbfd8ff);
  }

  // Below the balcony somebody goes to work, as on every morning, and stops beside the car: the call does not get through.
  // When the horn goes they drop everything and run, like all the others.
  {
    const door: Vec3 = [3503.6, -32.1, -300.4],
      car: Vec3 = [3498.2, -32.6, -309.4],
      EARLY: Vec3[] = [[3501, -32.4, -304.4], [3521, -32.1, -303]],
      horn = f.age('horn'),
      t = f.t - 24;
    if (horn < 0 && act === 0 && t > 0) f.actor('home/early', 'office', t < 9 ? mix(door, car, t / 9) : car, t < 9 ? 'walk' : t % 26 < 15 ? 'call' : 'film', face(door, car) + (t < 9 ? 0 : 0.5), { ground: true, far: 110 });
    else if (horn >= 0 && horn < 7 && act === 1) {
      // Round the end of the car beside his own, and not through it.
      const k = clamp((horn - 1.1) / 5.5), [a, b] = k < 0.22 ? [car, EARLY[0]] : [EARLY[0], EARLY[1]];
      f.actor('home/early', 'office', mix(a, b, k < 0.22 ? k / 0.22 : (k - 0.22) / 0.78), horn < 1.1 ? 'wait' : 'flee', face(a, b), { ground: true, far: 110 });
    }
  }
  // The parcel box by the north door. The light on it is green for as long as somebody upstairs keeps a hand on the buzzer.
  if (act === 0) {
    const open = f.active('box') || f.has('home/box');
    f.put('buzzer', 'control', f.at(BUZZER, 0, -0.1, 0), { yaw: -2.343, size: 0.33 });
    f.put('parcelBox', 'crate', f.at(BOX, 0, -0.9, 0), { yaw: 0.8 });
    f.put('parcelLed', 'led', f.at(BOX, 0, -0.3, 0), { size: 0.5 });
    f.light('parcelLight', f.at(BOX, 0, 0.1, 0), open ? 26 : 7, 3, open ? 0x58ff7a : 0xff4a32);
    f.light('buzzerLight', BUZZER, open ? 9 : 4, 1.6, open ? 0x58ff7a : 0xffb060);
  }

  // The mechanic has his head under the hood until it runs.
  const mechanic = people.find((p) => p.id === 'mechanic');
  if (truck) {
    const yaw = 2 * Math.atan2(truck.rotation[1], truck.rotation[3]),
      on = (x: number, y: number, z: number) => f.at(truck.position, x, y, z, yaw);
    // It runs, and he runs to the side. Without this he turned before everybody's eyes into the neighbour everybody is who has no role here.
    // The battery stays where it stood: the truck drives away from it.
    if (mechanic && act === 4) {
      f.notes = f.notes.filter((n) => n.key !== 'person:mechanic');
      const [still, course] = trail(f, 'mechanic', mechanic.position);
      f.actor('person:mechanic', 'mechanic', mechanic.position, still ? 'wait' : 'flee', still ? face(mechanic.position, truck.position) : course, { ground: true });
      f.put('battery', 'battery', f.at(truckAt, 1.15, 0, -3.1, truckYaw), { yaw: truckYaw, ground: true, far: 110 });
    }
    if (mechanic && act < 4) {
      f.notes = f.notes.filter((n) => n.key !== 'person:mechanic');
      const at = on(MECHANIC.side, 0, -MECHANIC.ahead),
        here = mechanic.position;
      // Behind the shutter while they are at it. He says where the cables are, and shows them.
      // After the shutter he runs ahead to the bonnet.
      const [still, course] = trail(f, 'mechanic', here),
        runs = act >= 2 && !still;
      if (act > 0 && Math.hypot(here[0] - at[0], here[2] - at[2]) > 3)
        f.actor('person:mechanic', 'mechanic', here, runs ? 'flee' : act === 2 && Math.hypot(here[0] - BEHIND[0], here[2] - BEHIND[2]) < 2 ? 'point' : 'wait', runs ? course : face(here, LEAD[1]), { ground: true });
      else f.actor('person:mechanic', 'mechanic', here, 'work', face(at, truck.position), { ground: true });
      f.put('battery', act === 3 ? 'jumpLeads' : 'battery', on(1.15, 0, -3.1), { yaw, ground: true });
      if (act === 3) {
        const clip = on(0.59, 1.08, -2.49), connected = f.age('truck/charged');
        if (connected >= 0 && connected < 0.3) f.light('clip/flash', clip, 1300 * (1 - connected / 0.3), 6, 0xdaf6ff);
        if (f.active('cables')) f.put('clip/red', 'ledRed', clip, { size: 0.8 + 0.4 * Math.cos(6 * f.t) });
      }
      // While the leads go on this is the place to be, and in the morning mist 95 candela were not to be seen.
      if (act !== 1) f.light('worklight', on(0.2, 1.75, -2.6), act === 3 ? 2600 : 95, act === 3 ? 8 : 4, 0xfff0d0);
    }
    // The amber beacon of a maintenance truck. It sweeps the walls and the fog,
    // so there is something to walk towards long before the truck itself.
    // Not while everybody is meant to run into building 3: it draws people away from there.
    // A hit can put the driver back on foot just before the engine catches.
    // Leave the housing on the cab and keep it flashing until they board.
    const boarding = act === 4 && truck.health > 0 && Math.hypot(truck.position[0] - truckAt[0], truck.position[2] - truckAt[2]) < 12 &&
      f.s.players.some(p => p.health > 0 && p.vehicle === null);
    if (returning || act >= 3) f.put('beacon', 'roofBeacon', on(0, 1.815, 0.2), { yaw, far: 130 });
    if (returning || act >= 3) {
      f.put('charge/case', 'chargePanel', on(0, 1.815, 0.41), { yaw, far: 85 });
      const work = f.active('cables') ? (f.s.objective?.progress ?? 0) : 1;
      const charging = act === 3 && truck.health > 0;
      const bars = charging ? Math.min(5, 1 + Math.floor(batteryCharge(f.elapsed, work) * 5)) : boarding ? 6 : 0;
      for (let i = 0; i < bars; i++)
        f.put('charge/lit' + i, charging ? 'chargeSegment' : 'chargeReady',
          on((i - 2.5) * 0.128, 1.91, 0.41), { yaw, far: 85 });
    }
    if (truck.health > 0 && (returning || act === 3 || boarding)) {
      const turn = f.t * 4.2;
      if (boarding) {
        // Two opposed faces of the rotating bulb, just outside the amber glass.
        for (const side of [0, Math.PI]) {
          const a = turn + side;
          f.put('beacon/flash' + side, 'led', on(0.08 * Math.sin(a), 1.905, 0.2 + 0.08 * Math.cos(a)),
            { yaw: yaw + a, size: 2, color: 0xffa128, far: 85 });
        }
      }
      for (const side of [0, Math.PI])
        f.light(
          'amber' + side,
          on(Math.sin(turn + side) * 2.6, 2.5, 0.2 + Math.cos(turn + side) * 2.6),
          3900,
          26,
          0xff9420,
        );
      f.light('workLamp', on(0.5, 1.95, -2.6), 2300, 12, 0xffe7bc);
      // The bonnet faces the gate. Its reflection alone is hidden by the cab.
      const sweep = 0.5 + 0.5 * Math.cos(turn);
      for (const side of [-1, 1]) {
        const lamp = on(0.83 * side, 1.04, 2.48);
        f.put('work/amber' + side, 'led', lamp, { size: 1.4 + 1.6 * sweep, color: 0xffa128, far: 85 });
      }
      f.light('tailLamp', on(0, 1.55, 3.4), 3200 + 2800 * sweep, 16, 0xffaa53);
      f.light('drive/spill', on(0.45, 0.95, 8), 1300 + 1100 * sweep, 15, 0xffac45);
    }
    if (truck.health > 0 && (returning || act >= 3)) {
      // Weak and yellow while the starter drags the battery down, then full beam.
      const crank = f.age('truck/cranks'),
        drag = crank >= 0 && crank < 2.6 ? 0.35 + 0.3 * Math.sin(f.t * 23) : 1;
      f.light('highBeams', on(0, 0.95, -5.2), act >= 4 ? 7200 : 420 * drag, act >= 4 ? 34 : 20, 0xffdfae);
      if (act === 4 && !boarding && Math.hypot(truck.position[0] - 3481, truck.position[2] + 414) < 34) {
        // Two overlapping pools follow the lamps across the wet apron.
        // The leading car lights the continuation past the left turn.
        for (const side of [-1, 1]) {
          f.light('gate/beam' + side, on(side * 1.38, 0.94, -10), 10400, 14, 0xffe8b8, 70);
        }
      }
    }
  }

  // Whoever the truck has left behind: the mechanic stands at the sedan and points, and all its lamps flash until somebody sits in it.
  const [sx, , sz] = road(START + 7, 5).at, spare = act === 4 && f.has('drive/spare') ? f.s.vehicles.find((v) => v.kind === 'sedan' && Math.hypot(v.position[0] - sx, v.position[2] - sz) < 4) : undefined;
  if (spare && spare.health > 0 && !spare.occupants.length) {
    const yaw = 2 * Math.atan2(spare.rotation[1], spare.rotation[3]), on = (x: number, y: number, z: number) => f.at(spare.position, x, y, z, yaw);
    if (mechanic && Math.hypot(mechanic.position[0] - spare.position[0], mechanic.position[2] - spare.position[2]) < 3.6) {
      f.notes = f.notes.filter((n) => n.key !== 'person:mechanic');
      f.actor('person:mechanic', 'mechanic', mechanic.position, 'point', face(mechanic.position, spare.position), { ground: true });
    }
    if ((f.age('drive/spare') % 0.8) < 0.42) {
      // The lenses of the stranded cars of mission 2, in the same places of the same car.
      for (const side of [-1, 1]) for (const end of [-1, 1]) f.put('spare/lamp' + side + end, 'tollBlinker', on(0.72 * side, 0.72, 2.19 * end), { yaw, size: 1.25, far: 85 });
      f.light('spare/front', on(0, 0.75, -2.9), 2600, 14, 0xffac45);
      f.light('spare/back', on(0, 0.75, 2.9), 2600, 14, 0xffac45);
    }
  }

  // Not before it runs: whoever had to stay and cover the mechanic went down the road after them.
  if (act === 4 || (act === 3 && !f.active('cables'))) {
    for (const [i, { at, yaw, bend, s }] of studs.entries()) {
      if (!f.s.players.some(p => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 125)) continue;
      // Three separately grounded studs form a shallow V. A single
      // flat decal would hang over the crown of the road.
      const put = (side: number) => f.put('evac/' + i + '/' + side, 'roadStud',
        f.at(at, side * 0.52, 0, side ? 0.58 : 0, yaw), { yaw, ground: true, far: 110 });
      // The amber reflection runs out of the gate and round the bend.
      // Light the road where a driver can see it past the bonnet.
      const phase = 0.5 + 0.5 * Math.cos(4.2 * f.t - s * 0.28);
      if (bend || i % 2 === 0) {
        const y = s > 1234 && s < 1266 ? 0 : 0.55;
        f.light('road/reflection/' + i, f.at(at, 0, y, 0), 240 + 2300 * phase ** 3, 5, 0xff9d20, 65);
      }
      put(0);
      if (bend || i % 2 === 0) { put(-1); put(1); }
    }
  }

  // The run. Every stretch of it has one light with a reason, and one runs towards it. See run.ts.
  if (act >= 1 && act < 5) {
    const flicker = (n: number) => 0.82 + 0.12 * Math.sin(f.t * 11 + n) + 0.09 * Math.sin(f.t * 17.3 + n * 2.1) + 0.05 * Math.sin(f.t * 29 + n * 5),
      since = (step: string, late: number, long = 0.8) => clamp((f.age('big/' + step) - late) / long),
      // The gas main burns once the corner has let go of it, and on what is left of the wall.
      broken = since('corner', 3.6),
      open = since('front', 2.1, 0.3),
      out = f.has('big/lot'),
      wing = since('wing', 1.5);
    // The door of building 4, on from the horn. The warmest thing outside.
    if (act > 1 || f.has('big/front')) {
      f.put('doorGlass', 'led', LAMP, { size: 0.55, far: 180 });
      f.light('doorLamp', front4(0.4, -2.2, 2.7), 3600, 27, 0xffa94e, 180);
    }
    if (!out) {
      // Before: one lamp by the garden door. Then the gas main in the broken corner lights everything that falls.
      // Dawn in the opening above, and the lamp of the far door: both behind whoever crosses the court.
      f.light('courtSky', court(9, 13, 8), 13000 * (1 - broken * 0.5), 36, 0x9db6d6);
      f.light('farLamp', court(12.2, 8.3, 3), 4200 * (1 - broken), 20, 0xffb46a);
      f.light('courtLamp', court(-4.2, 8.4, 3.3), 1800 * (1 - broken * 0.7), 16, 0xffb46a);
      if (broken > 0) {
        f.put('cornerFire', 'blaze', court(11.4, 0.6, 5.95), { size: 2 + 3.5 * broken });
        f.light('cornerGlow', court(7.4, 5.4, 6.2), 19000 * broken * flicker(0), 46, 0xffaa4b);
      }
      // Out of the dust of the impact, and already large: a small flame in the air is no fire.
      if (since('corner', 5.1) > 0) f.put('wreckFire', 'blaze', court(11.2, 3, 1.2), { size: 1.7 + 1.9 * since('corner', 5.1, 1.2) });
      // The battery lamps of building 3 have come on: at the stairs and at both doors, one leading to the next as far as the court.
      // Whoever was not there when everybody ran sees where to. They go out with the corner.
      if (act === 1 && broken < 1)
        for (const [n, [at, cd]] of WAY_IN.entries()) {
          f.put('in/lamp' + n, 'led', at, { size: 1, far: 120 });
          f.light('in/light' + n, f.at(at, 0, -0.2, 0), cd * (1 - broken), cd > 1000 ? 19 : 10, 0xffc890, 130);
        }
      // The way out is a cold bright rectangle in a dark wall.
      if (open > 0) f.light('holeLight', court(-0.7, -1.7, 2.5), 2200 * open, 15, 0xdce8ff);
    }
    // Somebody left his headlights on, straight into the passage and into the dust.
    if (f.has('big/front') && !wing) f.light('headlights', court(LANE + 0.3, MOUTH - 3.4, 1.1), 5200, 28, 0xfff1da);
    if (out) {
      // The car park is fog. Everything one sees in it stands in front of a light, and every light has a reason.
      // Two cars burn when they come out, one on each side of the way. The third goes when a stone finds it.
      const burns = since('lot', 0, 0.6),
        lit = since('lot', 3.6);
      for (const [name, at, before, after, late] of BURNS) {
        const size = before * burns + (after - before) * since('lot', 3.6 + late, 1.6);
        if (size > 0.3) f.put('lot/' + name, 'blaze', at, { size });
      }
      f.light('lotGlow', [3599.6, -28.6, -339.6], (9000 * burns + 8000 * lit) * flicker(2), 50, 0xffaa4b, 170);
      f.light('lotGlow2', [3576, -29.2, -341], 9000 * burns * flicker(6), 42, 0xffaa4b, 170);
      if (!wing) {
        // The riders have torches. In this fog one sees the torch first and then the horse.
        RIDES.forEach(([, , name], n) => {
          const t = f.age('run/ride' + n), s = 4.2 + crossingPace(name) * t;
          if (t < 0 || s > WAYS[name].length) return;
          const p = onWay(WAYS[name], s, crossingSide(name, s, false)), him = rider(f, p.x, p.z);
          if (!him) return;
          // In the hand of the one in front, beside the horse's neck: a handle and a flame, or it is only a flame in the air.
          f.put('ride/stick' + n, 'torchPole', f.at(him.at, 0.45, 1.68, 0.35, him.yaw), { far: 60 });
          f.put('ride/torch' + n, 'torchFire', f.at(him.at, 0.45, 2.25, 0.35, him.yaw), { size: 0.6, far: 170 });
          f.light('ride/glow' + n, f.at(him.at, 0.8, 3.2, 0.6, him.yaw), 3400 * flicker(n * 3), 24, 0xffa040, 170);
        });
      }
    }
    // What people left behind, from the moment on in which nobody has time for it. Places in dropped.ts.
    if (f.has('run/dressed') && act < 4) {
      // A blast can move a parked vehicle. Keep its lamps, arrows and
      // the stone in its windscreen attached to the actual body.
      const slots = f.m.setup?.filter(a => 'vehicle' in a);
      const onCar = (id: keyof typeof CARS, right: number, up: number, fore: number) => {
        const car = f.s.vehicles[slots?.findIndex(a => a.tag === 'left/' + id) ?? -1];
        if (!car || car.kind !== CARS[id].kind) return parkedAt(id, right, up, fore);
        const yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]);
        return f.at(car.position, right, up, -fore, yaw);
      };
      const blink = f.t * 1.4 % 1 < 0.5,
        dead = Math.sin(f.t * 23) + Math.sin(f.t * 7.3) > -0.9;
      // Hazard lights on all four corners, the lamps on, and nobody in it. It stands beside the way, so people run through its light.
      for (const [n, [right, fore]] of ([[-0.75, 2.1], [0.75, 2.1], [-0.75, -2.1], [0.75, -2.1]] as const).entries()) if (blink) f.put('hazard/lens' + n, 'led', onCar('hazard', right, 0.72, fore), { size: 1.3, far: 170 });
      f.light('hazard/a', onCar('hazard', 0, 0.8, 2.5), blink ? 70 : 0, 12, 0xffb03c, 170);
      f.light('hazard/b', onCar('hazard', 0, 0.8, -2.5), blink ? 70 : 0, 12, 0xffb03c, 170);
      f.light('hazard/beam', onCar('hazard', 0, 0.8, 4.4), 260, 20, 0xfff0d2, 170);
      // Somebody in it has his foot on the brake: two red lamps, low, for whoever comes out of the passage. Every time it nearly starts they sag.
      const brakes = dead ? 1 : 0.45;
      for (const [n, right] of [-0.68, 0.68].entries()) {
        f.put('hazard/brake' + n, 'ledRed', onCar('hazard', right, 0.78, -2.35), { size: 1.7 * brakes, far: 170 });
        f.light('hazard/stop' + n, onCar('hazard', right, 0.6, -2.75), RED * brakes, 14, 0xff1a0c, 170);
      }
      // Three more whose drivers braked and ran. Low and red on the wet ground, on both sides of the way.
      for (const [n, id] of (['pole', 'outA', 'outB'] as const).entries()) {
        const lit = (f.t * 0.7 + n * 0.4) % 5 < 4.6 ? 1 : 0.3;
        for (const right of [-0.68, 0.68]) f.put(`brake/lens${n}${right > 0 ? 'r' : 'l'}`, 'ledRed', onCar(id, right, 0.82, -2.35), { size: 1.7 * lit, far: 170 });
        f.light('brake/light' + n, onCar(id, 0, 0.6, -2.9), 1.7 * RED * lit, 15, 0xff1a0c, 170);
      }
      // The one in the post: one lamp left, steam from the radiator.
      f.light('pole/beam', onCar('pole', 0.5, 0.8, 2.6), dead ? 120 : 20, 13, 0xe4ecff, 170);
      f.put('pole/steam', 'steam', onCar('pole', 0, 0.9, 1.9), { size: 2.1, far: 110 });
      f.light('pole/rear', onCar('pole', 0, 0.8, -2.5), 26, 7, 0xff2a16, 140);
      // The stone lies where the driver sat.
      f.put('stone/rock', 'rock', onCar('stone', -0.2, 1.62, 0.75), { size: 1.05, yaw: 0.7, roll: 0.4, far: 130 });
      // Arrows: roofs, doors, a bonnet. All of them came from the river, head first, and each head is three centimetres deep in the sheet metal
      // that is drawn there. The model's middle is its head, so these places are the heads.
      for (const [n, [id, right, up, fore, pitch]] of ([['stone', 0.434, 1.855, -0.892, 0.35], ['stone', 0.527, 1.846, -1.487, 0.5], ['outB', -0.288, 1.861, -0.425, 0.3], ['outB', 0.544, 1.837, 0.247, 0.55], ['hazard', 0.857, 0.778, -0.423, 1.4], ['pole', -0.236, 1.364, -0.308, 0.4], ['pole', 0.856, 0.739, 0.561, 1.45], ['outA', 0.31, 1.064, 1.814, 0.45], ['far', 0.188, 1.364, -0.171, 0.35], ['far', -0.367, 1.347, 0.023, 0.5]] as const).entries())
        f.put('left/arrow' + n, 'arrow', onCar(id, right, up, fore), { pitch: Math.PI - pitch, yaw: 2.2 + 0.23 * n, far: 60 });
      // A banner nobody has picked up again, across the roof of the pickup.
      f.put('left/banner', 'flag', onCar('outA', 0.9, 0.2, -1.9), { yaw: 0.9, roll: -0.62, pitch: 0.2, far: 120 });
      // Phones still light up, and somebody is calling.
      for (const [n, [x, z, y]] of ([[3587.3, -329.7, -31.886], [3588.4, -347.5, -32.141], [3583.1, -354.4, -32.412]] as const).entries()) {
        const calls = (f.t + n * 3.1) % 7 < 3.4;
        f.put('left/phone' + n, 'junkPhone', [x, y + 0.004, z], { yaw: n * 1.9, far: 45 });
        f.light('left/screen' + n, [x, y + 0.2, z], calls ? 3.2 : 0.5, 2.6, 0xbfd8ff, 60);
      }
      // Red over the way out, at both ends of the passage. The first hangs by one screw.
      f.light('exit/in', court(LANE + 0.2, -1.05, 2.2), dead ? 30 : 4, 7, 0xff140a, 90);
      f.light('exit/out', court(LANE, MOUTH + 0.1, 2.35), 30, 7, 0xff140a, 90);
      // One cold lamp straight above the way. In its cone lie the car in the post, paper and bags, and everybody runs through it.
      f.put('lot/pole', 'light', [CONE[0], GROUND + 6.4, CONE[1]], { cd: 600, radius: 17, color: 0xbfe4ff, far: 200, dir: [0, -1, 0], angle: 0.95 });
      // White over the shutter: where everybody wants to go is the one place that is not orange. A round pool on the wet ground, and the lamp once more in every puddle before it.
      // Not further than 30 m: beyond that the renderer looks for walls on a coarse map, and a lamp on a house front counts as inside the house.
      // Once the shutter is open it has done its work and fails, after a last flutter. At full strength it made a white wall of every smoke in the first fight.
      const tired = act > 1 ? Math.max(0.12, 1 - f.elapsed / 2.5) * (f.elapsed < 2.5 && Math.sin(f.t * 31) > 0.4 ? 0.5 : 1) : 1;
      f.put('shutter/flood', 'light', FLOOD, { cd: 330000 * tired, radius: 29.5, color: 0xe6eeff, far: 200, dir: FLOOD_DIR, angle: 0.5 });
      // The glass sits on the edge of the floor behind the light, not round it: it would throw its shadow over everything.
      f.put('shutter/lens', 'ledWhite', front4(0.3, -2.2, 6.2), { size: 4.5, far: 200 });
      // Breath and smoke hang in its light, so that one sees from the far end of the car park where it shines.
      for (const [n, [a, c, up, size]] of ([[2.2, -2.4, 4.6, 1.8], [3.4, -1.6, 3, 2.6], [4.6, -2.9, 1.4, 3.4]] as const).entries()) f.put('shutter/haze' + n, 'steam', front4(a, c + 0.3 * Math.sin(f.t * 0.4 + n * 2), up), { size, far: 170 });
      // A patrol car that got as far as this. Nobody in it. Its lights are the only red and blue of the morning.
      const beat = (f.t * 2.1) % 1;
      f.light('police/red', onCar('police', -0.4, 1.75, 0.1), beat < 0.5 ? 5200 : 0, 30, 0xff1c12, 220);
      f.light('police/blue', onCar('police', 0.4, 1.75, 0.1), beat >= 0.5 ? 4200 : 0, 30, 0x2348ff, 220);
      for (const [n, x] of [-0.4, 0.4].entries()) if (beat < 0.5 !== !!n) f.put('police/bar' + n, n ? 'ledBlue' : 'ledRed', onCar('police', x, 1.55, 0.1), { size: 3, far: 220 });
      // The first of the army, at the edge of the car park and behind the fire. They come no closer than that, and that is enough.
      for (let n = 0; n < 11; n++) {
        const step = (f.t * 0.55 + n * 0.37) % 6,
          left = n > 6;
        f.put('edge/torch' + n, 'torchFire', left ? [3568 - 3.1 * (n - 7), GROUND + 1.9, -316 - step] : [3634 + 2.2 * (n % 3) - step * 0.5, GROUND + 1.9 + 0.06 * Math.sin(f.t * 5 + n * 2), -376 + 9.4 * n + step * 0.4], { far: 190 });
      }
      f.light('edge/glow', [3634, GROUND + 2.6, -346], 160, 26, 0xffa040, 190);
      // The rider who looks for them. When he has found somebody the torch lies on the ground and burns on.
      const looks = f.age('lot/search'),
        found = f.age('lot/found');
      if (looks >= 0 && looks < 60) {
        const line = searcher(found >= 0 ? looks - found : Math.min(looks, 22)), { at, yaw } = (found < 0 && rider(f, line.at[0], line.at[2])) || line,
          hand = f.at([at[0], GROUND, at[2]], -0.55, found >= 0 ? 0.12 : 2.25, -0.35, yaw);
        if (found < 0) f.put('search/pole', 'torchPole', f.at(hand, 0, -0.6, 0), { far: 90 });
        f.put('search/flame', 'torchFire', hand, { size: 0.7, far: 170 });
        f.light('search/glow', f.at(hand, 0, 0.4, 0), 280 * flicker(9), 17, 0xffa040, 170);
      }
      // Fire on a car: first a tongue under the bonnet, and three seconds later all of it. The flames bring a light of their own,
      // and before sunrise the renderer makes every lamp outdoors about six times stronger. So little is enough here.
      for (const id of FIRES) {
        const lit = f.age('fire/' + id);
        if (lit < 0) continue;
        const size = lit < 3.5 ? 0.5 + 0.35 * lit : Math.min(3.6, 1.7 + 2 * (lit - 3.5));
        f.put('fire/' + id, 'blaze', onCar(id, 0, 0.7, lit < 3.5 ? 1.5 : 0.4), { size, far: 220 });
        f.light('fire/glow' + id, onCar(id, 0, 2.2, 0.8), (lit < 3.5 ? 60 + 160 * lit : 900) * flicker(lit), lit < 3.5 ? 14 : 34, 0xffaa4b, 190);
      }
      // Fists on the shutter. When the wing goes they turn round like everybody else.
      for (const [n, at] of BANG.entries()) {
        const p = people.find((q) => q.id === 'bang' + n),
          was = f.notes.find((q) => q.key === 'person:bang' + n);
        if (!p || act > 2) continue;
        const there = Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 0.8,
          turned = f.has('big/wing') && f.age('big/wing') > 0.5 + 0.6 * n;
        f.notes = f.notes.filter((q) => q.key !== 'person:bang' + n);
        f.actor('person:bang' + n, 'resident', p.position, !there ? 'flee' : turned ? (n ? 'head' : 'mouth') : 'bang', there ? face(p.position, turned ? court(-1, -14, 6) : front4(-6, n ? -0.4 : -4.1)) : (was?.yaw ?? 0), { ground: true, far: 150 });
      }
      // A case that is far too heavy, and it will not be left here.
      const drags = people.find((p) => p.id === 'drags');
      if (drags && act < 3 && drags.mode !== 'hide') {
        const was = f.notes.find((q) => q.key === 'person:drags'),
          // When the line comes he lets go of it and runs like the others.
          gone = Math.hypot(drags.position[0] - 3590.8, drags.position[2] + 355.4);
        f.notes = f.notes.filter((q) => q.key !== 'person:drags');
        if (gone < 0.3) f.actor('person:drags', 'resident', drags.position, 'case', 0.7, { ground: true, far: 120 });
        else f.actor('person:drags', 'resident', drags.position, 'flee', was?.yaw ?? 0.7, { ground: true, far: 120 });
      }
      // The child from the pushchair, carried ahead of everybody to the shutter.
      const parent = people.find((p) => p.id === 'parent'),
        before = f.notes.find((q) => q.key === 'person:parent');
      if (parent && act < 3) {
        f.notes = f.notes.filter((q) => q.key !== 'person:parent');
        f.actor('person:parent', 'resident', parent.position, 'child', before?.yaw ?? 0, { ground: true, far: 120 });
      }
      // The starter works beside the door, at the simulated position.
      const starter = people.find((p) => p.id === 'starter');
      if (starter) {
        const besideDoor = Math.hypot(starter.position[0] - STARTER[0], starter.position[2] - STARTER[2]) < 1.2,
          out = f.notes.find((q) => q.key === 'person:starter');
        if (out && besideDoor) out.pose = 'work';
      }
      // Nobody out here stands with their arms hanging: these two cross the whole car park while the wing falls.
      // The way out of the passage looks straight at their starting places.
      // They crouch there until the simulation takes over on the wing cue.
      for (const [i, { from, to }] of CROSS.entries()) {
        const id = 'cross' + i, key = 'person:' + id, p = people.find(q => q.id === id);
        if (!p && act !== 1) continue;
        const was = f.notes.find(q => q.key === key);
        if (was) f.notes = f.notes.filter(q => q.key !== key);
        if (act < 3) f.actor(key, 'resident', p?.position ?? from, !p ? 'cower' : i === 0 ? 'flee' : 'bag', was?.yaw ?? face(from, to), { ground: true, far: 120 });
      }
      // The main breaks where the wing has come down on it.
      const water = f.age('big/quiet');
      if (water > -1 && f.has('big/wing') && f.age('big/wing') > 5) {
        for (let n = 0; n < 5; n++) {
          const t = (f.t * 0.9 + n / 5) % 1;
          f.put('pipe/' + n, 'spume', [PIPE[0] - 1.5 * t + 0.25 * Math.sin(n * 2.4), PIPE[1] + 0.3 + 11 * t - 12.5 * t * t, PIPE[2] - 1.1 * t], { size: 0.9 + 1.5 * t, far: 120 });
        }
        f.put('pipe/foot', 'spume', PIPE, { size: 1.5, far: 120 });
      }
    }
    // Battery lamps over the doors on the ways back from the clubhouse. Without them the last hundred metres are black.
    if (returning)
      for (const [n, at] of ([[3553.2, -29.2, -350], [3568.2, -29.2, -351.6], [3568, -29.2, -338], [3549.6, -29.4, -361]] as Vec3[]).entries()) {
        f.put('back/lamp' + n, 'led', at, { size: 1.2, far: 120 });
        f.light('back/light' + n, f.at(at, 0, -0.3, 0), 1500, 19, 0xffc890, 130);
      }
    // The garden: a low fire, the west door of building 4 wide open and warm, and the torch of the rider who comes towards them.
    if (act === 2 || act === 3) {
      for (const [n, [at, size]] of GARDEN.entries()) {
        f.put('garden/fire' + n, 'blaze', at, { size: size + 0.2 * Math.sin(f.t * 3 + n), far: 170 });
        f.light('garden/glow' + n, f.at(at, 0, 1.7, 0), 850 * flicker(n * 4 + 1), 12, 0xffa046, 170);
      }
      f.put('garden/lamp', 'led', [3554.4, -29.5, -354.2], { size: 1.6, far: 170 });
      f.light('garden/door', [3553.6, -30.2, -353.4], returning ? 350 : 7000, 24, 0xffb765, 170);
      const rides = f.age('flow/rider'), line = rides >= 0 ? passes(rides) : undefined, at = line && rider(f, line.at[0], line.at[2]);
      if (at) {
        const hand = f.at(at.at, -0.55, 2.25, -0.35, at.yaw);
        f.put('flow/pole', 'torchPole', f.at(hand, 0, -0.6, 0), { far: 90 });
        f.put('flow/flame', 'torchFire', hand, { size: 0.7, far: 170 });
        f.light('flow/glow', f.at(hand, 0, 0.4, 0), 2600 * flicker(5), 20, 0xffa040, 170);
      }
    }
    // And over the door of the clubhouse, until they have been in there.
    if (act === 2 && f.active('leads')) {
      f.put('club/lamp', 'led', [3526.7, -29.6, -369.3], { size: 1.2, far: 120 });
      f.light('club/light', [3526.9, -30.1, -369.4], 2100, 13, 0xffc890, 130);
    }
    // The shutter goes up, and the light of a staircase falls out under it.
    const lift = since('wing', 4.6, 1.4);
    // It hangs under the round ceiling lamp of the hall. Eleven centimetres before the wall it once burned a white spot into it, and there was no lamp.
    if (lift > 0 || act > 1) f.light('hallLight', front4(-3.1, 0.1, 0.7 + 1.8 * (act > 1 ? 1 : lift)), (act > 1 ? 3000 + 9000 * clamp(1 - f.elapsed / 3) : 12000 * lift), act > 1 ? 20 : 30, 0xffc27a);
    // For whoever has just been pulled up it is the one warm thing: its light lies on the wet ground as far as his feet.
    if (act === 1 && lift > 0) f.light('hallSpill', front4(1.6, -2.2, 1.7), 9000 * lift, 26, 0xffb765);
    // Rooms burn behind the wing's wall. The flames would come through it: they show once it has torn off.
    const torn = since('wing', 3.2, 1.2);
    if (torn > 0) {
      for (const [n, [a, c, up, size, late]] of ROOMS.entries()) f.put('wingFire' + n, 'blaze', court(a, c, up), { size: size * since('wing', 3.2 + late, 1.2) });
      f.light('wingGlow', court(-1, -21, 7.5), 42000 * torn * flicker(4), 78, 0xffaa4b, 170);
    }
  }

  // The ones who run with them. crowd.ts says who, where and when. Nobody stands and watches: at the first crack they duck, then
  // they run, and only when it is over do they hold on to each other.
  // Keep the neighbours in the lot while even the last friend can turn
  // back to them. The truck and its first turn are still beside the lot.
  if (act === 1 || act === 2 || act === 3 || (act === 4 && f.s.players.some(p => Math.hypot(p.position[0] - 3580, p.position[2] + 355) < 220))) {
    const lens = f.s.players.filter((p) => p.health > 0),
      // Which way somebody goes is worked out where everybody is drawn who has no score of their own.
      turned = new Map(f.notes.filter((q) => q.key.startsWith('person:')).map((q) => [q.key.slice(7), q.yaw])),
      quiet = f.has('big/quiet') || act > 1,
      crack = f.age('big/corner') - 1.3,
      danger = f.has('big/wing') ? court(-1, -16, 6) : court(9, 3, 6),
      actor = (id: string, place: Vec3, pose: Pose, yaw: number, rest = {}) => {
        f.notes = f.notes.filter((q) => q.key !== 'person:' + id);
        f.actor('person:' + id, id === guide ? 'courier' : 'resident', place, pose, yaw, { ground: true, far: 130, ...rest });
      };
    for (const p of people) {
      const n = p.id === 'mate' ? 0 : p.id.startsWith('runner') ? Number(p.id.slice(6)) + 1 : -1,
        way = turned.get(p.id) ?? 0,
        toDanger = face(p.position, danger);
      // Only the friend goes on to the truck. Those in cover stay below.
      if (act === 4 || (act === 3 && p.id !== guide)) continue;
      if (p.id === 'pullsUp') {
        // An arm for whoever lies there, and then on to the light with him.
        const t = f.age('big/quiet'), low = lens.map((q) => ({ q, d: Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) })).sort((a, b) => a.d - b.d)[0];
        if (act === 1 && low?.q.floored && low.d < 1.6 && t > 0 && t < 3) actor(p.id, p.position, 'haul', face(p.position, low.q.position));
        else {
          // She drops the reaching arm as she turns back to the shutter.
          const [stopped, heading] = trail(f, p.id, p.position);
          actor(p.id, p.position, stopped ? 'wait' : 'flee', stopped ? way : heading);
        }
      } else if (p.id.startsWith('pulls')) actor(p.id, p.position, 'urge', way);
      // The one who runs ahead of them to the clubhouse, looks round and waves.
      if (p.id === 'ahead') actor(p.id, p.position, still0(f, p.id, p.position) ? 'beckon' : f.t % 3.4 < 1.7 ? 'urge' : 'flee', way);
      if (n < 0) continue;
      // Keep the crossing on the pavement. The usual space left ahead
      // of a player can push these two sideways into the brickwork.
      if (act === 1 && !f.has('big/corner') && (p.id === 'runner2' || p.id === 'runner4')) continue;
      const [still, course] = trail(f, p.id, p.position);
      // While somebody fights near he keeps his head down, where the way goes on.
      if (p.id === guide && still && ((act === 2 && p.mode === 'hide') || lens.some((q) => q.aiming) || (act === 2 && f.elapsed < 40 && fights(f, p.position)))) {
        actor(p.id, p.position, 'cower', course);
        continue;
      }
      // Before the wall goes and whenever they have fallen behind: he stands still, looks back and shows the way he was going.
      if (p.id === guide && still && (act > 1 || !f.has('big/corner'))) {
        const { pose, yaw, rightHand } = direct(p.position,course);
        actor(p.id, p.position, pose, yaw, { rightHand });
        continue;
      }
      if (p.id === guide && f.has('big/front')) {
        // Runs ahead, looks round for them, waves them on. At the shutter a fist, a shout, and then the back against it.
        const at = Math.hypot(p.position[0] - GUIDE[0], p.position[2] - GUIDE[2]) < 2.2,
          near = lens.some((q) => Math.hypot(q.position[0] - p.position[0], q.position[2] - p.position[2]) < 9);
        // Between the narrow walls behind the shutter there is no room for more.
        if (act > 1) actor(p.id, p.position, f.t % 4 < 1.6 ? 'urge' : 'flee', way);
        else if (still && !f.has('big/slab') && !at) actor(p.id, p.position, 'beckon', face(p.position, court(-2.4, 6.8)));
        else if (!at) actor(p.id, p.position, f.t % 3.4 < 1.5 ? 'urge' : 'flee', way);
        else if (quiet) actor(p.id, p.position, near ? 'point' : 'beckon', face(p.position, front4(6, -2.1)), near ? { rightHand: front4(-6, -2.4, 1.4) } : {});
        else if (f.has('big/wing')) actor(p.id, p.position, 'against', face(p.position, danger));
        else actor(p.id, p.position, f.age('run/locked') > 1.6 && f.t % 5 < 2.2 ? 'beckon' : 'bang', f.age('run/locked') > 1.6 && f.t % 5 < 2.2 ? face(p.position, front4(6, -2.1)) : face(p.position, front4(-6, -2.1)));
        continue;
      }
      const there = Math.hypot(p.position[0] - DOORSTEP[n][0], p.position[2] - DOORSTEP[n][2]) < 1.4;
      if (quiet && there) {
        const pose = DOOR_POSES[n],
          place = p.position;
        actor(p.id, place, pose, pose === 'pace' ? toDanger + (Math.cos(f.t * 0.27) > 0 ? -Math.PI / 2 : Math.PI / 2) : toDanger + [0.5, -0.4, 0.6, 0.35, -0.7, 0.9, 0.2, -0.5, 0.7][n]);
      } else if (crack < 0) actor(p.id, p.position, 'wait', way);
      else if (n === 3 && people.some((q) => q.id === 'runner3') && f.has('big/front')) actor(p.id, p.position, 'lead', way);
      // The leader can already be round the partition. Keep the follower on the route he actually walked.
      else if (n === 4 && f.has('big/front')) actor(p.id, p.position, 'led', turned.get('runner2') ?? way);
      else actor(p.id, p.position, n - 1 === ROOTED && !f.has('big/front') ? 'frozen' : 'startle', crack < 1.6 || (f.has('big/wing') && !quiet && f.age('big/wing') < 2.4) ? toDanger : way);
    }
    // Round the corner they stay low until it is over: back to the wall, arms over the head, hands on somebody's shoulder.
    for (const [n, id] of [...Object.keys(IN), ...Object.keys(OUT)].entries()) {
      const p = people.find((q) => q.id === id);
      if (p?.mode === 'hide' && (act < 3 || id.startsWith('cross'))) actor(id, p.position, LOW[n % LOW.length], face(p.position, id in IN ? front4(-20, -8 + (n % 3)) : front4(3 + (n % 2), -30)));
    }
    // The nameless ones between the passage and the shutter. Never fewer than eight in the picture.
    const file = filePastClub((cue) => f.age(cue));
    for (const [n, r] of RUNNERS.entries()) {
      if (act >= 3 && !f.has('big/wing') && !f.has('big/quiet')) continue;
      // Those of the way to the clubhouse begin with a signal and not with a step, and may have set out a second before it.
      const later = r.step.startsWith('flow/'),
        t = f.age(later ? r.step : 'big/' + r.step);
      // Before their turn some of them are there already, low, and get up when it comes.
      const low = crouches(n), begins = Math.max(r.from, 0);
      if (low && t < begins) {
        if (!low.since || f.age(low.since) >= 0) f.actor('flee/' + n, r.old ? 'elder' : 'sprinter', low.at, LOW[n % 3 === 1 ? 3 : 0], low.yaw + 0.5 * Math.sin(n * 2.4), { ground: true, far: 130 });
        continue;
      }
      if (t < 0 && (later || f.age('big/slab') < 0)) continue;
      const q = runner(n, t < 0 ? -99 : t, file[n]);
      if (!q) continue;
      if (low && t < begins + 1.2) { const k = 1 - (t - begins) / 1.2; q.at = [q.at[0] + low.off[0] * k, q.at[1], q.at[2] + low.off[1] * k]; }
      const other = r.help === undefined ? undefined : runner(r.help, t),
        // They keep their running gait. Crossing the fire or a close horse brings a
        // forearm up for a stride. Leave both hands free for the people helping.
        lot = r.step === 'lot' || r.step === 'wing',
        mount = lot && q.doing === 'flee' ? rider(f, q.at[0], q.at[2])?.at : undefined,
        cover = lot && q.doing === 'flee' && (BURNS.some(([, at, before, , late]) =>
          (before > 0 || f.age('big/lot') > 3.6 + late) && Math.hypot(at[0] - q.at[0], at[2] - q.at[2]) < 6)
          || (r.way === 'across' && Math.abs(q.at[0] - 3587) < 4)
          || (mount && Math.abs(mount[1] - q.at[1]) < 2 && Math.hypot(mount[0] - q.at[0], mount[2] - q.at[2]) < 4)),
        pose: Pose = cover ? 'startle' : q.doing === 'falls' ? 'trip' : q.doing === 'down' ? 'trip' : q.doing === 'up' ? 'hauled' : q.doing === 'pulls' ? (other?.doing === 'up' ? 'haul' : 'help') : (n + Math.floor(f.t / 1.7)) % 5 === 0 ? 'urge' : 'flee';
      f.actor('flee/' + n, r.old ? 'elder' : 'sprinter', q.at, pose, q.doing === 'pulls' && other ? face(q.at, other.at) : q.yaw, { ground: true, far: 130 });
    }
  }
  if (returning || act === 3) {
    f.put('porch/lamp', 'led', [3506.45, -29.6, -368.52], { size: 1.4, far: 100 });
    f.light('street/door', [3506.4, -30, -368.4], 1850, 12, 0xffd9a3);
    f.light('porch', [3503.5, -30, -371], 640, 10, 0xffd9a3);
  }

  if (act === 4 && truck) {
    const friend = f.notes.find((n) => n.key === 'person:' + guide);
    if (friend && Math.hypot(friend.position[0] - truck.position[0], friend.position[2] - truck.position[2]) < 10) {
      const yaw = face(friend.position, truck.position);
      const rightHand: Vec3 = [friend.position[0] - 0.86 * Math.sin(yaw), friend.position[1] + 1.4, friend.position[2] - 0.86 * Math.cos(yaw)];
      Object.assign(friend, { role: 'courier', pose: 'point', yaw, rightHand });
    }
  }
  if (act === 3 || act === 4) {
    // The existing street lamp casts across the open mouth of Aquarena.
    f.light('gate/west', [3470.5, -28.9, -413.8], 18400, 19, 0xffe1a6, 105);
    f.light('gate/merge', [3459.8, -30.55, -410.6], 9900, 15, 0xffe6ac, 90);
    f.light('gate/curve', [3450.4, -30.45, -404.6], 7900, 14, 0xffe6ac, 90);
  }
  // In the mist the back of the departing car reads before its body does.
  if (act === 4) {
    // Vehicle tags live on the host. Resolve the setup slot from the mission
    // declaration instead of assuming that a sedan follows the first bus.
    const slot = f.m.setup?.filter(a => 'vehicle' in a).findIndex(a => a.tag === 'escape') ?? -1;
    const car = f.s.vehicles[slot];
    if (car?.kind === 'sedan' && car.health > 0) {
      const yaw = 2 * Math.atan2(car.rotation[1], car.rotation[3]);
      const braking = Math.hypot(...car.velocity) < 4;
      for (const side of [-1, 1]) {
        // Light the lenses and the road behind them. The amber discs used to sit inside the boot.
        const [x, y, z] = side < 0 ? SPECS.sedan.points.tailL : SPECS.sedan.points.tailR;
        f.put('escape/tail' + side, 'ledRed', f.at(car.position, x, y, z, yaw), { size: braking ? 2.1 : 1.65, color: 0xff1a0c, far: 100 });
        f.light('escape/stop' + side, f.at(car.position, x, y, z + 0.35, yaw), braking ? RED : 820, 7, 0xff2009, 100);
      }
      f.light('escape/head', f.at(car.position, 0, 0.92, -6, yaw), 4600, 22, 0xffdfb5, 100);
    }
  }
  // The road. Each sight stays where it is, so it can be seen again in the mirror.
  if (f.has('road/house') && act >= 4) {
    // The end of the block by the river is burning, from the ground to the roof.
    f.put('houseFireA', 'blaze', [3313.5, -31.4, -268.5], { size: 5 });
    f.put('houseFireB', 'blaze', [3319, -26.2, -262], { size: 7 });
    f.put('houseFireC', 'blaze', [3327, -25.6, -255], { size: 6 });
    f.light('houseGlow', [3307, -27, -274], 5200 + 900 * Math.sin(f.t * 11) + 600 * Math.sin(f.t * 17.3), 46, 0xffaa4b, 170);
  }
  if (f.has('road/family') && (act === 3 || act === 4)) {
    for (const p of people.filter((q) => q.id === 'father' || q.id === 'daughter')) {
      const me = f.s.players[0]?.position ?? p.position,
        near = Math.hypot(me[0] - p.position[0], me[2] - p.position[2]) < 60;
      f.notes = f.notes.filter((n) => n.key !== 'person:' + p.id);
      f.actor('person:' + p.id, 'resident', p.position, f.has('road/overrun') ? 'cower' : near && p.id === 'father' ? 'help' : 'bag', face(p.position, me), { far: 110, ground: true });
    }
    // Their engine is running, and the boot is open. Three seconds after the riders come it burns.
    const late = f.age('road/overrun');
    f.light('theirLamps', road(FAMILY + 8, 7).at.map((v, i) => v + (i === 1 ? 0.9 : 0)) as [number, number, number], late > 3.1 ? 0 : 900, 18, 0xffe6bd, 150);
    if (late > 3.2) {
      f.put('theirFire', 'blaze', road(FAMILY + 4, 7).at, { size: 3.4, far: 260 });
      f.light('theirGlow', f.at(road(FAMILY + 4, 5).at, 0, 2.4, 0), 9000 + 1500 * Math.sin(f.t * 13), 34, 0xffaa4b, 200);
    }
  }
  if (act >= 4) {
    const flame = (n: number) => 0.84 + 0.1 * Math.sin(f.t * 11 + n) + 0.07 * Math.sin(f.t * 18 + n * 2),
      above = (s: number, side: number, up: number) => f.at(road(s, side).at, 0, up, 0);
    // The bar on the roof of the patrol car, abandoned in the wet grass. Red, blue, and nobody there.
    if (f.has('road/patrol')) {
      const turn = f.t * 7;
      f.light('bar1', f.at(above(232, 4, 1), Math.sin(turn) * 1.6, 0, Math.cos(turn) * 1.6), 2600, 30, 0xff2418, 220);
      f.light('bar2', f.at(above(232, 4, 1), -Math.sin(turn) * 1.6, 0, -Math.cos(turn) * 1.6), 2600, 30, 0x2a55ff, 220);
    }
    // What the stone has left: a car across the lane, and it burns.
    const hit = f.age('road/stone1') - 1.9;
    if (hit > 0) {
      f.put('hitFire', 'blaze', road(457, 1.4).at, { size: Math.min(3.6, 1 + 2 * hit), far: 240 });
      f.light('hitGlow', above(457, 1.4, 2.6), 11000 * flame(1), 38, 0xffaa4b, 220);
    }
    // A city bus across the right lane. It burns from the engine at the back, so the light shows which end is shorter.
    if (f.has('road/bus')) {
      f.put('busFireA', 'blaze', above(981, 7.6, 1.2), { size: 5, far: 300 });
      f.put('busFireB', 'blaze', above(984, 6.4, 2.4), { size: 3.2, far: 300 });
      f.light('busGlow', above(980, 6.4, 4), 15000 * flame(3), 46, 0xffaa4b, 240);
    }
    // The pumps: one burns, then all of them go, and the roof over them is a torch.
    if (f.has('road/shop')) {
      const all = f.age('road/pumps');
      f.put('pumpFire', 'blaze', road(1083, -15).at, { size: all > 0 ? 9 : 3, far: 300 });
      if (all > 0.2) f.put('pumpFire2', 'blaze', above(1090, -17, 3), { size: 7, far: 300 });
      f.light('pumpGlow', above(1080, -11, 5), (all > 0 ? 42000 - 20000 * clamp(all / 3) : 6000) * flame(5), all > 0 ? 70 : 36, 0xffaa4b, 300);
    }
    // The host has torches. Through the haze one sees them long before the men, row behind row, up to the edge of the town.
    if (f.has('road/host'))
      for (let row = 0; row < 7; row++)
        for (let n = 0; n < 9; n++) {
          const sway = Math.sin(f.t * 5 + row * 3 + n * 7);
          f.put('host' + row + '/' + n, 'led', [2512 - row * 17 + ((n * 5) % 7), -28.7 + 0.08 * sway + row * 0.25, -458 + n * 10 + ((row * 3) % 5)], { size: 0.5 + 0.06 * sway, far: 420 });
        }
    // Look down the road with them.
    for (const p of people)
      if (p.id.startsWith('flees')) {
        f.notes = f.notes.filter((q) => q.key !== 'person:' + p.id);
        f.actor('person:' + p.id, 'resident', p.position, 'flee', road(690).yaw, { ground: true, far: 160 });
      }
  }
  // Somebody hit the hazard lights before they ran.
  if (f.has('road/jam') && f.t % 1.1 < 0.55) {
    const left = f.s.vehicles.find((v) => Math.hypot(v.position[0] - 2784, v.position[2] + 367) < 9);
    if (left) f.light('hazards', f.at(left.position, 0, 0.9, 0), 420, 13, 0xff8a1e, 120);
  }

  // One arrow, a hand deep in the steel door beside the passage, and one in the wall next to it.
  f.put('arrowInDoor', 'arrow', [3504.439, -30.495, -280.924], { pitch: 1.76, yaw: 0.8 });
  f.put('arrowInWall', 'arrow', [3503.66, -29.573, -280.124], { pitch: 1.64, yaw: 0.72 });

  // The first stone, in the air for as long as somebody needs to look up.
  const thrown = f.age('moment/stone');
  if (thrown >= 0 && thrown < 1.8) {
    const t = clamp(thrown / 1.8),
      from = f.at('corner', -60, 0, -95),
      p = mix(from, f.at('corner'), t);
    f.put('firstStone', 'rock', [p[0], p[1] + 62 * t * (1 - t) * (1.2 - 0.4 * t), p[2]], { size: 2.6, roll: t * 9, pitch: t * 5 });
  }
  // It lands, and the house feels it: the lamps swing and falter, dust comes off the ceilings, and whoever leads the way ducks.
  const struck = thrown - 1.8;
  if (struck >= 0 && struck < 4 && act <= 1) {
    const rest = Math.exp(-struck * 0.9), swing = Math.sin(struck * 5.2) * 0.34 * rest,
      lit = 1 - rest * (struck < 0.12 ? 0.95 : 0.3 + 0.3 * Math.sin(struck * 37) * Math.sin(struck * 13));
    for (const n of f.notes) {
      if (n.model === 'light' && /^(flat|gallery|stairs|kitchen|exit)\//.test(n.key)) {
        n.cd = (n.cd ?? 0) * lit;
        n.position = [n.position[0] + swing, n.position[1], n.position[2] + swing * 0.6];
      } else if (n.key === 'person:' + guide && struck < 1.5) n.pose = 'startle';
    }
    for (const p of f.s.players) if (p.health > 0) for (let i = 0; i < 5; i++) {
      const u = clamp((struck - i * 0.13) / 2.4), turn = i * 2.4 + p.id;
      if (u > 0 && u < 1) f.put(`struck${p.id}/${i}`, 'dust', [p.position[0] + Math.sin(turn) * (1.2 + i * 0.4), p.position[1] + 2.55 - 1.7 * u * u, p.position[2] + Math.cos(turn) * (1.2 + i * 0.4)], { size: 0.5 + 0.8 * u });
    }
  }
};
