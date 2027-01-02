import { Euler, Vector3 } from 'three/webgpu';
import { SOCKETS } from '../../combat/sockets.ts';
import { WAYS } from '../../../../content/missions/12-quiet-floor/hold.ts';
import { fireCourse } from '../../../../content/missions/12-quiet-floor/well.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { inWing } from '../../../../content/missions/12-quiet-floor/door.ts';
import { areas, BAR, BROTHERS, COPYISTS, GRILLES, leaves, low, NOVICES, TURNS, WICKS } from '../../../../content/missions/12-quiet-floor/places.ts';
import { clamp, mix, type Frame, type Score } from '../score.ts';
import { SWITCH } from '../levers.ts';
import { fire } from './12-fire.ts';
import { life } from './12-life.ts';
import { COPY_DESKS, HOUSE, rooms } from './12-rooms.ts';

const mount = new Vector3(), turn = new Euler(0, 0, 0, 'YXZ');
const WARM = 0xffa54a, moving = new Course(fireCourse);
/** After the bell nobody up there has a light any more, until they think that you have gone. */
export const dark = (f: Frame) => f.has('fire/line') || f.has('alkek/dark') && f.age('alkek/dark') >= 0 && !(f.has('alkek/candles') && f.age('alkek/candles') < f.age('alkek/dark'));
const flicker = (t: number, k: number) => 0.86 + 0.09 * Math.sin(t * 9 + k * 4) + 0.05 * Math.sin(t * 23 + k);
/** A candle on a table: a pool of light of three metres and nothing beyond it. Every one of them is a man. */
function candle(f: Frame, key: string, at: Vec3, cd = 34, radius = 5.5, shadow?: boolean) {
  f.put(key, 'lamp', at);
  f.put(key + 'wick', 'flame', f.at(at, 0, 0.18));
  if (!f.s.lightsOut && cd > 0) f.put(key + 'fire', 'light', f.at(at, 0, 0.42), { cd: cd * flicker(f.t, at[0]), radius, color: WARM, shadow });
}

// Deep in the reading room two slabs separate the lens from the tiny
// props on seven. The windows still need the lights when seen from outside.
function onFour(f: Frame) {
  if (!f.eye) return false;
  const [x, y, z] = f.eye;
  return Math.abs(y - 14.5) <= 2.65 && x > -427 && x < -390 && z > 3 && z < 55;
}

// The alarm puts out the monks' own lights. Two low wicks left between
// the terminals on four pick out the drying pages. The school desks in
// alkek/fixtures.json are 3.4 by 1.18 m, the rounded top is 747 mm high.
export function schoolWicks(f: Frame, hp: ArrayLike<number>, base: number) {
  if (f.s.lightsOut || f.has('fire/line') || !onFour(f)) return;
  for (const [panel, x, z] of SCHOOL) if (hp[base + panel]) {
    // Leave the shadow maps to the beam and the men approaching it.
    candle(f, 'school/' + panel, [x, 13.747, z], 8, 4.8, false);
  }
}
const SCHOOL = [[2403, -411.358, 16.183], [2410, -402.238, 38.134]] as const;

function bell(f: Frame) {
  if (f.has('fire/bell')) return;
  const strike = f.age('alkek/bell'), cut = f.has('rope/cut') || f.has('rope/shot');
  const roll = strike < 0 ? 0 : 0.5 * Math.exp(-strike * 0.3) * Math.sin(strike * 6);
  f.put('bronze', 'bronze', [-396.6, 14.75, 16.1], { roll, size: 1.94 });
  if (cut) {
    // Fifteen metres of it, on the floor.
    for (let i = 0; i < 4; i++) f.put('coil' + i, 'rope', [-396.6 + 0.5 * Math.cos(i * 1.6), -2.9 + i * 0.03, 16 + 0.5 * Math.sin(i * 1.6)], { pitch: 1.5, yaw: i * 1.6 });
    return;
  }
  for (let i = 0; i < 9; i++) f.put('rope' + i, 'rope', [-396.6 + Math.sin(roll) * (9 - i) * 0.12, 13.6 - i * 1.9, 16], { roll: roll * 0.4 });
  if (!dark(f)) f.light('ropeLight', [-396, 13.9, 17.5], 60, 6, WARM);
}

/** Where the way goes on somebody has left a light: at every turn of the stairs, upwards until the list is taken, and downwards from then on. Never in the middle of floor 5. */
const UPWARDS: Vec3[] = [...TURNS.map(([x, y, z]): Vec3 => [x - 0.7, y, z < 0 ? z - 1 : z > 5 ? z - 0.9 : z + 0.6]), [-384.2, 15.2, 90], [-400.2, 17.4, 4.2]];
const FOYER: Vec3[] = [[-402.3, 3.18, 22.2], [-396.9, 3.18, 18.9]];
const DOWNWARDS: Vec3[] = [[-433.4, 21.8, 7.8], [-431.4, 17.4, 7.6], [-420.8, 14.83, 92.8], [-420.8, 8.91, 89.8], [-420.8, 3.18, 86.8]];
function guides(f: Frame) {
  const party = f.s.players.filter((p) => p.health > 0);
  // The fire puts out the candles. The battery lights in the south stair stay on.
  if (f.is('door')) {
    for (const [i, at] of DOWNWARDS.entries()) if (i >= 2 || party.some(({ position: [, y] }) => y >= at[1] - 0.3))
      f.light('emergency' + i, f.at(at, 0, 1.6), 370, 7, 0x93ffe0);
    // The stair lights are hidden behind the stacks at the landing. Pick out
    // the next open aisle at eye level, including for anyone on floor five.
    for (const [i, at] of ([[-402, 13, 39], [-405, 13, 58], [-409, 13, 77], [-404, 17.4, 60]] as Vec3[]).entries())
      if (party.some(({ position: [, y, z] }) => Math.abs(y - at[1]) < 1 && z < at[2] - 1))
        f.light('exitAisle' + i, f.at(at, 0, 1.6), 420, 8, 0x93ffe0);
    f.light('cornerSouth', [-417, 14.9, 86], 570, 9, 0x93ffe0);
    f.light('lobbyTurn', [-416, 5, 70], 460, 9, 0x93ffe0);
  }
  // Light only the landing ahead on this flight. The emergency bulbs survive the alarm.
  if (f.is('quiet', 'dark')) {
    for (const [i, at] of TURNS.entries()) {
      const climbing = party.some(({ position: [, y] }) => y >= at[1] - 3.25 && y < at[1] + 0.3);
      if (climbing) f.light('landing' + i, f.at(at, 0, 1.4), 380, 6, dark(f) ? 0x93ffe0 : WARM);
    }
  }
  if (f.is('dark')) {
    // Keep the listening room dark. A narrow glow from the open north stair is visible between the stacks.
    if (party.some(({ position: [, y] }) => y < 19)) f.light('northTurn', [-399, 18.6, 5], 410, 6, 0x93ffe0);
  }
  if (f.is('quiet')) {
    // The bell stairs end on four. The next flight is at the opposite end of the stacks.
    for (const [i, at] of ([[-405, 14.8, 33], [-405, 14.8, 58], [-391, 14.8, 81], [-385, 16.4, 89]] as Vec3[]).entries())
      if (party.some(({ position: [, y, z] }) => y > 11.8 && y < 16.6 && z < at[2] + 1))
        f.light('southAisle' + i, at, 310, 9, dark(f) ? 0x93ffe0 : WARM);
  }
  if (dark(f)) return;
  for (const [i, at] of (f.has('list/taken') ? DOWNWARDS : UPWARDS).entries()) {
    const ahead = f.has('list/taken') || party.some(({ position: [, y] }) => y < at[1] + 0.4);
    if (ahead) candle(f, 'guide' + i, at, 22, 5);
    else f.put('guide' + i, 'lamp', at);
  }
  // Twenty metres from the north door to the stairs, round two corners, and
  // not one flame in sight of either. One at the end of the passage, one at the foot.
  // From the threshold itself one sees neither, so a lamp over the desk inside shows through the door, the next one hangs
  // round the corner, and all of them burn high until somebody has reached the stairs.
  const near = f.is('quiet') && !f.s.players.some((p) => p.health > 0 && p.position[2] < 21 && p.position[1] > 2.4);
  if (near) for (const [i, at] of ([[-406.8, 4.3, 30.5], [-403, 4.3, 30.5]] as Vec3[]).entries()) f.light('within' + i, at, 470 * flicker(f.t, i), 7, WARM);
  // At the foot of the stairs it was dark upwards. One over the first landing, seen all the way from the passage, until somebody stands on it.
  if (f.is('quiet') && !f.s.players.some((p) => p.health > 0 && p.position[1] > 5.5 && p.position[2] < 32)) f.light('within2', [-397, 7.6, 12.6], 850 * flicker(f.t, 2), 8, WARM);
  if (!f.has('list/taken') && party.some(({ position: [, y] }) => y < 5.5)) for (const [i, at] of FOYER.entries()) candle(f, 'foyer' + i, at, near ? 420 : 90, 6);
}

function house(f: Frame) {
  const out = dark(f);
  bell(f);
  guides(f);
  if (!out) {
    for (const [i, b] of BROTHERS.entries()) {
      const wick = WICKS.find((w) => w.of === b.id);
      // Whoever walks carries his light with him. The engine draws that one.
      if (b.way || (!wick && !b.lamp && i % 2)) continue;
      const [x, y, z] = b.at, own = b.id === 'atlas', h = low(b) ? 0.02 : own ? 0.8 : 0.74;
      // Between the shelves no desk stands but the one he has brought. The others sit at those of the house.
      if (own) f.put('table' + b.id, 'table', [x - Math.sin(b.yaw) * 0.67, y, z - Math.cos(b.yaw) * 0.67], { yaw: b.yaw });
      const at: Vec3 = [x - Math.sin(b.yaw) * 0.8, y + h, z - Math.cos(b.yaw) * 0.8];
      // Put out, the lamp still stands there.
      if (wick && !f.active(wick.id)) f.put('desk' + b.id, 'lamp', at);
      else candle(f, 'desk' + b.id, at, b.lamp ? 46 : 26);
      if (!low(b)) f.put('page' + b.id, 'ledger', [x - Math.sin(b.yaw) * 0.62 + 0.3, y + h + 0.02, z - Math.cos(b.yaw) * 0.62], { yaw: b.yaw, size: 0.8 });
    }
    // The stair is the only way that is lit all the way up.
    for (const [i, at] of ([[-399, 3.24, 19.6], [-399, 8.66, 20.4], [-394.4, 13.06, 21.4], [-406, 3.24, 31.8]] as Vec3[]).entries()) candle(f, 'step' + i, at, 22, 5);
  }
  if (onFour(f)) return;
  // Seven: a room full of candles, seen from the whole Quad.
  const lit = !out || f.is('candles');
  // Two have a writing stand. The others leave their things at their
  // feet, clear of the opening through which the beam falls.
  for (const [i, [x, y, z, yaw]] of COPYISTS.entries()) {
    const desk = COPY_DESKS.get(i), size = desk ? 0.62 : 0.9;
    const at = desk ? f.at(HOUSE.at, desk[0], y + 0.735, desk[1], HOUSE.yaw) : f.at([x, y, z], 0, 0, -0.57, yaw);
    const lamp = f.at(at, desk ? -0.13 : -0.25, 0, 0, yaw);
    f.put('stool' + i, 'crate', [x, y, z], { yaw, size: 0.62 });
    if (lit) candle(f, 'seven' + i, lamp, 60, 7);
    else f.put('seven' + i, 'lamp', lamp);
    f.put('book' + i, 'ledger', f.at(at, 0.016, 0.011 * size, 0, yaw), { yaw, size });
    // The tip and feather rest across the page when the writer gets up.
    if (i !== 5 || !f.is('candles')) f.put('quill' + i, 'quill', f.at(at, 0.04, 0.09 * size, 0.02, yaw), { yaw, roll: -1.04, size: 0.78 * size });
  }
  if (lit) {
    for (const [i, at] of ([[-389, 28.6, 6], [-388, 28.6, 14], [-387, 28.6, 22], [-386, 28.6, 30], [-400, 28.8, 10], [-400, 28.8, 24]] as Vec3[]).entries()) f.light('glow' + i, at, 420 * flicker(f.t, i), 12, WARM, 260);
  }
  f.put('lectern', 'readingDesk', f.at('list', 0, -0.9));
  if (f.active('list')) {
    f.put('list', 'nameBook', f.at('list', 0, 0.03), { pitch: -0.3 });
    f.light('listLight', f.at('list', 0.4, 0.9), f.is('dark') ? 560 : 95, 6, 0xffc27a);
  }
}

// The steps have two landings and a cross slope. A constant grade
// put some of the light sources two metres above their lanterns.
const stepHeights = [-3.69, -3.69, -3.69, -3.69, -3.01, -2.6, -1.48, -1.06, -0.94, -0.49, 0.85, 1.35, 2.68, 3.18, 3.18, 3.18];
function steps(f: Frame) {
  // The brighter wicks climb the north side towards the open door.
  const arriving = f.is('candles') ? 1 : f.is('quiet') ? clamp(1 - f.elapsed / 3) : 0;
  for (const [i, y] of stepHeights.entries()) {
    const t = Math.floor(i / 2) / 7, s = i % 2 ? 1 : -1;
    const at: Vec3 = i === 3 ? [-361.18, y, 45.16] : [-357 - t * 31, y, 41.5 + t * 3.6 + s * 4.4];
    f.put('stepCandle' + i, 'lamp', at, { ground: true });
    const wick = f.at(at, 0, 0.18), lit = i === 0 || i === 6 || i === 10 || i === 12 || i === 14;
    if (lit) f.put('stepWick' + i, 'flame', wick, { far: 65 });
    const power = lit ? 30 + 480 * arriving : 30;
    if (arriving || f.is('door', 'names', 'complete')) f.light('stepFire' + i, wick, power * flicker(f.t, i), 6.5, WARM, 170);
  }
  // From the head of the steps the wall hides the north entrance.
  // Turn the existing pools of light round the corner, stopping at
  // the threshold instead of carrying straight past both doors.
  const approach: Vec3[] = [[-393, 5.6, 42], [-400.5, 5.1, 37.5], [-405.5, 5.1, 34.5]];
  // Either entrance ends the approach. Never call the party back to the north door.
  // Whoever retries `quiet` begins on the steps outside and needs them as much as the first time.
  if (f.is('candles') || (f.is('quiet') && !f.s.players.some((p) => p.health > 0 && inWing(p.position)))) for (const [i, at] of approach.entries()) f.light('under' + i, at, (510 + 65 * i) * flicker(f.t, i), 9, WARM, 190);
}
function door(f: Frame) {
  const [x, , z] = BAR, open = f.has('door/opens'), ringing = f.has('door/alarm') && !open;
  if (f.s.course) moving.state = f.s.course;
  // Two leaves of steel, on their hinges. The panel that holds them shut is as thick as they are and not drawn; the lock on the right one is.
  for (const { id, blocks } of leaves) { const pose = moving.poseAt(moving.piece(id), f.s.tick); f.put(id, 'exitLeaf', toWorld(pose, [blocks[0].at[0], -1.4, 0]), { yaw: Math.atan2(pose.r[6], pose.r[8]) }); if (id === 'exitLeaf1') f.put('exitLock', ringing ? 'exitLockLit' : 'exitLock', toWorld(pose, [blocks[0].at[0], 0.62, 0.026]), { yaw: Math.atan2(pose.r[6], pose.r[8]) }); }
  for (const [i, { at }] of GRILLES.entries()) f.put('grille' + i, 'lobbyGrille', at, { yaw: 0.139 });
  // A table on its side in one of the ways into the lobby. It gives a little with every blow, and then it is two halves on the floor.
  for (const { id, bar } of WAYS) {
    const stands = f.age(`bar/${id}/stands`), broken = f.age(`bar/${id}/breaks`);
    if (!bar || stands < 0) continue;
    const u = clamp(stands / 0.5), v = broken < 0 ? 0 : clamp(broken / 0.35), jolt = broken < 0 && f.recent(`hold/${id}/knocks`, 5) ? 0.05 * Math.max(0, Math.sin(f.t * 9)) : 0;
    f.put('bar/' + id, 'table', f.at(bar, jolt, 0.42 * (1 - v)), { yaw: 1.57, roll: (1.5 + jolt) * u * (1 - v * 0.9), ground: false });
  }
  // Everything else in the building burns yellow. This is the only thing with a battery.
  f.put('exitSign', 'led', [x, 6.5, z + 0.13], { size: 6 });
  f.light('exitGreen', [x, 6.2, z + 0.73], ringing ? 0 : f.is('door') ? 480 : 15, 8, 0x4dff8a);
  if (ringing) {
    const on = Math.sin(f.t * 9) > 0;
    f.light('alarmRed', f.at('lock', 0, 0.12, 0.4), on ? 480 : 100, 8, 0xff2a18);
  }
  if (f.active('cable') || f.has('cable/cut')) f.put('cable', f.has('cable/cut') ? 'alarmPostCut' : 'alarmPost', f.at('cable', 0, -1.02), { yaw: -1.57 });
  if (f.active('cable')) {
    f.light('cableLed', f.at('cable', 0, 0.02, -0.15, -1.57), 5, 2, 0x4dff8a);
  }
  // It hangs there before anybody asks for it and after it, with its lever where a hand has left it.
  const base = f.at('switch', 0, -1);
  f.put('switchBox', 'switchGear', base);
  f.handled('switchHandle', 'switchLever', { use: 'switch', done: f.has('door/off'), ...SWITCH, pose: (k) => ({ position: f.at(base, 0, 1.18, -0.186), pitch: 0.9 - 1.8 * k }) });
  if (f.active('switch')) f.light('switchRed', f.at('switch', 0, 0.4), 60 * (0.6 + 0.4 * Math.sin(f.t * 9)), 6, 0xff2a18);
}

export const quietFloor: Score = (f) => {
  house(f);
  rooms(f);
  life(f, dark(f));
  fire(f);
  steps(f);
  door(f);
  const names = f.is('names', 'complete');
  // One lamp on a bench, and four people round it.
  f.put('benchSeat', 'lawnBench', f.at('bench', 0, -0.8, 0));
  f.put('benchLamp', 'lamp', f.at('bench', -0.30, -0.30, 0.1));
  if (names) {
    // It is the lamp on the bench that burns, and no second one in the air above it. Its light reaches their faces from a hand higher.
    f.put('benchWick', 'flame', f.at('bench', -0.30, -0.12, 0.1));
    f.light('benchWickfire', f.at('bench', -0.30, 0.88, 0.1), 60 * flicker(f.t, f.at('bench')[0]), 6, WARM);
    const turn = f.age('names/read');
    f.put('roll', 'nameRoll', f.at('bench', 0.02, -0.31, -0.1), { yaw: 0.06 });
    f.put('leaf', 'nameLeaf', f.at('bench', -0.1, -0.29, -0.1), { yaw: 0.06, roll: turn < 0 ? 0 : 3 * clamp(turn / 2.4) });
  }
  // The lens is underneath the barrel. Keep its case and reflected light on
  // the same animated socket, including on stairs and during a weapon change.
  // At the bench they read by the lamp that stands there. Their own swept over the page and turned it from gold to blue.
  if (!f.is('complete')) for (const me of f.s.players) {
    const gun = f.weapon?.(me.id);
    if (!gun?.visible || !gun.parent?.visible || me.health <= 0) continue;
    const [, bore, tip] = SOCKETS[me.weapon].muzzle;
    if (bore < 0.03) continue;
    gun.updateWorldMatrix(true, false);
    const low = me.stance === 'crouch' || me.stance === 'slide', blink = flicker(f.t, me.id);
    const at: Vec3 = mount.set(0, bore - 0.043, tip + 0.072).applyMatrix4(gun.matrixWorld).toArray();
    turn.setFromRotationMatrix(gun.matrixWorld, 'YXZ');
    f.put('lamp' + me.id, 'handLamp', at, { yaw: turn.y, pitch: turn.x, roll: turn.z });
    const way: Vec3 = mount.set(0, 0, -1).transformDirection(gun.matrixWorld).toArray();
    // Start beyond the glass. Only the receiving surface makes a bright shape.
    const glass = f.at(at, way[0] * 0.059, way[1] * 0.059, way[2] * 0.059);
    const dir = f.beam?.(me, glass) ?? way;
    // The sight can hit somebody behind the muzzle when they crowd in.
    // Shutter the beam as the barrel swings back across the shooter's chest.
    const forward = (glass[0] - me.position[0]) * dir[0] + (glass[2] - me.position[2]) * dir[2];
    const clear = clamp((forward + 0.05) / 0.32);
    f.put('cone' + me.id, 'light', glass, { cd: (low ? 1.6 : 29) * blink * clear, radius: low ? 11 : 15, color: 0xffdfbb, dir, angle: low ? 0.8 : 0.65 });
    f.light('hand' + me.id, glass, (low ? 0.12 : 0.36) * blink, low ? 1.8 : 3, 0xffbe7c);
  }
  // The novices' lamps are covered as well. Only a slit.
  if (f.is('quiet', 'dark', 'door')) for (const [i, { at }] of NOVICES.entries()) f.light('novice' + i, [at[0], at[1] + 1.1, at[2]], 1.6, 3, WARM);
  // Pages that somebody has let go of.
  if (f.recent('list/taken', 12)) for (let i = 0; i < 12; i++) {
    const t = clamp((f.age('list/taken') - i * 0.2) / 5), from = f.at('list', Math.sin(i) * 0.4, 0.4), to = f.at('list', Math.sin(i * 3) * 3, -1.05, Math.cos(i * 2) * 3);
    if (t > 0) f.put('sheet' + i, 'paper', mix(from, to, t), { pitch: 1.2 + Math.sin(t * 9 + i) * (1 - t), yaw: i + t * 3 });
  }
};
