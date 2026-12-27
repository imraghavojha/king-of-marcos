// The legs under a recorded take. The take says where a foot would be and when it carries; here it is put on the real ground, and while it
// carries it does not move at all. What that costs is made good while the foot is in the air, with the speed it had, so nothing snaps.
import { B } from '../players/data.ts';
import { clamp, ease, mix, qblend, qeuler, rotate, smooth, wrap } from '../players/maths.ts';
import type { Pose, Rig } from '../players/skeleton.ts';
import { leans } from './bend.ts';
import { Climb } from './climb.ts';
import { carry, shoe, SOLE, TIP, type Foot } from './feet.ts';
import { type Balance, Hips } from './mass.ts';

/** Whoever knows how high the ground is. */
/** Metres a second the hips go on down when a shoe lands a stair lower, and a stair higher: three centimetres and one. */
const GIVES = [2.2, 0.5];
/** Metres his hips go up and down with every push up a stair, half of it to each side of the line, and where in the climb the leg under him is bent most. */
const PUSHES = [0.015, 0.1];
/** The highest step the simulation takes him up without his hands, see movement.ts. */
const CLIMB = 0.395;
/** How far one gets on foot from one place towards another: 1 all the way, less if something too high stands in between. */
function reaches(x: number, z: number, X: number, Z: number, y: number, most: number, ground: (x: number, z: number, most: number) => number) {
  const n = Math.min(12, Math.ceil(Math.hypot(X - x, Z - z) / 0.09)); let was = y;
  for (let i = 1; i <= n; i++) { const h = ground(x + (X - x) * i / n, z + (Z - z) * i / n, most); if (Number.isNaN(h)) continue; if (h - was > CLIMB) return (i - 1) / n; was = h; }
  return 1;
}
/** How much of the way up onto a block is left for the leg that stands on it already. All of it was done in the air before: he was lifted, he did not climb. */
const TREADS = 0.75;
/** Metres a leg may hang beside the line of the body in a bend. */
const SPLAY = 0.04;
/** Metres per second and second he is pulled into a bend, see PUSH.bend. */
const BEND = 14;
/** Metres from the ground to the hips along which a foot stands outside, for each unit of the lean. */
const LINE = 0.45;
/** In a bend the shoe in front of him is carried at most this high. */
const CARRY = 0.1;
/** Sprinting, how much higher than in the take the shoe behind him comes, and metres it follows closer. */
const FOLD = 0.74, CLOSE = 0.12;
/** Setting off, metres the shoe is lifted at most, more or less. */
const FIRST = 0.09;
/** Seconds both shoes are off the ground at most: walking or stepping aside, and at a jog. */
const FLIES = [0.12, 0.27];
/** Metres a shoe comes up when he goes aside or backwards behind his gun; what the take has above it is mostly taken away. */
const SKIMS = 0.12;
/** Metres the foot that carries may be behind him before the other one has to come down: aside or backwards, and in a walk. */
const TRAILS = [0.36, 0.45];
/** Metres between his feet, seen from in front, that a step to the side is wide at most. */
const WIDEST = 0.9;
/** Metres each foot of somebody who brakes stands further out than in the run, until he stands: 25 cm between them (GTA V, gta5-moves 180.25 to 180.6 s). */
const APARTS = 0.095;
/** Metres of the last long step of somebody who brakes. */
const BRAKES = 0.76;
/** Seconds a first step takes at most, once the shoe has come past the other one. */
const SWINGS = 0.2;
/** Seconds after leaving his place in which a foot comes down no less than so many metres ahead of where the hips are by then. */
const SETS = 0.7, FIRSTS = 0.12; /** Seconds both shoes stand after his first step: the one behind pushes until his weight comes over the one that landed. */ const BOTH = 0.07;
/** Setting off to the side or back, seconds a shoe swings before it comes down in front of him, and metres the other one may be from him while it waits for that. The men of the takes hopped round. */
const HOP = 0.15, WAITS = 0.6;
/** Radians a shoe on the ground may point away from where the leg does; from there it turns on its ball. */
const PIVOT = 0.5;
/** Setting off he sinks between his knees, not onto them: how much further out they point. */
const KNEES = 0.3;
/** Setting off, the front shoe leaves the ground when the hips are this far from being over it. */
const PASSED = 0.07;
/** Where he will be in `s` seconds, seen from here, which way he goes then and which way he faces: x, z, x, z, yaw; and the lean he has then, radians to the right. */
const WAY = new Float32Array(6), AT = [0, 0.2, 0.4, 2 / 3];
function way(ahead: Float32Array | null, s: number, vx: number, vz: number, yaw: number) {
  const v = Math.hypot(vx, vz) || 1; if (!ahead) { WAY[0] = vx * s; WAY[1] = vz * s; WAY[2] = vx / v; WAY[3] = vz / v; WAY[4] = yaw; WAY[5] = 0; return; }
  let i = 1; while (i < 3 && s > AT[i]) i++; const get = (m: number, c: number) => (m ? ahead[(m - 1) * 3 + c] : c === 2 ? yaw : 0), k = (s - AT[i - 1]) / (AT[i] - AT[i - 1]), long = AT[i] - AT[i - 1];
  // Between two moments he goes on a curve, not on its chord: a parabola with the speeds at both ends.
  const pace = (m: number, c: number) => (m === 0 ? (c ? vz : vx) : m === 3 ? (get(3, c) - get(2, c)) / (AT[3] - AT[2]) : (get(m + 1, c) - get(m - 1, c)) / (AT[m + 1] - AT[m - 1])); let dx = 0, dz = 0;
  for (const c of [0, 1]) { const a = get(i - 1, c), b = get(i, c), p = pace(i - 1, c) * long, q = pace(i, c) * long, k2 = k * k, k3 = k2 * k; WAY[c] = a * (2 * k3 - 3 * k2 + 1) + p * (k3 - 2 * k2 + k) + b * (3 * k2 - 2 * k3) + q * (k3 - k2); const d = mix(p, q, k); if (c) dz = d; else dx = d; }
  { const ax = pace(i - 1, 0), az = pace(i - 1, 1), bx = pace(i, 0), bz = pace(i, 1), u = Math.hypot((ax + bx) / 2, (az + bz) / 2); WAY[5] = leans(u * Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / long, u); }
  const l = Math.hypot(dx, dz); WAY[2] = l > 0.05 ? dx / l : vx / v; WAY[3] = l > 0.05 ? dz / l : vz / v; WAY[4] = get(i - 1, 2) + wrap(get(i, 2) - get(i - 1, 2)) * k;
}
export interface Floor { groundHeight(x: number, z: number, most: number): number }
export interface Step {
  /** Drawn place of the ball in the world and its speed, and which way the shoe points. */
  x: number; z: number; yaw: number; vx: number; vz: number;
  /** Stands since, or is in the air since. */
  down: boolean; since: number;
  /** What is left between the drawn place and the one of the take, and how fast that changes. */
  ox: number; oz: number; oyaw: number; dx: number; dz: number;
  /** Taken up before the take did: a step of its own, 0 to 1, or 1 when there is none. */
  /** Seconds since the take wants it down. */ asked: number; own: number; sx: number; sz: number; took: number;
  /** Where the take had it a picture ago, and how fast it goes there. */
  tx: number; tz: number; wx: number; wz: number;
  /** How far the next foothold is from where the take would put it, x and z, because a tread is there and not half a metre further; and the floor of that place. */
  gx: number; gz: number; next: number;
  /** Where it left the ground: x, z and the floor there; and the place it goes to. */
  lx: number; lz: number; lf: number; nx: number; nz: number;
  /** Metres the leg is too short for where it stands. */ short: number;
  /** Floor under it, eased. */
  floor: number; high: number;
  shoe: Foot;
}
const step = (): Step => ({ x: 0, z: 0, yaw: 0, vx: 0, vz: 0, down: false, since: 1, ox: 0, oz: 0, oyaw: 0, dx: 0, dz: 0, asked: 0, own: 1, sx: 0, sz: 0, took: 0.2, tx: 0, tz: 0, wx: 0, wz: 0, gx: 0, gz: 0, next: 0, lx: 0, lz: 0, lf: 0, nx: 0, nz: 0, short: 0, floor: 0, high: 0, shoe: { load: 1, tilt: 0, y: 0, base: 0, clear: 0 } as Foot });
const q1 = new Float32Array(4), q2 = new Float32Array(4), q3 = new Float32Array(4), v0 = new Float32Array(3), v1 = new Float32Array(3), was = new Float32Array(6);

export class Strides {
  /** What his hips weigh. The animator gives the same one to whoever plans the feet. */ mass = new Hips(); /** The same for what keeps them over his feet. */ balance: Balance | null = null;
  private wanted = 0; private wantV = 0; private land = new Float32Array(3);
  /** The floor as his hips ride on it: without the jumps of the simulation. NaN before the first step. */ get rides() { return this.set ? this.level : NaN; }
  readonly foot = [step(), step()]; private set = false; private level = 0; private levelV = 0; private lower = 0; private lowerV = 0; private ankles = [new Float32Array(4), new Float32Array(4)];
  /** Metres the ground climbs under him for every metre he goes, eased. */
  climbs = 0;
  /** Metres the foot in the air is about to step up from level ground: a wall, a loading ramp, a high kerb. 0 on stairs, where the other foot stands higher already. */
  high = 0;
  /** 0 to 1: he has just changed his pace or his way. Going on evenly his legs lean as a stride does, and nothing is put right. */ private stirs = 0; private hadX = 0; private hadZ = 0;
  /** Seconds since he left his place. */ leaves = 9; /** The shoe that stood in front then: it carries until he has walked past it. */ private front = -1; /** He set off to the side or back. */ private hops = false; /** He sets off sideways: the foot on that side goes first and wide, and the other one is closed to it. */ private opens = false; private readonly rise = [1, 1];
  /** Seconds both shoes are in the air, and the one that was put down because of that: -1 none. */ private air = 0; private holds = -1;
  /** Nobody asks him to go on. */ ends = false;
  /** A braking step stays wide until the moving shoe lands, even at zero speed. */
  brace = 0; stroll = false; rollIn = 0;
  private backwards = false;
  /** See Mover.late. */ late = 0; /** Metres the shoes stay apart, seen from behind, while he goes another way than he looks. 0: as in the take. */ apart = 0;
  /** 0 to 1: he is on stairs that go up, or takes the next step onto them. Two edges in a row, a kerb or a block is none. */
  stairs = 0; readonly climb = new Climb(); /** The last of his own steps on stairs is made: the take has to find into them. */ left = false; /** Both balls in the body frame, x y z, and their speeds. */ readonly stance = new Float32Array(12);
  /** Begins with his hips where somebody else had them: metres above the place the game has him, and how far a short leg pulled them down. */
  rests(rides: number, lower: number) { this.begins = rides; this.lower0 = lower; } private begins = 0; private lower0 = 0; /** How far a short leg pulls the hips down now. */ get sinks() { return this.set ? this.lower : 0; }
  /** Metres the hips give under him: every stair he comes down on takes a little out of his knee, one he steps up to half of that. */ dips = 0; private dipV = 0;
  /** How much of a single riser lies between the planned supports. */
  private riser = 0;
  forget() { this.riser = 0; this.dips = this.dipV = 0; this.set = false; this.climbs = this.stairs = 0; this.climb.on = false; }
  private rises(x: number, z: number, dx: number, dz: number, speed: number, ground: (x: number, z: number, most: number) => number, y: number) {
    let edges = 0, was = ground(x - dx * 0.3, z - dz * 0.3, y + 0.2); for (let d = -0.22; d < 0.45 + speed * 0.16; d += 0.08) { const h = ground(x + dx * d, z + dz * d, y + 1.4); if (h - was > 0.08 && h - was < CLIMB) edges++; else if (h - was >= CLIMB || was - h > 0.08) break; was = h; }
    return edges > 1 ? 1 : 0;
  }
  /** See Feet.goesWith. */
  goesWith(y: number, at: (x: number, y: number, z: number) => ArrayLike<number>) {
    if (!this.set) return; this.level += y; this.wanted += y;
    for (const f of this.foot) { const d = at(f.x, f.floor, f.z); f.x += d[0]; f.z += d[2]; f.sx += d[0]; f.sz += d[2]; f.tx += d[0]; f.tz += d[2]; f.lx += d[0]; f.lz += d[2]; f.nx += d[0]; f.nz += d[2]; f.floor += d[1]; f.next += d[1]; f.lf += d[1]; f.shoe.y += d[1]; f.shoe.base += d[1]; }
  }
  /** This shoe stands or hangs somewhere else than where it was put last. */
  move(n: number, x: number, z: number, yaw: number) { const f = this.foot[n]; f.ox += x - f.x; f.oz += z - f.z; f.oyaw = wrap(f.oyaw + yaw - f.yaw); f.x = x; f.z = z; f.yaw = yaw; }

  /** `at`: where the body is, `vx vz` how fast it goes, `carries` what the take says, `shown` where the shoes were drawn when it takes over: x, z, yaw of both. */
  draw(dt: number, rig: Rig, pose: Pose, at: readonly number[], yaw: number, vx: number, vz: number, stretch: number, carries: (n: number) => boolean, lands: (n: number, out: Float32Array) => boolean, shown: Float32Array, world: Floor | null, gives: number, wide: number, track = 0.04, ahead: Float32Array | null = null, lean = 0, runs = 1, brake = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), y = at[1], first = !this.set, inv = 1 / Math.max(dt, 1e-3), speed = Math.hypot(vx, vz), ground = (x: number, z: number, most: number) => { const h = world ? world.groundHeight(x, z, most) : y; return h < y - 0.9 ? NaN : h; };
    // A turn must not drive both feet sideways as far as the head. Keep the outside
    // shoe on a wider track, shorten the reach into the corner, then let the stride open.
    const corner = smooth(0.15, 0.32, Math.abs(lean)) * smooth(2.2, 3.1, speed) * (1 - brake);
    lean = clamp(lean, -0.32, 0.32);
    this.leaves = first ? (speed < 0.9 ? 0 : 9) : this.leaves + dt; { const a = first ? 0 : Math.hypot(vx - this.hadX, vz - this.hadZ) * inv; this.stirs = Math.max(first ? 0 : this.stirs * Math.exp(-2 * dt), smooth(3, 8, a)); this.hadX = vx; this.hadZ = vz; }
    if (first) { this.set = true; this.level = this.wanted = y + this.begins; this.wantV = this.levelV = this.lowerV = 0; this.lower = this.lower0; this.begins = this.lower0 = 0; }
    rig.solve(pose, B.thighL, B.toeR + 1); for (let n = 0; n < 2; n++) { const o = (n ? B.footR : B.footL) * 3; for (let c = 0; c < 3; c++) was[n * 3 + c] = pose.p[o + c] - pose.p[o - 6 + c]; }
    // The way he goes, in the body frame: only along it are the steps made longer.
    const ux = speed > 0.3 ? (vx * cy - vz * sy) / speed : 0, uz = speed > 0.3 ? (vx * sy + vz * cy) / speed : -1; const wx_ = speed > 0.3 ? vx / speed : 0, wz_ = speed > 0.3 ? vz / speed : 0;
    // On stairs that go up he makes his own steps, until both feet stand on top.
    const { climb } = this, flat = Math.abs(this.foot[0].floor - this.foot[1].floor) < 0.09, on_ = !first && brake < 0.2 && speed > 0.6 && uz < -0.7 && runs > 0 && (this.rises(at[0], at[2], wx_, wz_, speed, ground, y) > 0 || (climb.on && !flat)) ? 1 : 0; this.stairs = ease(this.stairs, on_, on_ ? 14 : 6, dt); this.left = false;
    if (on_ && !climb.on) climb.begin(this.foot, at[0], at[2], wx_, wz_); else if (!on_ && climb.on) { climb.on = false; this.left = true; this.foot.forEach((f, n) => { const x = f.x - at[0], z = f.z - at[2], X = f.down ? -vx : f.vx - vx, Z = f.down ? -vz : f.vz - vz, o = n * 3; this.stance.set([x * cy - z * sy, f.shoe.y - y + 0.02, x * sy + z * cy], o); this.stance.set([X * cy - Z * sy, 0, X * sy + Z * cy], o + 6); }); }
    const raised = climb.on ? climb.step(dt, this.foot, at[0], at[2], yaw, vx, vz, wx_, wz_, Math.max(0.07, track), ground, y) : 0;
    // Off to the side or back: until he is on his way one shoe is always on the ground.
    if (first) this.backwards = !!ahead && this.leaves < 0.1 && Math.abs(wrap(Math.atan2(-ahead[6], -ahead[7]) - yaw)) > 2.4;
    if (first && ahead) this.hops = Math.abs(wrap(Math.atan2(-ahead[6], -ahead[7]) - yaw)) > 0.7 && this.leaves < 0.1; if (first) this.opens = !!ahead && this.apart > 0 && Math.abs(ahead[6] * cy - ahead[7] * sy) > 0.7 * Math.hypot(ahead[6], ahead[7]); const hops = this.hops && this.leaves < 0.8 && !!ahead, hx_ = (g: Step) => ((g.x - at[0]) * ahead![6] + (g.z - at[2]) * ahead![7]);
    // Nobody hangs in the air longer than a runner does. When the takes change and neither of them has a foot on the ground, the one that is nearer to being under him is put down and carries.
    { const [a, b] = this.foot; this.air = a.down || b.down || climb.on ? 0 : this.air + dt; if (this.holds >= 0 && (!this.foot[this.holds].down || this.foot[1 - this.holds].down || this.foot[this.holds].since > 0.3)) this.holds = -1;
      if (this.air > (this.apart > 0.02 || this.leaves < 1 ? FLIES[0] : mix(FLIES[0], FLIES[1], smooth(2, 3, speed))) && speed < 4.4 && !first) { const far = (f: Step) => Math.hypot(f.x - at[0] - vx * 0.08, f.z - at[2] - vz * 0.08) + f.shoe.clear + Math.max(0, f.shoe.y - f.floor) + (f.since < 0.12 ? 0.3 : 0), n = far(a) <= far(b) ? 0 : 1, f = this.foot[n]; if (far(f) < 0.75) { f.down = true; f.since = 0; f.own = 1; this.holds = n; this.air = 0; this.settle(f, y, ground); } } }
    // A first step backwards supports him as soon as it passes the planted
    // shoe. Waiting for a full forward stride makes it rise and swing again.
    const retreat = hops && this.backwards && this.leaves < 0.55;
    for (let n = 0; n < 2; n++) {
      const f = this.foot[n], o = (n ? B.toeR : B.toeL) * 3, other = this.foot[1 - n]; let px = pose.p[o], pz = pose.p[o + 2]; const along = (px * ux + pz * uz) * (stretch - 1); px += ux * along + (n ? wide : -wide); pz += uz * along;
      // In a bend the legs hang and stand on the line he lies on. The man of the take, who turned on the spot in a studio, throws the outer one half a metre out.
      const lies = smooth(0.05, 0.14, Math.abs(lean)); if (lies) { const out = n ? 1 : -1, line = out * (track * 0.6 + 0.055 * corner) - Math.tan(lean) * Math.max(0.3, 0.92 - pose.p[o + 1] - 0.17 * corner), d = px * -uz + pz * ux - line, to = (SPLAY * Math.tanh(d / SPLAY) - d) * lies; const shorten = Math.max(0, px * ux + pz * uz) * 0.29 * corner;
        px += -uz * to - ux * shorten; pz += ux * to - uz * shorten; }
      const tx = at[0] + px * cy + pz * sy, tz = at[2] - px * sy + pz * cy; rotate(v0, 0, pose.q, (n ? B.footR : B.footL) * 4, 1, 0, 0); let tyaw = yaw + Math.atan2(-v0[2], v0[0]); if (brake > 0.01 && speed > 0.5) { const on = Math.atan2(-vx, -vz), off = wrap(tyaw - on); tyaw += (clamp(off, -0.16, 0.16) - off) * brake; } let high = Math.max(0, pose.p[o + 1] - gives - 0.0084);
      // Sprinting the heel folds up behind him before the knee passes. The man of the take left his leg long and trailed it.
      const folds = smooth(4.4, 5.8, speed) * (1 - brake) * (1 - this.stairs) * smooth(0.1, 0.34, high) * smooth(0.06, -0.3, px * ux + pz * uz); if (folds > 0) { high += high * FOLD * folds; px += ux * CLOSE * folds; pz += uz * CLOSE * folds; }
      // Nor does the knee come up in a bend as if he climbed: in front of him the shoe goes no higher than in a run straight on.
      if (lies && high > CARRY) high -= (high - CARRY) * lies * smooth(-0.05, 0.2, px * ux + pz * uz);
      // Nor do they come up behind him when he goes aside or back: those steps are short and flat.
      if (this.apart > 0.02 && high > SKIMS) high -= (high - SKIMS) * 0.8;
      // Nor when he sets off: the first step comes low and soon under a body that falls already.
      if (this.leaves < 0.62 && high > FIRST) high -= (high - FIRST) * 0.85 * smooth(0.62, 0.42, this.leaves);
      if (first) { f.x = shown[n * 3]; f.z = shown[n * 3 + 1]; f.yaw = shown[n * 3 + 2]; f.ox = f.x - tx; f.oz = f.z - tz; f.oyaw = wrap(f.yaw - tyaw); f.dx = f.dz = f.vx = f.vz = 0; f.down = true; f.since = 0.2; f.own = 1; f.gx = f.gz = 0; const h = ground(f.x, f.z, y + 0.4); f.floor = Number.isNaN(h) ? y : h; f.shoe.tilt = 0; f.next = f.floor; }
      if (first) { f.wx = vx; f.wz = vz; } else { f.wx = (tx - f.tx) * inv; f.wz = (tz - f.tz) * inv; } f.tx = tx; f.tz = tz;
      if (this.left) { f.ox = f.x - tx; f.oz = f.z - tz; f.oyaw = wrap(f.yaw - tyaw); f.dx = f.vx - f.wx; f.dz = f.vz - f.wz; f.own = 1; f.gx = f.gz = f.asked = 0; f.since = Math.max(0, f.since); if (f.down) f.vx = f.vz = 0; }
      if (climb.on) f.high = ease(f.high, f.down || n !== climb.swings ? 0 : raised, 30, dt); else {
      f.since += dt; let wants = carries(n); if (hops && !f.down && !other.down && f.own >= 1 && f.since > HOP && this.leaves < 0.8 && (hx_(f) > hx_(other))) wants = true; f.asked = wants ? f.asked + dt : 0; const far = Math.hypot(tx - f.x, tz - f.z), hx = f.x - at[0], hz = f.z - at[2], reach = Math.hypot(hx, hz), behind = speed > 0.3 ? -(hx * vx + hz * vz) / speed : 0;
      // His front shoe carries him until his body is over it. The man of the take was past it sooner.
      let stays = false; if (first && !n) this.front = -1; if (this.leaves < 0.8 && ahead) { const l = Math.hypot(ahead[6], ahead[7]) || 1, ax = ahead[6] / l, az = ahead[7] / l; if (first && n) { const d = (f.x - other.x) * ax + (f.z - other.z) * az; this.front = this.opens || l < 0.2 || Math.abs(d) < 0.08 ? -1 : d > 0 ? 1 : 0; } stays = f.down && ((n === this.front && hx * ax + hz * az > (hops || this.opens ? 0 : PASSED) && reach < 0.75) || (hops && !other.down && reach < WAITS) || (hops && other.down && (other.since < BOTH ? f.since > 0.15 : f.since < 0.22 && f.since < other.since) && reach < WAITS)); }
      // He stands: what the man of the take still shuffles is not asked for.
      if (this.ends && this.apart < 0.02 && f.down && other.down && speed < 0.7 && reach < 0.5) stays = true;
      if (this.holds === n && f.down && reach < 0.6 && behind < 0.45) stays = true;
      this.rise[n] = stays ? 0 : ease(this.rise[n], 1, 14, dt);
      if (f.down) {
        // It leaves with the take, or sooner when the body has gone too far for it.
        const next = hops && this.leaves < 0.6 && other.down && other.since >= BOTH && other.since < 0.2 && f.since > other.since, lost = next || (this.apart > 0.02 && behind > 0.4 && other.down) || far > 0.3 + 0.03 * speed || behind > 0.62 || reach > 0.75 || (f.short > 0.04 && f.since > 0.12 && other.down);
        if (this.stroll && !other.down && reach < 0.64 && speed < 1.85) stays = true;
        if ((!wants && !stays && f.since > (brake > 0.4 && behind < 0.05 ? 0.2 : 0.05)) || (lost && !stays && f.since > 0.06 && (!other.down || other.since > 0.05))) {
          f.down = false; f.since = 0; f.lx = f.x; f.lz = f.z; f.lf = f.next = f.floor; f.nx = f.x; f.nz = f.z; f.ox = f.x - tx; f.oz = f.z - tz; f.oyaw = wrap(f.yaw - tyaw); f.dx = -f.wx; f.dz = -f.wz;
          if (wants) { f.own = 0; f.sx = f.x; f.sz = f.z; f.took = clamp(0.16 + far * 0.12, 0.17, 0.3); } else f.own = 1;
        }
      }
      if (!f.down) {
        let lift = 0;
        // Which tread is he coming to? The shoe goes onto the middle of it.
        let gx = 0, gz = 0; const l = this.land, sets = this.leaves < SETS && !!ahead; if ((speed > 0.6 || sets) && lands(n, l)) {
          const s = l[0], k = (l[1] * ux + l[2] * uz) * (stretch - 1), lx = l[1] + ux * k + (n ? wide : -wide), lz = l[2] + uz * k; way(ahead, s, vx, vz, yaw); const [px_, pz_, dx_, dz_, yaw_, then] = WAY, falls = then * 0.7 * runs + lean * 0.3, cs = Math.cos(yaw_), sn = Math.sin(yaw_), X_ = at[0] + px_ + lx * cs + lz * sn, Z_ = at[2] + pz_ - lx * sn + lz * cs; let X = X_, Z = Z_; const most_ = y + 0.45 + Math.max(0, speed * s) * 0.65; 
          // The takes ran on one line, one shoe in front of the other. He has shoulders and a rifle and keeps his feet apart: `track` metres beside his way, each.
          const out = n ? 1 : -1, rx = X - at[0] - px_, rz = Z - at[2] - pz_, front = Math.max(0, rx * dx_ + rz * dz_), bent = smooth(0.05, 0.14, Math.abs(falls)), curve = bent ? BEND * Math.sign(falls) * bent * front * front / (2 * Math.max(4, speed * speed)) : 0;
          // In a bend both feet stand outside of it, by as much as he leans and no more: hips, knees and feet stay on one line.
          const goal = (track + brake * APARTS + (sets && !hops && !this.opens ? 0.04 * smooth(SETS, 0.4, this.leaves) : 0)) * (1 - 0.4 * bent) + 0.055 * corner + (curve - Math.tan(falls) * LINE) * out, raw = (rx * -dz_ + rz * dx_) * out, line = track * 0.6 - Math.tan(falls) * LINE * out, beside = mix(raw, line + SPLAY * Math.tanh((raw - line) / SPLAY), bent), more = clamp((goal - beside) * (Math.abs(goal - beside) < 0.02 ? 0.5 : mix(0.8, 1, bent)), -mix(0.09, 0.45, bent), mix(0.09, 0.45, bent)) * Math.max(bent, smooth(0.75, 0.95, -uz)) * out, mx = -dz_ * more, mz = dx_ * more; X += mx - dz_ * (beside - raw) * out; Z += mz + dx_ * (beside - raw) * out;
          // Setting off he puts the foot where his body will be, and not back under where it was. Whatever the take does: from legs that stand apart its man never left.
          const comes = sets && !wants ? clamp((hops || this.opens ? 0.1 : FIRSTS) - rx * dx_ - rz * dz_, 0, 0.6) * smooth(SETS, SETS * 0.7, this.leaves) : /* Braking he puts his weight against a long leg. */ other.down && speed < 3.6 ? clamp(BRAKES - (X - other.x) * dx_ - (Z - other.z) * dz_, 0, 0.16) * brake * smooth(1.6, 2.4, speed) : 0, cx = dx_ * comes, cz = dz_ * comes; X += cx; Z += cz; let h = ground(X, Z, most_);
          // Is there a way up to it? What the game does not let him climb his foot does not step on either: it lands in front of it.
          const short = h - y > 0.2 ? reaches(at[0], at[2], X, Z, y, most_, ground) : 1;
          if (short < 1) { const all = Math.hypot(X - at[0], Z - at[2]), back = Math.max(0, short - (TIP + 0.05) / all) - 1; gx = clamp((X - at[0]) * back, -0.6, 0.6); gz = clamp((Z - at[2]) * back, -0.6, 0.6); h = ground(X + gx, Z + gz, y + CLIMB); f.next = Number.isNaN(h) ? f.floor : h; f.nx = X + gx; f.nz = Z + gz; }
          else if (!Number.isNaN(h)) {
            let a = 0, b = 0; while (a < 7 && Math.abs(ground(X - wx_ * 0.05 * (a + 1), Z - wz_ * 0.05 * (a + 1), most_) - h) < 0.04) a++; while (b < 7 && Math.abs(ground(X + wx_ * 0.05 * (b + 1), Z + wz_ * 0.05 * (b + 1), most_) - h) < 0.04) b++;
            if (a < 7 || b < 7) { const both = a < 7 && b < 7, move = both ? ((b - a) * 0.05) / 2 + 0.05 : a < 4 ? (4 - a) * 0.05 : b < 2 ? (b - 2) * 0.05 : 0; gx = wx_ * clamp(move, -0.2, 0.2); gz = wz_ * clamp(move, -0.2, 0.2); }
            f.next = h; f.nx = X + gx; f.nz = Z + gz;
          }
          gx += mx + cx; gz += mz + cz;
          // The last step of a stop. Beside the other shoe he would stand as on parade and have to take one of them back again: one stays a foot's length ahead.
          if (brake > 0.2 && other.down) {
            way(ahead, 0.66, vx, vz, yaw); const last = ahead ? Math.hypot(ahead[6] - ahead[3], ahead[7] - ahead[4]) / 0.27 : 9; if (last < 0.35) {
              const ex = at[0] + WAY[0], ez = at[2] + WAY[1], o_ = (other.x - ex) * wx_ + (other.z - ez) * wz_, my = (X + gx - mx - ex) * wx_ + (Z + gz - mz - ez) * wz_, d = my - o_; if (Math.abs(d) < 0.2) { const to = (o_ > 0.12 ? -0.2 : o_ < 0.02 ? 0.2 : d < 0 ? -0.2 : 0.2) - d, nx = X + gx - mx + wx_ * to, nz = Z + gz - mz + wz_ * to; if (Math.abs(ground(nx + wx_ * TIP, nz + wz_ * TIP, y + 0.45) - y) < 0.1 && Math.abs(ground(nx, nz, y + 0.45) - y) < 0.1) { gx += wx_ * to; gz += wz_ * to; f.nx += wx_ * to; f.nz += wz_ * to; } } } }
        } else { f.next = f.floor; if (brake > 0.05) { gx = f.gx; gz = f.gz; } }
        const soon = brake > 0.2 ? 40 : sets ? 26 : 12; f.gx = ease(f.gx, gx, soon, dt); f.gz = ease(f.gz, gz, soon, dt);
        if (f.own < 1) { f.own = Math.min(1, f.own + dt / f.took); const t = f.own * f.own * f.own * (10 - 15 * f.own + 6 * f.own * f.own); f.ox = (f.sx - tx) * (1 - t); f.oz = (f.sz - tz) * (1 - t); f.dx = f.dz = 0; lift = Math.sin(Math.PI * f.own) * (0.045 + Math.min(0.06, Math.hypot(f.sx - tx, f.sz - tz) * 0.09)); f.oyaw = ease(f.oyaw, 0, 12, dt); }
        else {
          /* A shoe left far behind by a turn on the way comes after him quickly, or he trails it like a lame one. */ const w = brake > 0.2 ? 24 : 13 + 12 * Math.max(smooth(0.55, 0.8, behind) * smooth(0.12, 0.3, Math.hypot(f.ox, f.oz)), smooth(0.15, 0.35, (-((f.ox - f.gx) * wx_ + (f.oz - f.gz) * wz_)))), e = Math.exp(-w * dt), rx = f.ox - f.gx, rz = f.oz - f.gz, jx = f.dx + rx * w, jz = f.dz + rz * w; f.dx = e * (f.dx - jx * w * dt); f.ox = f.gx + e * (rx + jx * dt); f.dz = e * (f.dz - jz * w * dt); f.oz = f.gz + e * (rz + jz * dt); f.oyaw = ease(f.oyaw, 0, 12, dt);
          // A shoe that has further to go than the take thinks is lifted a little, or it would skim.
          lift = Math.min(0.07, Math.hypot(f.ox, f.oz) * 0.22) * smooth(0, 0.08, f.since);
        }
        let x = tx + f.ox, z = tz + f.oz;
        // Leaving his place he is slower than the man of the take, who would put the foot down where he himself was by then. It waits where it is, and does not go back.
        if (this.leaves < 0.8 && ahead && f.own >= 1) { const ax = ahead[6], az = ahead[7], l = Math.hypot(ax, az) || 1, back = -((x - f.x) * ax + (z - f.z) * az) / l; if (back > 0 && (n === this.front || ((f.x - f.lx) * ax + (f.z - f.lz) * az) / l > 0.1)) { x += (ax / l) * back; z += (az / l) * back; f.ox = x - tx; f.oz = z - tz; f.dx = -f.wx; f.dz = -f.wz; } }
        // Going sideways or backwards behind a gun he closes his feet and never crosses them.
        if (this.apart > 0) { const own = ((x - other.x) * cy - (z - other.z) * sy) * (n ? 1 : -1), more = (Math.max(0, this.apart - own) + Math.min(0, WIDEST - own) * smooth(0.05, 0.09, this.apart) * smooth(3.2, 2.4, speed)) * (n ? 1 : -1) * smooth(0, 0.08, f.since); if (more) { x += more * cy; z -= more * sy; f.ox = x - tx; f.oz = z - tz; } }
        // Give the last shoe its own lane while it swings. A shoe already carrying never moves.
        if (this.ends && this.brace > 0 && other.down && speed < 2.8 && !climb.on) {
          const side = n ? 1 : -1, space = ((x - other.x) * cy - (z - other.z) * sy) * side;
          const push = side * Math.min(0.13, Math.max(0, 0.265 - space)) * this.brace * smooth(0, 0.14, f.since);
          x += push * cy; z -= push * sy;
          // Catch the trailing foot before it passes the planted one. If the surface
          // ends behind him, leave the choice to the normal foothold search.
          const back = (x - other.x) * sy + (z - other.z) * cy;
          if (speed < 1.6 && back > 0 && back < 0.265) {
            const trail = (0.265 - back) * smooth(0, 0.12, back) * smooth(1.6, 0.75, speed) * this.brace;
            const bx = x + trail * sy, bz = z + trail * cy;
            if (Math.abs(ground(bx, bz, y + 0.45) - y) < 0.04 && Math.abs(ground(bx + sy * SOLE, bz + cy * SOLE, y + 0.45) - y) < 0.04) {
              x = bx; z = bz;
            }
          }
        }
        // In front of something he cannot step onto, the shoe in the air stays in front of it too.
        if (f.next < y + CLIMB && Math.hypot(x - at[0], z - at[2]) > 0.05) { const l = Math.hypot(x - at[0], z - at[2]), ex = (x - at[0]) / l, ez = (z - at[2]) / l, tip = TIP + 0.02, high_ = (d: number) => ground(at[0] + ex * d, at[2] + ez * d, y + 0.45) - y > CLIMB; if (high_(l + tip) && !high_(0)) { let a = 0, b = l + tip; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (high_(m)) b = m; else a = m; } if (reaches(at[0], at[2], at[0] + ex * (l + tip), at[2] + ez * (l + tip), y, y + 0.45, ground) < 1) { const d = Math.max(0.02, a - tip); x = at[0] + ex * d; z = at[2] + ez * d; f.ox = x - tx; f.oz = z - tz; } } }
        f.vx = (x - f.x) * inv; f.vz = (z - f.z) * inv; f.x = x; f.z = z; f.yaw = tyaw + f.oyaw;
        // During a short recovery step the body has almost stopped while the shoe is
        // still travelling. Give the toe room to swing through before it takes weight.
        const travel = Math.hypot(f.vx, f.vz), clear = retreat ? smooth(0.9, 2.6, travel) * 0.04 : smooth(0.3, 1.5, travel) * 0.065;
        f.high = ease(f.high, Math.max(lift, clear - high), 30, dt);
        // Down when the take says so. The place is the one it has reached, only not half over an edge.
        // After a change of take it may still be on its way: then it lands first, softly.
        const bent = Math.abs(lean) > 0.1 || brake > 0.3, calm = Math.hypot(f.vx, f.vz) < (bent ? 1.8 : 1.1) && high < 0.045 && (brake < 0.2 || Math.hypot(f.ox - f.gx, f.oz - f.gz) < 0.05);
        // Braking he puts the foot down in front of him and keeps it there, as soon as it is low and no longer swings forwards.
        const props = brake > 0.4 && calm && !other.down && f.since > 0.1 && behind < -0.08; /* Nobody sets a shoe down two feet behind himself. */ const early = sets && f.since < 0.26 && hx_(f) < hx_(other) + (retreat ? 0.05 : 0.12) * Math.hypot(ahead![6], ahead![7]); const long_ = hops && this.leaves < 0.9 && !!ahead && other.down && f.since > SWINGS && hx_(f) > hx_(other) + 0.18 * Math.hypot(ahead[6], ahead[7]); /* The leg behind him has no more to give: the other one is put down now, or he would sink onto it. */ const due = other.down && speed > 0.6 && speed < 2.3 && brake < 0.2 && f.since > 0.15 && behind < -0.15 && -((other.x - at[0]) * vx + (other.z - at[2]) * vz) / speed > (this.apart > 0.02 ? TRAILS[0] : TRAILS[1]);
        if ((wants || props || long_ || due) && !early && !(false) && behind < 0.6 && f.own >= 1 && f.since > 0.07 && Math.hypot(f.ox, f.oz) < 0.4 && (calm || long_ || due || f.asked > (sets ? 0.02 : bent || hops ? 0.05 : 0.12))) { f.down = true; f.since = 0; this.settle(f, y, ground); }
      } else { const e = Math.exp(-55 * dt); f.x += f.vx * dt * e; f.z += f.vz * dt * e; f.vx *= e; f.vz *= e; f.high = ease(f.high, 0, 30, dt); if (hops) { const off = wrap(tyaw - f.yaw); f.yaw += off - clamp(off, -PIVOT, PIVOT); } }
      }
      // The floor: the shoe in the air already clears the step it is coming to.
      const most = Math.min(y + 0.45, Math.max(y + CLIMB, f.next + 0.02)), dx = -Math.sin(f.yaw), dz = -Math.cos(f.yaw); let h = ground(f.x, f.z, most); if (Number.isNaN(h)) h = f.floor; let tilt = 0;
      if (f.down) { const a = ground(f.x + dx * 0.07, f.z + dz * 0.07, h + 0.25), b = ground(f.x - dx * 0.15, f.z - dz * 0.15, h + 0.25), k = (a - b) / 0.22; if (Math.abs(k) < 0.55 && Math.abs(h - (a * 0.15 + b * 0.07) / 0.22) < 0.03) tilt = Math.atan(k); }
      else {
        // In the air it goes along the line from the foothold it left to the next one, early when that is higher and late when it is lower, and over every edge between.
        const a = ground(f.x + dx * TIP, f.z + dz * TIP, most), c = ground(f.x - dx * SOLE, f.z - dz * SOLE, most), all = Math.hypot(f.nx - f.lx, f.nz - f.lz), p = all > 0.08 ? clamp(Math.hypot(f.x - f.lx, f.z - f.lz) / all) : 1, up = f.next - f.lf, line = f.lf + up * (up > 0 ? smooth(0, 0.7, p) : smooth(0.25, 1, p));
        const top = Math.max(h, a || h, c || h, Math.abs(up) > 0.03 ? Math.min(line, Math.max(f.next, f.lf)) : h); if (top - h > 0.03 || Math.abs(up) > 0.03) h = top + 0.015; tilt = 0;
      }
      f.floor = f.down && Math.abs(h - f.floor) < 0.02 ? h : ease(f.floor, h, h > f.floor ? 32 : f.down ? 30 : 24, dt); const s = f.shoe; s.tilt = ease(s.tilt, tilt, 18, dt); s.load = ease(s.load, f.down ? 1 : 0, f.down ? 24 : 26, dt); s.base = f.floor; const over = climb.on ? 0 : high; s.y = f.floor + over * (1 - s.load) * this.rise[n] + f.high; s.clear = f.down ? 0 : 0.012;
      if (f.down) f.next = f.floor;
    }
    // The simulation climbs in jumps, the hips do not: they ride on the line from the foot that carries to the place where the other one will.
    const a = this.foot[0], b = this.foot[1], ax = a.down ? a.x : a.nx, az = a.down ? a.z : a.nz, ha = a.down ? a.floor : a.next, bx = b.down ? b.x : b.nx, bz = b.down ? b.z : b.nz, hb = b.down ? b.floor : b.next, ex = bx - ax, ez = bz - az, far2 = ex * ex + ez * ez, t = far2 < 4e-3 ? 0.5 : clamp(((at[0] - ax) * ex + (at[2] - az) * ez) / far2), /* Onto a block he is not lifted: the hips stay down until the shoe in front stands on it, and that leg pushes them up. */ rung = (f: Step, o: Step) => (f.down || (o.down ? o.floor : o.lf) > f.lf + 0.15 ? 0 : f.next - f.lf), up_ = climb.on || this.stairs > 0.2 ? 0 : Math.max(rung(a, b), rung(b, a)), waits = up_ > 0.2 && speed < 4.2 ? up_ * TREADS : 0, want = clamp(ha + (hb - ha) * t, y - 0.4, waits ? Math.max(y - 0.2, Math.min(a.lf, b.lf) + up_ - waits) : y + 0.4), w = 13, h = Math.min(dt, 1 / 30);
    // On an isolated step the next support is already visible to the planner. Do not inherit
    // its instantaneous vertical speed. The knee extends under the hips after the shoe lands.
    // On a flight the floor keeps moving, so follow its speed to keep the soles in reach.
    const difference = Math.abs(ha - hb);
    const step = smooth(0.08, 0.145, difference) * smooth(0.46, 0.38, difference) * (1 - this.stairs);
    this.riser = Math.max(step, this.riser * Math.exp(-5 * dt));
    const follows = 1 - 0.88 * this.riser;
    // Knowing how fast that line climbs, the spring does not hang behind it.
    this.wantV = ease(this.wantV, Math.abs(want - this.wanted) > 0.12 ? this.wantV : clamp((want - this.wanted) / Math.max(dt, 1e-3), -3, 3), 9, dt); this.wanted = want; this.levelV += ((want - this.level) * w * w + 2 * w * (this.wantV * follows - this.levelV)) * h; this.level += this.levelV * h; if (Math.abs(this.level - y) > 0.55) { this.level = y + Math.sign(this.level - y) * 0.55; }
    this.high = 0; if (speed > 0.5) this.foot.forEach((f, n) => { const o = this.foot[1 - n]; if (!f.down && o.down && f.next - f.lf > 0.2 && Math.abs(o.floor - f.lf) < 0.07) this.high = f.next - f.lf; });
    this.climbs = ease(this.climbs, speed > 0.5 ? clamp(this.levelV / speed, -0.8, 0.8) : 0, 7, dt);
    pose.root[1] += this.level - y - Math.max(0, stretch - 1) * 0.05 - this.lower; { const h_ = Math.min(dt, 1 / 30); this.dipV += (-this.dips * 260 - this.dipV * 21) * h_; this.dips = clamp(this.dips + this.dipV * h_, -0.02, 0.05); pose.root[1] -= this.dips; if (climb.on) pose.root[1] -= Math.cos((climb.phase - PUSHES[1]) * Math.PI * 4) * PUSHES[0] * this.stairs; } { const bal = this.balance; if (bal) { const hx = pose.root[0] * cy + pose.root[2] * sy + at[0], hz = pose.root[2] * cy - pose.root[0] * sy + at[2], mid = (f: Step, c: number) => (c ? f.z + Math.cos(f.yaw) * SOLE * 0.45 : f.x + Math.sin(f.yaw) * SOLE * 0.45); bal.step(dt, hx, hz, [mid(a, 0), mid(a, 1), a.shoe.load + 0.02, mid(b, 0), mid(b, 1), b.shoe.load + 0.02], vx, vz, climb.on || Math.abs(lean) > 0.14 ? 0 : (1 - smooth(0.05, 0.14, Math.abs(lean))) * (1 - this.stairs) * smooth(4, 2.6, speed) * smooth(0.25, 0.5, this.leaves) * this.stirs); pose.root[0] += bal.x * cy - bal.z * sy; pose.root[2] += bal.x * sy + bal.z * cy; } }
    this.mass.step(dt, pose.root, yaw, y); rig.solve(pose, 0, 1); rig.joint(pose, B.thighL); rig.joint(pose, B.thighR);
    { const back = (f: Step) => -((f.x - at[0]) * wx_ + (f.z - at[2]) * wz_), one = a.down && !b.down ? a : b.down && !a.down ? b : null; this.late = one && speed > 1.2 && speed < 3 && brake < 0.05 && !climb.on ? Math.max(0, back(one) - 0.2 - 0.1 * speed) : 0; }
    let short = 0;
    for (let n = 0; n < 2; n++) {
      const S = n ? 'R' : 'L', f = this.foot[n], foot = n ? B.footR : B.footL, toe = foot + 1, hip = (foot - 2) * 3, ankle = this.ankles[n], leg = (rig.length[`thigh${S}`] + rig.length[`calf${S}`]) * 0.985; q1.set(pose.q.subarray(foot * 4, foot * 4 + 4)); q2.set(pose.q.subarray(toe * 4, toe * 4 + 4)); if (this.stairs > 0.01) { const k = climb.on ? this.stairs : this.stairs * 0.5, h_ = wrap(f.yaw - yaw); qeuler(q3, 0, h_, -climb.heel[n], 0); qblend(q1, 0, q1, 0, q3, 0, k); qeuler(q3, 0, h_, -climb.heel[n] * 0.4, 0); qblend(q2, 0, q2, 0, q3, 0, k); }
      // On the receiving step let the ankle settle over the ball of the foot.
      const settle = this.rollIn > 0 && f.down && flat && !climb.on && !this.ends && uz < -0.92
        ? this.rollIn * smooth(0, 0.045, f.since) * smooth(0.19, 0.095, f.since) : 0;
      { const k = Math.max(1 - this.rise[n], settle); if (k > 0.01) { const h_ = wrap(f.yaw - yaw); qeuler(q3, 0, h_, 0, 0); qblend(q1, 0, q1, 0, q3, 0, k); qblend(q2, 0, q2, 0, q3, 0, k); } }
      const dx = f.x - at[0], dz = f.z - at[2];
      const rollOff = this.stroll && speed > 0.8 && speed < 2.25 && !this.ends && !climb.on && this.apart < 0.02 && uz < -0.92 && Math.abs(this.climbs) < 0.08
        ? 0.29 * smooth(0.14, 0.37, -dx * wx_ - dz * wz_) * smooth(0.8, 1.5, speed) * smooth(2.25, 1.75, speed) * f.shoe.load : 0;
      f.short = shoe(f.shoe, brake * smooth(-0.2, 0, speed > 0.3 ? (dx * vx + dz * vz) / speed : 0), q1, q2, wrap(f.yaw - yaw), dx * cy - dz * sy, f.shoe.y - y, dx * sy + dz * cy, pose.p[hip], pose.p[hip + 1], pose.p[hip + 2], leg, ankle, rollOff) * f.shoe.load; short = Math.max(short, f.short);
      const turn = ankle[3]; rotate(v0, 0, pose.q, (foot - 1) * 4, 0, 0, -1); rotate(v1, 0, pose.q, (foot - 2) * 4, 0, 0, -1); for (let k = 0; k < 3; k++) v0[k] += v1[k]; const ct = Math.cos(turn), st = Math.sin(turn), ax = was[n * 3], ay = was[n * 3 + 1], az = was[n * 3 + 2];
      v1[0] = v0[0] * ct + v0[2] * st + (n ? 1 : -1) * (0.03 + (hops || this.opens ? 0 : KNEES) * smooth(0, 0.12, this.leaves) * smooth(0.5, 0.3, this.leaves)); v1[1] = v0[1]; v1[2] = -v0[0] * st + v0[2] * ct; carry(v1, ax * ct + az * st, ay, -ax * st + az * ct, ankle[0] - pose.p[hip], ankle[1] - pose.p[hip + 1], ankle[2] - pose.p[hip + 2]);
      rig.reach(pose, foot - 2, foot - 1, foot, 'leg', S, ankle[0], ankle[1], ankle[2], v1[0], v1[1], v1[2]); rig.place(pose, foot, q1, 0); rig.joint(pose, foot); rig.place(pose, toe, q2, 0); rig.joint(pose, toe);
    }
    { const to = short > 0 ? this.lower + short * 1.1 : 0, k = short > 0 ? 20 : 7; this.lowerV += ((to - this.lower) * k * k - 2 * k * this.lowerV) * h; this.lower = clamp(this.lower + this.lowerV * h, 0, Math.max(0.05, (0.16 - Math.max(0, -gives)) * (1 - 0.7 * this.stairs))); }
  }
  /** The whole shoe goes on the tread. */
  private settle(f: Step, y: number, ground: (x: number, z: number, most: number) => number) {
    const fell = f.lf - f.next;
    if (Math.abs(fell) > 0.08 && Math.abs(fell) < 0.7) {
      // When the hips are already descending through a large step, only
      // the part of the landing they have yet to absorb bends the knees.
      const sinking = smooth(0.18, 0.30, fell) * smooth(0.4, 1.05, -this.levelV);
      this.dipV += fell > 0 ? GIVES[0] * clamp(fell / 0.17, 1, 1.7) * (1 - 0.88 * sinking) : GIVES[1];
    }
    const dx = -Math.sin(f.yaw), dz = -Math.cos(f.yaw), most = Math.min(y + 0.45, Math.max(y + CLIMB, f.next + 0.02)), h = ground(f.x, f.z, most); if (Number.isNaN(h)) return;
    if (ground(f.x + dx * TIP, f.z + dz * TIP, most) - h > 0.07) { f.x -= dx * TIP; f.z -= dz * TIP; }
    else if (h - ground(f.x + dx * 0.03, f.z + dz * 0.03, most) > 0.07) { f.x -= dx * 0.045; f.z -= dz * 0.045; }
  }
}
