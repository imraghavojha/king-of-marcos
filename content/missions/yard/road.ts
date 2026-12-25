import type { Mission, MissionContext } from '../../../src/sim/mission.ts';
import { Button as B, type Vec3, type VehicleState } from '../../../src/shared/types.ts';
import { track, nearest, type Road } from '../11-last-mile/wheel.ts';

// A drive through the real streets for a film of how driving looks: from below the Square down LBJ and University Drive to Sessom, with somebody at
// the wheel who does one thing after the other. ?mission=yard-road, filmed by tools/vehicles/drive-film.mjs. Never shown to players.

const ROAD: Road = [[-182, 683], [-120, 674], [-130, 618], [-139, 546], [-132, 544], [-113, 542], [-106, 540], [-13, 526], [-22, 447], [-26, 423], [-25, 405], [36, 395], [62, 392], [69, 390], [109, 385], [116, 383], [174, 376], [189, 367], [201, 357], [212, 341], [220, 332], [241, 296], [242, 292], [250, 279], [251, 275], [259, 262], [276, 229], [301, 188], [335, 143], [339, 136], [354, 118], [358, 111], [403, 52], [414, 40], [422, 36], [412, 0], [407, -13], [399, -28], [388, -41], [353, -71], [330, -86], [304, -98], [251, -118], [222, -131], [194, -141], [106, -176]];
/** What he does, by metres along the road. `fast`: at most so many km/h. `lane`: metres right of the middle. `keys`: these for so many seconds and nothing else. */
interface Part { from: number; what: string; fast?: number; lane?: number; keys?: { seconds: number; x?: number; y?: number; hand?: true }; /** Sharp: the key is all or nothing, as on a keyboard. */ sharp?: true }
export const PARTS: readonly Part[] = [
  { from: 0, what: 'pulls away', fast: 62, lane: 1 },
  { from: 168, what: 'street corner, right', fast: 34 },
  { from: 214, what: 'to 60', fast: 62, lane: -1 },
  { from: 296, what: 'hard bend at 60', fast: 62, lane: 1, sharp: true },
  { from: 344, what: 'brushes a parked car', fast: 50, lane: 0.4 },
  { from: 396, what: 'corner', fast: 42 },
  { from: 455, what: 'University Drive', fast: 68 },
  { from: 640, what: 'long bend', fast: 62 },
  { from: 800, what: 'full gas', fast: 200 },
  { from: 938, what: 'brakes', keys: { seconds: 3, y: -1 } },
  { from: 939, what: 'full gas again', fast: 58 },
  { from: 978, what: 'kerb', fast: 45, lane: 5.6 },
  { from: 1004, what: 'back down', fast: 45, lane: 0 },
  { from: 1040, what: 'wet bend', fast: 48 },
  { from: 1108, what: 'wet, faster', fast: 62 },
  { from: 1146, what: 'handbrake', keys: { seconds: 0.7, x: -1, hand: true } },
  { from: 1147, what: 'catches it', fast: 62 },
  { from: 1215, what: 'into a car', fast: 64 },
  { from: 1240, what: 'round it', fast: 60, lane: -2 },
  { from: 1268, what: 'into the wall', fast: 90, lane: -1 },
];
const line = track(ROAD), at = (metres: number, lane = 0, y = 0): { at: Vec3; yaw: number } => {
  const i = Math.min(line.x.length - 2, Math.round(metres / 2)), dx = line.x[i + 1] - line.x[i], dz = line.z[i + 1] - line.z[i], d = Math.hypot(dx, dz);
  return { at: [line.x[i] - (dz / d) * lane, y, line.z[i] + (dx / d) * lane], yaw: Math.atan2(-dx, -dz) };
};
const START = at(62, 1, -26.9), CAR = at(1236, 1.9, -36.2), WALL = at(1318, 0, -34.4);

export const place = at;
export class Driver {
  what = ''; metres = 0; private i = -1; private part = 0; private held = 0; private rest = 30;
  /** The keys for the next thirtieth of a second. */
  next(v: Pick<VehicleState, 'position' | 'rotation' | 'driveSpeed'>): { x: number; y: number; buttons: number } {
    if (this.rest-- > 0) return { x: 0, y: 0, buttons: 0 };
    const [x, , z] = v.position, yaw = 2 * Math.atan2(v.rotation[1], v.rotation[3]), speed = v.driveSpeed ?? 0;
    this.i = nearest(line, x, z, this.i); this.metres = this.i * 2;
    while (!this.held && this.part + 1 < PARTS.length && this.metres >= PARTS[this.part + 1].from) { this.part++; if (PARTS[this.part].keys) this.held = PARTS[this.part].keys!.seconds * 30; }
    const p = PARTS[this.part]; this.what = p.what;
    if (p.keys) { if (this.held-- > 0) { const stands = p.keys.y === -1 && speed < 0.3; return { x: p.keys.x ?? 0, y: stands ? 0 : p.keys.y ?? 0, buttons: p.keys.hand ? B.crouch : 0 }; } this.held = 0; this.part = Math.min(PARTS.length - 1, this.part + 1); }
    const q = PARTS[this.part], a = Math.min(line.x.length - 2, this.i + Math.max(3, Math.round((3 + speed * 0.42) / 2))), dx = line.x[a + 1] - line.x[a], dz = line.z[a + 1] - line.z[a], d = Math.hypot(dx, dz), lane = q.lane ?? 0;
    const way = Math.atan2(x - (line.x[a] - (dz / d) * lane), z - (line.z[a] + (dx / d) * lane)), off = Math.atan2(Math.sin(yaw - way), Math.cos(yaw - way)), most = (q.fast ?? 60) / 3.6;
    const turn = Math.max(-1, Math.min(1, off * 2.6)), keys = q.sharp ? (Math.abs(off) < 0.12 ? 0 : Math.sign(off)) : Math.round(turn * 127) / 127;
    return { x: keys, y: speed < most - 0.4 ? 1 : speed > most + 2.5 ? -1 : speed > most + 0.6 ? 0 : 0.35, buttons: 0 };
  }
}
/** The street is wet from here on. */
const RAIN = 940;
function begin(c: MissionContext) {
  const truck = c.vehicle('film/truck');
  if (!truck) return;
  if (!truck.occupants.length) for (const p of c.players) { truck.occupants.push(p.id); p.vehicle = truck.id; p.stance = 'driving'; }
  if (!c.counters.rain && nearest(line, truck.position[0], truck.position[2]) * 2 >= RAIN) { c.counters.rain = 1; c.act({ weather: 'rain' }); }
}
export const road: Mission = {
  id: 'yard-road', start: START.at, yaw: START.yaw, weapons: ['carbine'],
  areas: Object.fromEntries([62, 130, 260, 390, 520, 650, 780, 910, 1040, 1170, 1300].map((m) => [`m${m}`, { center: at(m, 0, -34).at, radius: 80 }])),
  setup: [{ weather: 'clear', hour: 10.5 }, { director: false }, { vehicle: 'pickup', at: START.at, yaw: START.yaw, tag: 'film/truck' }, { vehicle: 'sedan', at: CAR.at, yaw: CAR.yaw + 1.45, tag: 'film/car' }],
  course: { pieces: [{ id: 'wall', at: WALL.at, yaw: WALL.yaw, keys: [], blocks: [{ at: [0, 0, 0], half: [5, 2.4, 0.5], look: 'concrete', surface: 'concrete' }] }] },
  objectives: [{ id: 'yard-road', kind: 'survive', seconds: 100000, update: begin }],
};
