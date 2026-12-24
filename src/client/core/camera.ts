import type * as THREE from 'three/webgpu';
import { eyeHeight } from '../../shared/movement.ts';
import { lensDip } from '../../shared/under.ts';
import { sway } from '../../shared/stunts.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { ANIMS } from '../../shared/constants.ts';
import type { PlayerState, SoldierView, Vec3, VehicleId, WeaponId } from '../../shared/types.ts';
import type { World } from '../../sim/world.ts';
import { direction, solidRay } from './aim.ts';
import { kickCurve, SIGNATURES } from '../combat/signatures.ts';
import { settings } from './settings.ts';

const SCOPED: Partial<Record<WeaponId, number>> = { huntingRifle: 0.42, battleRifle: 0.5, fiftyCal: 0.36 };
/** How far back and how high the camera rides, in metres. */
const SEAT: Record<VehicleId, [back: number, height: number]> = {
  pickup: [5.6, 2], sedan: [5.3, 1.85], suburban: [5.8, 2.1], golfCart: [4.6, 1.9], dirtBike: [3.9, 1.7], bus: [12.5, 3.9], glassBoat: [8.5, 3.4], horse: [5.7, 2.35],
};
/** Asked for less motion: nothing but the mouse moves the view. */
/** Trial: radians per second at most, sideways. 0: as it was, up to 3.4. */
const GENTLE = Number((globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.KOM_PULL ?? 0) * Math.PI / 180;
const calm = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)');
/** Half width, height and half length of the engines, in the order of their kind. */
const ENGINES = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2.2, 11, 2.65], [1.1, 2.1, 0.3]];
const DEATH = ANIMS.indexOf('death');
const ease = (value: number, target: number, rate: number, dt: number) => value + (target - value) * (1 - Math.exp(-rate * dt));

/** Over-the-shoulder camera. `yaw` and `pitch` are where the player means to look; recoil and shake only move the picture. */
export class ChaseCamera {
  yaw = 0;
  pitch = 0;
  shoulder: 1 | -1 = 1;
  /** 0 at the hip, 1 fully aimed. */
  zoom = 0;
  readonly position: Vec3 = [0, 0, 0];
  private side = 1;
  private height = 1.6;
  private floor: number | null = null;
  private back = 2.4;
  private pace = 0;
  private low = 0;
  /** Metres the lens hangs behind him, x and z. */
  private trail = [0, 0];
  /** Siege engines are soldiers to the simulation, so rays through the world don't meet them. The game hands them over here. */
  army: SoldierView | null = null;
  /** 1 in the middle of a crowd. The lens then rises and looks over the heads, or the picture is full of other men's backs. */
  private crush = 0;
  private lift = 0;
  /** How far the raised lens looks down, in radians. What was under the crosshair a few steps ahead stays under it. Belongs to the aim. */
  tip = 0;
  /** 0 between walls or under a low ceiling, 1 outdoors. */
  private open = 1;
  private kick = [0, 0];
  private kickTarget = [0, 0];
  /** The blow of the last shot: metres back, radians up, radians of roll, and how long it takes to settle. */
  private blow = [0, 0, 0];
  private settle = 0.2;
  private sinceShot = 1;
  private streak = 0;
  private swing = [0, 0];
  private trauma = 0;
  private time = 0;

  /** What the moment is about, in the world. The view leans towards it while the player neither aims nor looks around. */
  guide: { at: Vec3; pull: number; wider: number; back: number } | null = null;
  /** The way up from a floor that tips under him, or null. The picture leans with it, slowly, by a quarter of it and never more than 4 degrees. */
  slope: Vec3 | null = null;
  private slant = 0;
  private slantTo = 1;
  private tips(dt: number) {
    const n = this.slope, tilt = n && !calm.matches ? Math.asin(Math.min(1, Math.hypot(n[0], n[2]))) : 0, side = n && tilt > 0.01 ? (n[0] * Math.cos(this.yaw) - n[2] * Math.sin(this.yaw)) / Math.sin(tilt) : 0;
    // Looking straight up or down the slope it leans on to the side it leant to before, a little less.
    if (Math.abs(side) > 0.3) this.slantTo = side > 0 ? -1 : 1;
    this.slant = ease(this.slant, this.slantTo * Math.min(0.07, tilt * 0.26) * Math.max(0.6, Math.abs(side)), 1.1, dt);
  }
  private idle = 0;
  private dip = 0;
  private lean = 0;
  private wider = 0;
  private further = 0;

  private follow(dt: number, player: PlayerState, shown: Vec3) {
    const g = calm.matches || !settings.leadView ? null : this.guide;
    this.idle += dt;
    this.wider = ease(this.wider, g && !player.aiming ? g.wider : 0, 1.6, dt);
    this.further = ease(this.further, g && !player.aiming ? g.back : 0, 1.6, dt);
    // The mouse always wins. Half a second after it rests the pull comes back, softly.
    // Whoever runs from the thing keeps his eyes on where he runs to.
    const [vx, , vz] = player.velocity, pace = Math.hypot(vx, vz), flees = GENTLE > 0 && !!g && pace > 2.5 && vx * (g.at[0] - shown[0]) + vz * (g.at[2] - shown[2]) < -0.35 * pace * Math.hypot(g.at[0] - shown[0], g.at[2] - shown[2]);
    const want = g && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45 && !flees ? g.pull : 0;
    this.lean = ease(this.lean, want, want > this.lean ? 2 : 14, dt);
    if (!g || this.lean < 0.01) return;
    const x = g.at[0] - shown[0], y = g.at[1] - shown[1] - 1.6, z = g.at[2] - shown[2], flat = Math.hypot(x, z);
    if (Math.hypot(x, y, z) < 1) return;
    const turn = Math.atan2(-x, -z) - this.yaw, side = Math.atan2(Math.sin(turn), Math.cos(turn)), up = Math.max(-1.15, Math.min(0.6, Math.atan2(y, flat))) - this.pitch;
    // A few degrees off is close enough. Beyond that never faster than a person turns the head.
    // Far out of sight it is a hand on the shoulder: a second, whatever the pull.
    const lost = Math.max(0, Math.min(1, (Math.max(Math.abs(side), Math.abs(up) * 1.4) - 0.6) / 0.8)), lean = this.lean / g.pull * (g.pull + (1 - g.pull) * lost);
    const slow = GENTLE ? 0.55 + 0.45 * lost : 1 + lost;
    const step = (v: number, slack: number, most: number) => Math.sign(v) * Math.min(Math.max(0, Math.abs(v) - slack) * 2.4, (GENTLE ? GENTLE * (most / 1.7) : most) * slow) * lean * dt;
    // Straight above or below there is no side to turn to.
    if (flat > 0.8) this.yaw += step(side, 0.08, 1.7);
    this.pitch += step(up, 0.05, 0.9);
  }

  turn(yaw: number, pitch: number) {
    if (Math.abs(yaw) + Math.abs(pitch) > 0.0004) this.idle = 0;
    this.yaw += yaw;
    this.pitch = Math.max(-1.35, Math.min(1.3, this.pitch + pitch));
  }

  /** Follows the same climb the simulation gives the bullets, so the crosshair stays honest. */
  shot(weapon: WeaponId, aiming: boolean) {
    const w = WEAPON_STATS[weapon];
    if (this.sinceShot > 0.3) this.streak = 0;
    const next = w.recoil[(this.streak + 1) % w.recoil.length];
    this.streak++;
    const climb = Math.min(aiming ? (w.pellets > 1 ? 0.72 : 1.2) : 2.3, this.streak * 0.26);
    this.kickTarget = [next[0] * climb, next[1] * climb];
    // What is left of the shot before adds to this one, so rapid fire builds up and then holds.
    const [back, climb_, roll, settle] = SIGNATURES[weapon].view, left = kickCurve(this.sinceShot, this.settle), side = this.streak % 2 ? 1 : -1;
    [back, climb_, roll * side].forEach((v, i) => { this.blow[i] = Math.max(-2.2 * Math.abs(v), Math.min(2.2 * Math.abs(v), this.blow[i] * left + v)); });
    this.settle = settle;
    this.sinceShot = 0;
    this.shake(Math.min(0.3, back * 2.2));
  }

  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }

  update(dt: number, player: PlayerState, shown: Vec3, world: World | null, camera: THREE.PerspectiveCamera, vehicle: VehicleId | null = null) {
    this.time += dt;
    this.sinceShot += dt;
    this.follow(dt, player, shown);
    const driving = player.vehicle !== null, down = player.stance === 'downed' || player.stance === 'dead';
    const speed = Math.hypot(player.velocity[0], player.velocity[2]), seat = SEAT[vehicle ?? 'pickup'];
    // The picture takes a third of a second. The gun is on target at once, so the first shot is never late.
    this.zoom = ease(this.zoom, player.aiming && !driving && !down ? (player.reloading ? 0.8 : 1) : 0, player.aiming ? 10 : 8, dt);
    this.side = ease(this.side, this.shoulder, 11, dt);
    this.pace = ease(this.pace, !driving && speed > 5 ? 1 : 0, 4, dt);
    // Somebody who crouches keeps their head lower than the eyes the simulation gives them. The lens goes down with it, or only the cap is in the picture.
    const low = !driving && player.stance === 'crouch' && !player.under;
    this.height = ease(this.height, driving ? seat[1] : low ? 1 : eyeHeight(player) + 0.08, 12, dt);
    this.low = ease(this.low, low ? 1 : 0, 10, dt);
    // Stairs and kerbs glide instead of stepping. Falls and jumps are followed directly.
    if (this.floor === null || Math.abs(shown[1] - this.floor) > 1.2 || player.stance === 'air') this.floor = shown[1];
    this.floor = ease(this.floor, shown[1], 18, dt);

    if (this.sinceShot > 0.3) this.kickTarget = [0, 0];
    const rate = this.sinceShot > 0.12 ? 9 : 34;
    this.kick[0] = ease(this.kick[0], this.kickTarget[0], rate, dt);
    this.kick[1] = ease(this.kick[1], this.kickTarget[1], rate, dt);
    const punch = kickCurve(this.sinceShot - dt, this.settle) * (0.35 + 0.65 * settings.shake), [shove, climb, cant] = this.blow;
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    const jolt = this.trauma * this.trauma * settings.shake * 0.045, t = this.time * 31;
    // The same swing the simulation gives the shots of somebody who hangs by one hand.
    const swing = sway(player);
    this.swing[0] = ease(this.swing[0], swing[0], 20, dt);
    this.swing[1] = ease(this.swing[1], swing[1], 20, dt);
    const yaw = this.yaw + this.swing[0] + this.kick[0] - cant * punch * 0.4 + jolt * (Math.sin(t) + Math.sin(t * 2.3 + 1)) * 0.5;
    const pitch = this.pitch - this.tip + this.swing[1] + this.kick[1] + climb * punch + jolt * (Math.sin(t * 1.3 + 2) + Math.sin(t * 2.9)) * 0.5;

    const z = this.zoom, look = direction(yaw, pitch), right: Vec3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
    // He sets off first and the lens after him; when he stops it comes up and settles. Aiming, it is on him to the millimetre.
    const lag = driving || calm.matches ? 0 : 0.05; for (const i of [0, 1]) this.trail[i] = ease(this.trail[i], player.velocity[i * 2] * lag, 5.5, dt);
    const pivot: Vec3 = [shown[0] - this.trail[0] * (1 - z), this.floor + this.height, shown[2] - this.trail[1] * (1 - z)];
    const wantSide = driving ? 0 : (0.5 + 0.12 * z) * this.side, sign = Math.sign(wantSide) || 1;
    const room = solidRay(world, pivot, [right[0] * sign, 0, right[2] * sign], Math.abs(wantSide) + 0.2) - 0.2;
    let beside = Math.max(0, Math.min(Math.abs(wantSide), room));
    // Next to a window the ray goes through the opening, and the point beside the shoulder stands inside the wall.
    while (!driving && beside > 0 && world?.blocked(pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside, 0.15, 0.2)) beside = Math.max(0, beside - 0.08);
    // Nor behind the boards of an engine.
    while (!driving && beside > 0 && !this.inEngine(...pivot) && this.inEngine(pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside)) beside = Math.max(0, beside - 0.08);
    const side = sign * beside;
    this.crush = ease(this.crush, driving ? 0 : this.pressed(pivot, look), 2.2, dt);
    const over = [pivot[0] + right[0] * side, pivot[1] - 0.06 * (1 - z), pivot[2] + right[2] * side] as Vec3, rise = this.crush * (0.65 + 0.45 * this.low) * (1 - 0.6 * z);
    // Under a ceiling only as far as there is room.
    this.lift = rise < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 8, dt), solidRay(world, over, [0, 1, 0], rise + 0.3) - 0.3));
    this.tip = Math.atan(this.lift / 7);
    const base: Vec3 = [over[0], over[1] + this.lift, over[2]];
    // Outdoors a standing man fills six tenths of the picture's height, a running one half of it, as in The Last of Us and GTA V.
    // From further away nobody sees the weight on his feet.
    const far = 2.3 + 0.78 * this.open, want = driving ? seat[0] : far + (1.15 + 0.4 * this.low - far) * z + (0.32 * this.pace + this.further + 0.5 * this.crush) * (1 - z);
    const behind: Vec3 = [-look[0], -look[1], -look[2]];
    // Five rays stand in for the width of the lens, so walls never cut into the picture.
    let free = want;
    for (const [across, up] of [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.13], [0, -0.13]])
      free = Math.min(free, solidRay(world, [base[0] + right[0] * across, base[1] + up, base[2] + right[2] * across], behind, want + 0.25) - 0.22);
    // Rays can slip past the edge of a doorway or a stair wall. Come forward until the lens itself stands in the open.
    const crowded = (d: number) => world?.blocked(base[0] + behind[0] * d, base[1] + behind[1] * d - 0.1, base[2] + behind[2] * d, 0.15, 0.2) ?? false;
    if (!driving) for (let i = 0; i < 16 && free > 0.12 && crowded(free); i++) free -= free > 0.6 ? 0.2 : 0.08;
    free = this.beforeEngines(base, behind, free);
    // Closer than that and the lens would leave the room.
    free = Math.max(driving ? 0.35 : 0.12, free);
    this.back = free < this.back ? free : ease(this.back, free, 6, dt);
    // The blow drives the lens back too, as far as there is room.
    const ridden = driving ? this.back : Math.min(this.back + shove * punch, Math.max(this.back, free + 0.12));
    for (let i = 0; i < 3; i++) this.position[i] = base[i] + behind[i] * ridden;
    // Under water with him, and out of it with him.
    if (world?.under) this.position[1] += this.dip = ease(this.dip, driving ? 0 : lensDip(world, base, this.position), 12, dt);

    camera.position.fromArray(this.position);
    this.tips(dt);
    camera.rotation.set(pitch, yaw, cant * punch + this.slant * (driving ? 0 : 1), 'YXZ');
    const scope = SCOPED[player.weapon] ?? 0.72;
    const fov = settings.fov * (1 + (scope - 1) * z) + 3 * this.pace + this.wider * (1 - z) + (driving ? Math.min(8, speed * 0.3) : 0);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  /** How closely men stand around the player and in front of the lens: 0 for one or two, 1 for a crowd. */
  private pressed(pivot: Vec3, look: Vec3) {
    const v = this.army, flat = Math.hypot(look[0], look[2]) || 1, bx = -look[0] / flat, bz = -look[2] / flat;
    if (!v) return 0;
    let men = 0;
    for (let i = 0; i < v.count; i++) {
      const x = v.x[i] - pivot[0], z = v.z[i] - pivot[2];
      if (x * x + z * z > 25 || v.anim[i] === DEATH || v.engine?.[i] || Math.abs(v.y[i] - pivot[1] + 1.6) > 1.5) continue;
      const along = Math.max(0, Math.min(3.8, x * bx + z * bz)), gap = Math.hypot(x - bx * along, z - bz * along);
      // Somebody in the line of sight hides the player. Somebody beside it only takes room.
      men += Math.max(0, Math.min(1, (1.7 - gap) / 0.9)) * (along > 0.3 ? 1 : 0.5);
    }
    return Math.max(0, Math.min(1, (men - 1) / 2.5));
  }

  /** How far back the lens can go before it stands inside a trebuchet, ballista, ram, tower or mantlet. */
  private beforeEngines(from: Vec3, d: Vec3, far: number) {
    if (!this.army?.engine) return far;
    // Whoever pushes against one is a hand's breadth inside it for a moment, until the host has put him back. That is not a
    // wall behind his back: first out of it, and only then does it count.
    let within = this.inEngine(...from);
    for (let t = 0; t < far; t += 0.1) {
      const hit = this.inEngine(from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t);
      if (hit && !within) return Math.max(0, t - 0.25);
      if (!hit) within = false;
    }
    // All the way through boards: really in there.
    return within ? 0 : far;
  }
  private inEngine(px: number, py: number, pz: number) {
    const v = this.army;
    if (!v?.engine) return false;
    for (let i = 0; i < v.count; i++) {
      const kind = v.engine[i];
      if (!kind || (v.x[i] - px) ** 2 + (v.z[i] - pz) ** 2 > 200) continue;
      // A tower that has gone over lies beside its wheels, on its right side. The box is the one of 04-new-year/siege.ts.
      const lies = kind === 4 && v.anim[i] === DEATH, [w, h, l] = lies ? [5.1, 3.6, 2.8] : ENGINES[kind - 1], off = lies ? 6.8 : 0, cos = Math.cos(v.yaw[i]), sin = Math.sin(v.yaw[i]);
      const x = px - v.x[i], y = py - v.y[i], z = pz - v.z[i];
      if (y > 0.3 && y < h && Math.abs(x * cos - z * sin - off) < w && Math.abs(x * sin + z * cos) < l) return true;
    }
    return false;
  }
}
