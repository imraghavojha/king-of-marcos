import type * as THREE from 'three/webgpu';
import { eyeHeight } from '../../shared/movement.ts';
import { lensDip } from '../../shared/under.ts';
import { sway } from '../../shared/stunts.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import { ANIMS } from '../../shared/constants.ts';
import type { PlayerState, SoldierView, Vec3, VehicleId, VehicleState, WeaponId } from '../../shared/types.ts';
import { vehicleHeight, withinVehicle } from '../../shared/vehicle.ts';
import type { World } from '../../sim/world.ts';
import { direction, solidRay } from './aim.ts';
import { kickCurve, SIGNATURES } from '../combat/signatures.ts';
import { settings } from './settings.ts';
import { awnings } from './awnings.ts';
import { atLeaf } from './leaves.ts';

const SCOPED: Partial<Record<WeaponId, number>> = { huntingRifle: 0.42, battleRifle: 0.5, fiftyCal: 0.36 };
/** How far back and how high the camera rides, in metres. */
const SEAT: Record<VehicleId, [back: number, height: number]> = {
  pickup: [5.6, 2], sedan: [5.3, 1.85], suburban: [5.8, 2.1], golfCart: [4.6, 1.9], dirtBike: [3.9, 1.7], bus: [12.5, 3.9], glassBoat: [8.5, 3.4], horse: [5.7, 2.35],
};
/** Asked for less motion: nothing but the mouse moves the view. */
const calm = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion: reduce)');
/** Half width, height and half length of the engines, in the order of their kind. */
const ENGINES = [[1.5, 3, 2.5], [0.7, 1.4, 1], [1.2, 2.2, 2.6], [2.2, 11, 2.65], [1.1, 2.1, 0.3]];
const DEATH = ANIMS.indexOf('death');
const clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (value: number, target: number, rate: number, dt: number) => value + (target - value) * (1 - Math.exp(-rate * dt));

const hair = (v: number) => Math.round(v * 1e4) / 1e4;

/** Eight places across the picture, as tangents. */
const ACROSS = [-0.82, -0.59, -0.35, -0.12, 0.12, 0.35, 0.59, 0.82], /** Of the sixteen rays. */ FILLED = 8;

/** Metres of air under the lens where the ground rises behind him: more than the back of a seat. */
const ABOVE = 1.15;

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
  /** Whoever and whatever can get between him and the lens and is no wall: cars, horses, neighbours, friends. The game hands them over each frame. */
  others: { vehicles: readonly VehicleState[]; people?: readonly { position: Vec3; mode?: string }[]; players: readonly PlayerState[] } | null = null;
  /** Seconds something has hidden him, how far the lens has risen over it, and how near it had to come. */
  private hidden = 0;
  private over = 0;
  private before = 9;
  /** Radians a scene has tilted the view since a hand last moved it. */
  private tilted = 0;
  /** 0 with room behind him, 1 with a wall at his back. The lens then comes in over the shoulder, higher and wider, and nearer to his head: further out he would be beside the picture. */
  private tight = 0;
  /** The same for the lens as it stands: near to his head it sees wider. */
  private close = 0;
  private wait = 0;
  /** Seconds it has been sliding behind his head instead of coming in. */
  private slides = 0;
  /** For how long it has been getting tighter. */
  private pressing = 0;
  /** How much of the usual way to the side the lens may take and still see his head past the end of a wall. */
  private sees = 1;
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

  /** How fast the view is rising for a scene, radians a second, and how high something overhead lets it look. */
  private rising = 0;
  private roof = 0.6;
  private looked = 9;
  /** 0 to 1: the lens stands lower and further back than the view alone would put it, so that what is up there is over his head and not behind it. */
  private under = 0;
  private follow(dt: number, player: PlayerState, shown: Vec3, world: World | null) {
    const g = calm.matches ? null : this.guide;
    this.idle += dt;
    this.wider = ease(this.wider, g && !player.aiming ? g.wider : 0, 1.6, dt);
    this.further = ease(this.further, g && !player.aiming ? g.back : 0, 1.6, dt);
    // The mouse always wins. Half a second after it rests the pull comes back, softly.
    const want = g && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45 ? g.pull : 0;
    this.lean = ease(this.lean, want, want > this.lean ? 2 : 14, dt);
    this.looked += dt;
    if (!g && this.tilted && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45) {
      // It is over: down again to where he had it, as softly as it went up.
      this.crane(-this.tilted, 2.6, dt);
      if (Math.abs(this.tilted) < 0.004 && Math.abs(this.rising) < 0.01) this.tilted = this.rising = 0;
      return;
    }
    if (!g || this.lean < 0.01) { this.rising = 0; return; }
    const x = g.at[0] - shown[0], y = g.at[1] - shown[1] - 1.6, z = g.at[2] - shown[2], flat = Math.hypot(x, z);
    if (Math.hypot(x, y, z) < 1) return;
    const turn = Math.atan2(-x, -z) - this.yaw, side = Math.atan2(Math.sin(turn), Math.cos(turn)), high = Math.atan2(y, flat);
    if (this.looked > 0.2) { this.looked = 0; this.roof = this.above(world, shown, turn + this.yaw, Math.min(0.6, high), Math.hypot(x, y, z)); }
    const up = Math.max(-1.15, Math.min(this.roof, high)) - this.pitch;
    // A few degrees off is close enough. Beyond that never faster than a person turns the head.
    // Far out of sight it is a hand on the shoulder: a second, whatever the pull.
    const lost = Math.max(0, Math.min(1, (Math.max(Math.abs(side), Math.abs(up) * 1.4) - 0.6) / 0.8)), lean = this.lean / g.pull * (g.pull + (1 - g.pull) * lost);
    const step = (v: number, slack: number, most: number) => Math.sign(v) * Math.min(Math.max(0, Math.abs(v) - slack) * 2.4, most * (1 + lost)) * lean * dt;
    // Straight above or below there is no side to turn to.
    if (flat > 0.8) this.yaw += step(side, 0.08, 1.7);
    // Up and down like somebody at a crane: it sets off gently, takes about a second and comes to rest gently.
    this.crane(Math.sign(up) * Math.max(0, Math.abs(up) - 0.03), 1.2 + 3.6 * lean, dt);
  }
  private crane(way: number, w: number, dt: number) {
    this.rising = Math.max(-0.9, Math.min(0.9, this.rising + (way * w * w - 2 * w * this.rising) * dt));
    this.pitch += this.rising * dt;
    this.tilted += this.rising * dt;
  }
  /** The highest the view may go without looking at a ceiling. A thing that is far off and high up stands in the open; a roof is close. */
  private above(world: World | null, shown: Vec3, yaw: number, high: number, far: number) {
    const from: Vec3 = [shown[0], shown[1] + 1.6, shown[2]], near = Math.min(4.5, far * 0.5);
    for (let up = high; up > 0.087; up -= 0.08) if (solidRay(world, from, direction(yaw, up), near + 0.5, true) >= near) return up;
    return Math.min(high, 0.087);
  }

  turn(yaw: number, pitch: number) {
    if (Math.abs(yaw) + Math.abs(pitch) > 0.0004) this.idle = this.tilted = this.rising = 0;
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
    this.follow(dt, player, shown, world);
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
    const hangs = (1 - z) * (1 - this.tight), pivot: Vec3 = [shown[0] - this.trail[0] * hangs, this.floor + this.height, shown[2] - this.trail[1] * hangs];
    const usual = driving ? 0 : 0.5 + 0.12 * z, wantSide = driving ? 0 : Math.min(mix(usual, 0.14, this.tight), usual * this.sees) * this.side, sign = Math.sign(wantSide) || 1, beside = this.beside(world, pivot, right, sign, Math.abs(wantSide), driving);
    const side = sign * beside;
    this.crush = ease(this.crush, driving ? 0 : this.pressed(pivot, look), 2.2, dt);
    const over = [pivot[0] + right[0] * side, pivot[1] - (0.06 + 0.07 * this.tight) * (1 - z), pivot[2] + right[2] * side] as Vec3;
    // How tight it is, is asked of his usual place at the shoulder and never of the place the lens has just now, neither to the side nor in height.
    // Asked of that one, a door frame behind the shoulder sends it behind his head, there it has room and goes back to the shoulder, and so on in every picture.
    const room = usual * Math.abs(this.side), most = driving ? 0 : this.beside(world, pivot, right, sign, room, false), narrow = driving ? 0 : 1 - most / Math.max(0.01, room);
    const others = this.crush * (0.65 + 0.45 * this.low) * (1 - 0.6 * z) + this.over + (driving ? 0 : this.uphill(world, shown, over, yaw, pitch + this.tip, 2.3 + 0.78 * this.open) * (1 - z));
    let rise = others + 0.2 * narrow * (1 - this.tight) * (1 - 0.7 * z);
    // Outdoors a standing man fills six tenths of the picture's height, a running one half of it, as in The Last of Us and GTA V.
    // From further away nobody sees the weight on his feet.
    const far = 2.3 + 0.78 * this.open, want = driving ? seat[0] : far + (1.15 + 0.4 * this.low - far) * z + (0.32 * this.pace + this.further + 0.9 * this.under + 0.5 * this.crush) * (1 - z);
    // Looking up for a scene: his head goes into the lower third of the picture.
    const lifts = this.guide && !calm.matches && !driving ? clamp((this.pitch - 0.04) / 0.3) : 0;
    this.under = ease(this.under, lifts * (1 - z), 3, dt);
    const back_ = direction(yaw, pitch - 0.27 * this.under), behind: Vec3 = [-back_[0], -back_[1], -back_[2]];
    // The same way without the tip of a raised lens, for whatever decides about raising it.
    const level = direction(yaw, pitch + this.tip - 0.27 * this.under), plain: Vec3 = [-level[0], -level[1], -level[2]];
    let out = most, least = 9;
    // Beside the end of a wall there may be room at the shoulder and room behind it, and the wall is still between the lens and his head. Then nearer to
    // the line behind his head, until it sees him.
    if (!driving) for (const part of [1, 0.6, 0.25]) {
      out = Math.min(most, usual * part);
      const at: Vec3 = [pivot[0] + right[0] * sign * out, pivot[1] - 0.06 * (1 - z), pivot[2] + right[2] * sign * out];
      least = this.reach(world, at, right, plain, want, 0.22, 0.15, false);
      const back = Math.max(0.12, least), to: Vec3 = [at[0] + plain[0] * back - pivot[0], at[1] + plain[1] * back - pivot[1], at[2] + plain[2] * back - pivot[2]], l = Math.hypot(...to);
      if (solidRay(world, pivot, [to[0] / l, to[1] / l, to[2] / l], l, true) > l - 0.05) break;
    }
    this.sees = ease(this.sees, driving ? 1 : out < most - 0.001 ? out / usual : 1, 16, dt);
    // What is behind the lens is not in the picture, so with a wall at his back it may stand close to that.
    const spare = driving ? 0.22 : mix(0.22, 0.09, this.tight), wide = mix(0.15, 0.08, this.tight);
    // Up over his shoulder where it is narrow, but only if the lens can stand as far back up there as down here: under a lintel it cannot.
    if (rise > others + 0.01 && this.reach(world, [over[0], over[1] + rise, over[2]], right, plain, want, spare, wide, driving) < this.reach(world, over, right, plain, want, spare, wide, driving) - 0.1) rise = others;
    // Under a ceiling only as far as there is room.
    this.lift = rise < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 8, dt), solidRay(world, over, [0, 1, 0], rise + 0.3, true) - 0.3));
    this.tip = Math.atan(this.lift / 7);
    const base: Vec3 = [over[0], over[1] + this.lift, over[2]];
    let free = this.reach(world, base, right, behind, want, spare, wide, driving);
    // A door frame beside his shoulder, and behind his head there is room: the lens slides over there and keeps its distance. It takes a sixth of a
    // second for that. Come in for so short a time, and he is out of the picture.
    this.slides = !driving && free < this.back - 0.25 && this.slides < 0.25 && !this.crowded(world, base, behind, this.back, wide) && this.reach(world, [pivot[0] + right[0] * 0.14 * sign, base[1], pivot[2] + right[2] * 0.14 * sign], right, behind, want, spare, wide, false) > this.back - 0.1
      ? this.slides + dt : free < this.back - 0.25 ? 1 : 0;
    if (this.slides > 0 && this.slides < 0.25) free = this.back;
    free = this.beforeEngines(base, behind, free);
    if (!driving) {
      // Where it would stand if it had not risen over anything, for up there it may have more room, and then it would come down again, and so on.
      const unrisen: Vec3 = [over[0], over[1] + Math.max(0, rise - this.over), over[2]], far = this.over > 0.01 ? this.beforeEngines(unrisen, plain, this.reach(world, unrisen, right, plain, want, spare, wide, false)) : free;
      free = Math.min(free, this.dodge(dt, world, player, shown, unrisen, plain, far, z));
    }
    // He is through a door and the lens still in the room before it: then the frame is most of the picture. It goes after him, up to the opening.
    if (!driving) {
      let to = free; if (z < 0.5) for (; to > 1.15 && this.framed(world, base, behind, right, to); to = Math.max(1.15, to - 0.25));
      this.after = ease(this.after, free - to, to < free - this.after ? 11 : 5, dt); free -= Math.min(this.after, Math.max(0, free - 1.15));
    }
    // Closer than that and the lens would leave the room.
    free = Math.max(driving ? 0.35 : 0.12, free);
    // Out of a corner it hurries, or he walks out of the picture before it has got behind him.
    // Something it has just come in for may be there again in the next picture: it stays in for a moment before it goes out again.
    this.wait = free < this.back - 0.04 ? 0.15 : Math.max(0, this.wait - dt);
    this.back = free < this.back ? free : this.wait > 0 ? this.back : ease(this.back, free, 6 + 9 * this.tight, dt);
    // Past a door frame his shoulder has no room for two pictures, and the lens has three metres of it: then it takes its time, or the picture twitches.
    const press = driving ? 0 : clamp((1.15 - least) / 0.75);
    this.pressing = press > this.tight + 0.02 ? this.pressing + dt : 0;
    this.tight = ease(this.tight, press, press > this.tight && this.back > 1.15 ? 16 * clamp(this.pressing / 0.12) : 16, dt);
    this.close = ease(this.close, driving ? 0 : clamp((1.15 - Math.min(this.back, free)) / 0.75), 16, dt);
    // The blow drives the lens back too, as far as there is room.
    const ridden = driving ? this.back : Math.min(this.back + shove * punch, Math.max(this.back, free + 0.12));
    for (let i = 0; i < 3; i++) this.position[i] = base[i] + behind[i] * ridden;
    // Under water with him, and out of it with him.
    if (world?.under) this.position[1] += this.dip = ease(this.dip, driving ? 0 : lensDip(world, base, this.position), 12, dt);
    awnings().duck(base, this.position);

    camera.position.fromArray(this.position);
    this.tips(dt);
    camera.rotation.set(pitch, yaw, cant * punch + this.slant * (driving ? 0 : 1), 'YXZ');
    const scope = SCOPED[player.weapon] ?? 0.72;
    const fov = settings.fov * (1 + (scope - 1) * z) + 3 * this.pace + this.wider * (1 - z) + this.close * (17 - 6 * z) + (driving ? Math.min(8, speed * 0.3) : 0);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  /**
   * Something between the lens and him for more than a quarter of a second: a car roof, a low wall, a horse, somebody kneeling. The lens rises
   * until it sees his hips over it; what is too high for that it leaves behind itself. Judged from where the lens would be without that, or it
   * would go up and down. Returns the furthest it may stand.
   */
  private dodge(dt: number, world: World | null, player: PlayerState, shown: Vec3, from: Vec3, behind: Vec3, far: number, z: number) {
    const hips: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 0.55 : 0.95), shown[2]], head: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 1.05 : 1.6), shown[2]], up = player.stance === 'stand' || player.stance === 'crouch' || player.stance === 'air';
    const sees = (to: Vec3, rise: number, walls: boolean) => this.between(world, player, to, [from[0] + behind[0] * far, from[1] + behind[1] * far + rise, from[2] + behind[2] * far], walls);
    let rise = 0, near = 9;
    if (up && far > 0.9 && z < 0.5) {
      const free = far - 0.15, thing = sees(hips, 0, false); let body = sees(hips, 0, true);
      // A horse right before the lens fills the picture also from above. Then in front of it, if there is room between them.
      if (thing < free && thing > 1.1 && far - thing < 1.9) near = thing - 0.25;
      else if (body < free) { for (rise = 0.3; rise < 1.15 && body < free; rise += 0.3) body = sees(hips, rise, true); rise = body < free ? 0 : rise - 0.3; }
      // His head is hidden too, and not by a wall: those keep the lens away anyway.
      if (!rise && near === 9) { const face = sees(head, 0, false); if (face < free) near = Math.max(0.8, face - 0.3); }
    }
    this.hidden = rise || near < 9 ? Math.min(0.6, this.hidden + dt) : Math.max(0, this.hidden - dt * 0.8);
    const now = this.hidden > 0.25; if (now && rise) this.wants = rise; if (now && near < 9) this.before = near; if (!now) { this.wants = 0; this.before = 9; }
    this.over = ease(this.over, this.wants, this.wants > this.over ? 5 : 2.5, dt);
    return this.before;
  }
  private wants = 0;
  /**
   * The ground rises behind him: the rows of a stand, stairs he comes down, a bank. The lens would hang a hand over it, under the seats. It rises
   * with the ground instead. Only where the ground goes on as one: a table or a floor above it is something else.
   */
  private uphill(world: World | null, shown: Vec3, from: Vec3, yaw: number, pitch: number, far: number) {
    if (!world) return 0; const x = Math.sin(yaw), z = Math.cos(yaw), out = Math.cos(pitch) * far; let high = shown[1], last = 0, need = 0;
    for (let i = 1; i <= 4; i++) {
      const d = (out * i) / 4, h = world.groundHeight(from[0] + x * d, from[2] + z * d, high + 0.6); if (!(h - high < 0.55) || h < high - 0.1) break;
      high = h; last = h - shown[1]; need = last + ABOVE - (from[1] - Math.sin(pitch) * d - shown[1]);
    }
    const slope = clamp((last - 0.25) / 0.5); if (!slope || need <= 0) return 0;
    // Under a flight of stairs or the ceiling of a storey it stays as it is: raised there, close before a wall, it would look down on his cap.
    let roof = 9; for (const d of [0, 0.5, 1]) roof = Math.min(roof, solidRay(world, [from[0] + x * out * d, from[1] + 0.3 + last * d, from[2] + z * out * d], [0, 1, 0], 6, true)); return slope * clamp((roof - 2.2) / 0.8) * Math.max(0, Math.min(1.35, need / (1 + far / 7))); // Raised, the view tips down and takes the lens up once more.
  }
  /** Metres from a point on him towards the lens until something is in the way. */
  private between(world: World | null, me: PlayerState, a: Vec3, b: Vec3, walls: boolean) {
    const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= l;
    let free = walls ? Math.min(l, solidRay(world, a, d, l, true)) : l; const o = this.others; if (!o) return free;
    const post = (p: Vec3, r: number, h: number) => {
      const x = a[0] - p[0], z = a[2] - p[2], A = d[0] * d[0] + d[2] * d[2]; if (A < 1e-6 || x * x + z * z > (free + 2) ** 2) return; const B = x * d[0] + z * d[2], C = x * x + z * z - r * r, D = B * B - A * C; if (C < 0 || D < 0) return;
      const t = (-B - Math.sqrt(D)) / A, y = a[1] + d[1] * t - p[1]; if (t > 0 && t < free && y > 0 && y < h) free = t;
    };
    for (const p of o.people ?? []) if (p.mode !== 'carry') post(p.position, 0.32, 1.75);
    for (const p of o.players) if (p.id !== me.id && p.vehicle === null) post(p.position, 0.32, p.stance === 'crouch' || p.stance === 'downed' ? 1.1 : 1.8);
    for (const v of o.vehicles) {
      if (Math.hypot(v.position[0] - a[0], v.position[2] - a[2]) > free + 7) continue;
      const top = v.position[1] + (v.kind === 'horse' ? 1.75 : vehicleHeight[v.kind]);
      for (let t = 0.1; t < free; t += 0.12) if (a[1] + d[1] * t < top && a[1] + d[1] * t > v.position[1] && withinVehicle(v, a[0] + d[0] * t, a[2] + d[2] * t, 0.05)) { free = t; break; }
    }
    return free;
  }

  /** Metres to his side the lens has room for, up to `most`. */
  private beside(world: World | null, pivot: Vec3, right: Vec3, sign: number, most: number, driving: boolean) {
    let beside = Math.max(0, Math.min(most, solidRay(world, pivot, [right[0] * sign, 0, right[2] * sign], most + 0.2, true) - 0.2));
    // Next to a window the ray goes through the opening, and the point beside the shoulder stands inside the wall.
    while (!driving && beside > 0 && world?.blocked(pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside, 0.15, 0.2, false, true)) beside = Math.max(0, beside - 0.08);
    // Nor behind the boards of an engine.
    while (!driving && beside > 0 && !this.inEngine(...pivot) && this.inEngine(pivot[0] + right[0] * sign * beside, pivot[1], pivot[2] + right[2] * sign * beside)) beside = Math.max(0, beside - 0.08);
    return beside;
  }
  /** Metres the lens can go back from there. Five rays stand in for its width, so walls never cut into the picture. They fan out from his shoulder: a door frame right beside it is not in the way of a lens a metre behind. */
  private reach(world: World | null, base: Vec3, right: Vec3, behind: Vec3, want: number, spare: number, wide: number, driving: boolean) {
    // To a tenth of a millimetre: a ray right along an edge hits or misses it by its last digits, and a lens that is still settling by a hair would go in and out for ever.
    base = base.map(hair) as Vec3; behind = behind.map(hair) as Vec3;
    let free = want;
    for (const [across, up] of [[0, 0], [wide, 0], [-wide, 0], [0, wide * 0.85], [0, -wide * 0.85]]) {
      const k = 0.75 / want, d: Vec3 = [behind[0] + right[0] * across * k, behind[1] + up * k, behind[2] + right[2] * across * k], l = Math.hypot(d[0], d[1], d[2]); for (let i = 0; i < 3; i++) d[i] /= l;
      free = Math.min(free, solidRay(world, [base[0] + right[0] * across * 0.25, base[1] + up * 0.25, base[2] + right[2] * across * 0.25], d, (want + 0.25) * l, true) / l - spare);
    }
    // Rays can slip past the edge of a doorway or a stair wall. Come forward until the lens itself stands in the open.
    if (!driving) for (let i = 0; i < 16 && free > 0.12 && this.crowded(world, base, behind, free, wide); i++) free -= free > 0.6 ? 0.2 : 0.08;
    return free;
  }
  /** Metres the lens has gone after him through a door. */
  private after = 0;
  /** Do walls stand before more than half of the picture, between a lens so far behind him and him? Up to there it is a corner, and that is how a corner looks. */
  private framed(world: World | null, base: Vec3, behind: Vec3, right: Vec3, d: number) {
    const at: Vec3 = [base[0] + behind[0] * d, base[1] + behind[1] * d, base[2] + behind[2] * d], far = d - 0.35;
    const shut = (x: number, up: number) => { const l = Math.hypot(1, x, up), to: Vec3 = [(-behind[0] + right[0] * x) / l, (-behind[1] + up) / l, (-behind[2] + right[2] * x) / l]; return solidRay(world, at, to, far * l, true) < far * l - 0.01; };
    let n = 0; for (const x of ACROSS) for (const up of [0, 0.32]) if (shut(x, up)) n++; return n > FILLED;
  }
  private crowded(world: World | null, base: Vec3, behind: Vec3, d: number, wide: number) {
    const x = base[0] + behind[0] * d, y = base[1] + behind[1] * d, z = base[2] + behind[2] * d;
    return (world?.blocked(x, y - 0.1, z, wide, 0.2, false, true) ?? false) || atLeaf(x, y, z, wide);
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
