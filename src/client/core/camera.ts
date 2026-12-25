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

/** On foot, metres per second: how fast the lens may come in, unless a wall would really stand between them, and how fast it goes out again. */
export const IN = 3, OUT = 1;
/** Metres behind him between walls and under a ceiling: one distance for a whole flat or stairwell. */
export const ROOM = 2.2;
/** Metres it stands lower in there. Level with his eyes it cut him off at the hips: from the height of his shoulders his knees are in the picture. */
const LOW = 0.16;
/** Radians the view goes down at most for something less than a metre and a half beside his feet. */
const UNDER = 0.7;
/** Seconds after which it has made up its mind where to stand beside somebody who stands and looks. */
const SETTLES = 1.2;
/** Where the picture begins when nothing is in the way, metres from the lens. */
export const NEAR = 0.08;
/** Places on him that a wall may not cover: across and up, metres. */
const BODY = [[0, 1.62], [0, 1.2], [0.27, 1.35], [-0.27, 1.35], [0, 0.9]] as const;
/** How thick the side of a door frame is that only a ray from the lens meets, see `stands`. */
const JAMB = 0.3;
/** What of the picture before him always stays, metres: his back and what he carries on it. */
const CLEAR = 0.3;
/** Parts of the way to his shoulder it tries, the usual one first. */
const PARTS = [1, 0.6, 0.25, 0] as const;
/** Radians the view might turn next, and how much of the way in there is time for meanwhile. No nearer than SNUG for that. */
const FAN = [[-0.45, 0.3], [0.45, 0.3], [-0.9, 0.55], [0.9, 0.55]] as const, SNUG = 1.6;
/** How much larger he may become in a second, as a share: 4 % from one picture to the next at 30 a second. And as wide as the picture gets for that, degrees. */
export const GROWS = 1.0, WIDEST = 86;
/** Seconds the lens looks ahead along his way. */
export const AHEAD = [0, 0.2, 0.4] as const;
/** While he runs a scene tilts the view by no more than this: 5 degrees. And between walls it never turns it further from his way than this, or the way out is not in the picture. */
export const TILT = 0.087, WAY = 0.6;
/** Aiming, his head bends to the gun, which is in the hand of the shoulder one chose: metres, measured -0.05 to 0.2. And crouched it stands higher than otherwise. */
const BENDS = 0.07, UPRIGHT = 0.3;
/** Aiming: metres from the line behind his head to the lens, sideways and up taken together, that it keeps with room behind him (0) and with a wall at his back (1). Not reckoned from where the lens is just now, or the two would chase each other. Then neither head nor cap comes within 6 degrees of the crosshair, see tools/characters/locomotion/aims.ts. */
export const beyond = (tight: number) => 0.48 - 0.19 * tight;
/** Seconds the lens stays at the other shoulder at least once it has gone there for a wall. */
const OTHER = 0.6;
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
  /** -1 while he aims and the lens is at his other shoulder, because a wall stands at the usual one. Seconds since it went there or back. */
  private other: 1 | -1 = 1; private swapped = 9;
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
  private open = 1; private roofed = false; private asked = 9; private known_ = false;
  /** Under a roof? Asked eight times a second. A door frame, a balcony or an awning he passes is none yet. */
  private roofs(dt: number, world: World | null, p: Vec3) {
    if ((this.asked += dt) > 0.12) {
      this.asked = 0; let over = 0; for (const [x, z] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]]) if (solidRay(world, [p[0], p[1] + 1.55, p[2]], [x, 1.2, z].map((q) => q / Math.hypot(x, 1.2, z)) as Vec3, 3.4, true) < 3.3) over++;
      this.roofed = over >= (this.roofed ? 3 : 4); if (!this.known_) { this.known_ = true; this.open = this.roofed ? 0 : 1; }
    }
    this.open = this.open + Math.max(-dt / 0.45, Math.min(dt / 1.1, (this.roofed ? 0 : 1) - this.open));
  }
  /** 0 to 1: he runs. */
  private runs = 0;
  /** Seconds he has stood still. With a wall at his back the lens may then go right up to it. */
  /** Seconds neither he nor the view has moved, and where he looked then. */ private stays = 0; private faced = [0, 0];
  private rests = 0;
  /** 0 to 1: what the scene is about is far out of the picture. */
  private missed = 0;
  /** Radians by which a scene has turned the view since he set off. The keys keep meaning what they meant, or the scene would bend his way. The hand takes it back, and so does standing still. */
  bent = 0;
  /** The turn of the hand, radians a second, and where the view was in the last picture. */
  private spins = 0; private yawed = NaN;
  /** Which part of the way to his shoulder the lens takes, how long his head has been hidden, and what is left of the haste after aiming. */
  private part = 1; private behindWall = 0; private haste = 0;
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
  guide: { at: Vec3; pull: number; wider: number; back: number; /** Metres the lens stands lower. */ low?: number; /** The lens leaves his shoulder and stands here, for a scene that is behind him while he has only one way to run. */ stands?: Vec3 } | null = null;
  /** 0 to 1: how far it has left his shoulder for that, and the place. */
  private apart = 0; private spot: Vec3 = [0, 0, 0];
  /** No key is pressed: from now on they mean what the view shows. Not while the lens stands apart, or the next step would lead back into what he runs from. */
  letGo() { if (this.apart < 0.3) this.bent = 0; }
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
  private sunk = 0;

  /** How fast the view is rising for a scene, radians a second, and how high something overhead lets it look. */
  private rising = 0;
  private roof = 0.6;
  private looked = 9;
  /** 0 to 1: the lens stands lower and further back than the view alone would put it, so that what is up there is over his head and not behind it. */
  private under = 0;
  private follow(dt: number, player: PlayerState, shown: Vec3, world: World | null) {
    const g = calm.matches ? null : this.guide;
    this.idle += dt; const v = player.velocity, pace = Math.hypot(v[0], v[2]); this.rests = pace < 0.3 ? this.rests + dt : 0; this.runs = ease(this.runs, pace > 2.6 && player.vehicle === null ? 1 : 0, 5, dt);
    const stands = g?.stands ?? null; if (stands) this.spot = stands;
    this.apart = ease(this.apart, stands && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45 && player.vehicle === null ? 1 : 0, stands ? 2.2 : 3, dt); if (this.apart < 0.002) this.apart = 0;
    // The scene is over: the view goes back behind him, the way he has been running.
    if (!stands && this.apart && this.bent && this.idle > 0.45) { const back = this.bent * (1 - Math.exp(-5 * dt)); this.yaw -= back; this.bent -= back; }
    if (pace < 0.4 || player.vehicle !== null) { if (this.apart < 0.3 || player.vehicle !== null) this.bent = 0; } else if (player.aiming || this.sinceShot < 0.5) this.bent = ease(this.bent, 0, 8, dt);
    this.wider = ease(this.wider, g && !player.aiming ? g.wider : 0, 1.6, dt);
    this.further = ease(this.further, g && !player.aiming ? g.back : 0, 1.6, dt);
    this.sunk = ease(this.sunk, g && !player.aiming ? (g.low ?? 0) : 0, 1.6, dt);
    // The mouse always wins. Half a second after it rests the pull comes back, softly.
    const want = g && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45 ? g.pull : 0;
    this.lean = ease(this.lean, want, want > this.lean ? 2 + 4 * this.missed : 14, dt);
    this.looked += dt;
    if (!g && this.tilted && !player.aiming && this.sinceShot > 0.5 && this.idle > 0.45) {
      // It is over: down again to where he had it, as softly as it went up.
      this.crane(-this.tilted, 2.6 + 2 * this.runs, dt);
      if (Math.abs(this.tilted) < 0.004 && Math.abs(this.rising) < 0.01) this.tilted = this.rising = 0;
      return;
    }
    if (!g || (this.lean < 0.01 && !want)) { this.rising = this.missed = 0; return; }
    const from = stands ? [stands[0], stands[1] - 1.6, stands[2]] : shown, x = g.at[0] - from[0], y = g.at[1] - from[1] - 1.6, z = g.at[2] - from[2], flat = Math.hypot(x, z);
    if (Math.hypot(x, y, z) < 1) return;
    const turn = Math.atan2(-x, -z) - this.yaw, side = Math.atan2(Math.sin(turn), Math.cos(turn)), sheer = Math.atan2(y, flat);
    // Who runs needs the ground before him: then the view goes up or down by five degrees at most, and what is higher the wide lens shows over his head.
    const high = stands ? sheer : mix(sheer, Math.max(-TILT, Math.min(TILT, sheer)), this.runs);
    if (this.looked > 0.2) { this.looked = 0; this.roof = this.above(world, shown, turn + this.yaw, Math.min(0.6, high), Math.hypot(x, y, z)); }
    // What gives way under his own feet he sees from where he stands: looked at straight down, the lens would go up above him, into whatever the floor hangs from.
    const down = stands ? -1.15 : mix(-UNDER, -1.15, clamp(flat - 1.5)), up = Math.max(down, Math.min(this.roof, high)) - this.pitch;
    // A few degrees off is close enough. Beyond that never faster than a person turns the head.
    // Far out of sight it is a hand on the shoulder: a second, whatever the pull.
    const lost = Math.max(0, Math.min(1, (Math.max(Math.abs(side), Math.abs(up) * 1.4) - 0.6) / 0.8)); this.missed = lost; const lean = this.lean / Math.max(0.05, g.pull) * (g.pull + (1 - g.pull) * lost);
    const step = (v: number, slack: number, most: number) => Math.sign(v) * Math.min(Math.max(0, Math.abs(v) - slack) * 2.4, most * (1 + lost)) * lean * dt;
    // Almost straight above or below there is no side to turn to: he runs beneath it, and the view would swing right round.
    const beneath = clamp((1.15 - Math.abs(sheer)) / 0.25) * clamp((flat - 0.8) / 0.8); let to = side;
    // In a house his way stays in the picture: a door he cannot see he runs past.
    if (this.runs > 0.01 && this.open < 1 && !stands) { const way = Math.atan2(-v[0], -v[2]) - this.yaw, off = Math.atan2(Math.sin(way), Math.cos(way)); to = mix(to, Math.max(off - WAY, Math.min(off + WAY, side)), this.runs * (1 - this.open)); }
    const turned = step(to, 0.08, 1.7) * beneath; this.yaw += turned; if (pace >= 0.4 || this.apart > 0.05) this.bent += turned;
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
    this.yaw += yaw; this.bent -= Math.sign(this.bent) * Math.min(Math.abs(this.bent), Math.abs(yaw));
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
    if (driving || !(player.aiming || this.zoom > 0.4)) this.other = 1; this.swapped += dt;
    this.side = ease(this.side, this.shoulder * this.other, 11, dt);
    this.pace = ease(this.pace, !driving && speed > 5 ? 1 : 0, 4, dt);
    // Somebody who crouches keeps their head lower than the eyes the simulation gives them. The lens goes down with it, or only the cap is in the picture.
    const low = !driving && player.stance === 'crouch' && !player.under;
    this.height = ease(this.height, driving ? seat[1] + 0.2 * this.further : low ? 1 + UPRIGHT * this.zoom : eyeHeight(player) + 0.08, 12, dt);
    this.low = ease(this.low, low ? 1 : 0, 10, dt);
    // Stairs and kerbs glide instead of stepping. Falls and jumps are followed directly.
    if (this.floor === null || Math.abs(shown[1] - this.floor) > 1.2 || player.stance === 'air') this.floor = shown[1];
    this.floor = ease(this.floor, shown[1], 18, dt);

    this.roofs(dt, world, shown); if (Number.isNaN(this.yawed)) this.yawed = this.yaw; this.spins = ease(this.spins, Math.atan2(Math.sin(this.yaw - this.yawed), Math.cos(this.yaw - this.yawed)) / Math.max(dt, 1e-3), 14, dt); this.yawed = this.yaw;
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
    const hangs = (1 - z) * (1 - this.tight), pivot: Vec3 = [shown[0] - this.trail[0] * hangs, this.floor + this.height - this.sunk, shown[2] - this.trail[1] * hangs];
    const usual = driving ? 0 : 0.5 + 0.12 * z, wantSide = driving ? 0 : Math.min(mix(usual, player.aiming || z > 0.4 ? beyond(this.tight) + BENDS * this.other : 0.14, this.tight), usual * this.sees) * this.side, sign = Math.sign(wantSide) || 1, beside = this.beside(world, pivot, right, sign, Math.abs(wantSide), driving);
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
    const far = mix(ROOM, 3.08, this.open * this.open * (3 - 2 * this.open)), want = driving ? Math.max(seat[0] * 0.6, seat[0] + this.further) : far + (1.15 + 0.4 * this.low - far) * z + (0.32 * this.pace * this.open + this.further * (0.3 + 0.7 * this.open) + 0.9 * this.under + 0.5 * this.crush) * (1 - z);
    // Looking up for a scene: his head goes into the lower third of the picture.
    const lifts = this.guide && !calm.matches && !driving ? clamp((this.pitch - 0.04) / 0.3) : 0;
    this.under = ease(this.under, lifts * (1 - z), 3, dt);
    const back_ = direction(yaw, pitch - 0.27 * this.under), behind: Vec3 = [-back_[0], -back_[1], -back_[2]];
    // The same way without the tip of a raised lens, for whatever decides about raising it.
    const level = direction(yaw, pitch + this.tip - 0.27 * this.under), plain: Vec3 = [-level[0], -level[1], -level[2]];
    const jumped = !this.known_ || Math.hypot(shown[0] - this.stood[0], shown[1] - this.stood[1], shown[2] - this.stood[2]) > 2.5;
    const strict = driving || player.aiming || z > 0.4; let base: Vec3, free: number, out = most, least = 9;
    if (strict) {
    // Beside the end of a wall there may be room at the shoulder and room behind it, and the wall is still between the lens and his head. Then nearer to
    // the line behind his head, until it sees him.
    const shoulder = (way: number, room: number): [out: number, least: number] => { let out = room, least = 9; for (const part of [1, 0.6, 0.25]) {
      out = Math.min(room, usual * part);
      const at: Vec3 = [pivot[0] + right[0] * way * out, pivot[1] - 0.06 * (1 - z), pivot[2] + right[2] * way * out];
      least = this.reach(world, at, right, plain, want, 0.22, 0.15, false);
      const back = Math.max(0.12, least), to: Vec3 = [at[0] + plain[0] * back - pivot[0], at[1] + plain[1] * back - pivot[1], at[2] + plain[2] * back - pivot[2]], l = Math.hypot(...to);
      if (solidRay(world, pivot, [to[0] / l, to[1] / l, to[2] / l], l, true) > l - 0.05) break;
    } return [out, least]; };
    if (!driving) {
      [out, least] = shoulder(sign, most);
      // A wall at this shoulder: over to the other one, if there is clearly more room.
      const worth = (out: number, least: number) => Math.min(1, out / 0.4) + Math.min(1, least / 1.15), here = worth(out, least);
      if (here < 1.6 && this.swapped > OTHER && sign === Math.sign(this.shoulder * this.other)) { const [o, l] = shoulder(-sign, this.beside(world, pivot, right, -sign, usual, false)); if (worth(o, l) > here + 0.35) { this.other = this.other === 1 ? -1 : 1; this.swapped = 0; } }
    }
    this.sees = ease(this.sees, driving ? 1 : out < most - 0.001 ? out / usual : 1, 16, dt);
    // What is behind the lens is not in the picture, so with a wall at his back it may stand close to that.
    const spare = driving ? 0.22 : mix(0.22, 0.09, this.tight), wide = mix(0.15, 0.08, this.tight);
    // Up over his shoulder where it is narrow, but only if the lens can stand as far back up there as down here: under a lintel it cannot.
    if (rise > others + 0.01 && this.reach(world, [over[0], over[1] + rise, over[2]], right, plain, want, spare, wide, driving) < this.reach(world, over, right, plain, want, spare, wide, driving) - 0.1) rise = others;
    // Under a ceiling only as far as there is room.
    this.lift = rise < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 8, dt), solidRay(world, over, [0, 1, 0], rise + 0.3, true) - 0.3));
    // No room at either side, or on its way from one to the other: over his head instead of behind it. Never for more than its usual place at the shoulder gives him: with room it does not rise at all.
    const round = driving ? 0 : Math.sqrt(Math.max(0, Math.min(beyond(this.tight), usual - BENDS * this.other) ** 2 - (side - BENDS * this.shoulder) ** 2)) * clamp((z - 0.15) / 0.5); if (round > this.lift) this.lift = Math.max(this.lift, Math.min(round, solidRay(world, over, [0, 1, 0], round + 0.2, true) - 0.15));
    this.tip = Math.atan(this.lift / 7);
    base = [over[0], over[1] + this.lift, over[2]];
    free = this.reach(world, base, right, behind, want, spare, wide, driving);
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
    this.part = usual > 0.01 ? clamp(beside / usual) : 1; this.haste = driving ? 0 : 1; this.behindWall = 0;
    } else {
      // On foot, not aiming: nothing leaps. What it needs in 0.2 and 0.4 s along his way it begins to do now.
      this.haste = Math.max(0, this.haste - dt / 0.7);
      const room_ = Math.abs(this.side) * usual, high = -(0.06 + 0.07 * this.tight + LOW * (1 - this.open)) * (1 - z), views = this.soon(world, player, pivot, yaw, pitch);
      if (rise > others + 0.01 && this.stands(world, pivot, right, plain, usual * this.part, high + rise, want) < this.stands(world, pivot, right, plain, usual * this.part, high + others, want) - 0.1) rise = others;
      this.lift = rise < 0.01 && this.lift < 0.01 ? 0 : Math.max(0, Math.min(ease(this.lift, rise, 6, dt), solidRay(world, over, [0, 1, 0], Math.max(rise, this.lift) + 0.3, true) - 0.3));
      this.tip = Math.atan(this.lift / 7);
      // As far to his shoulder as it can be without coming nearer for it, now and soon.
      let best = -9, much = want, take = this.part; for (const part of PARTS) {
        let far = want; for (const s of views) { const most_ = part ? this.beside(world, s.pivot, s.right, sign, room_ * part, false) : 0; far = Math.min(far, this.stands(world, s.pivot, s.right, s.behind, sign * most_, high + this.lift, want) + s.t * this.goes() * 0.85); if (far < best - 0.5) break; }
        const worth = far - 0.3 * (1 - part) + (part === this.chosen ? 0.12 : 0); if (worth > best) { best = worth; much = far; take = part; } if (far > want - 0.02) break;
      }
      if (this.aside) { take = this.chosen; much = Math.min(want, this.stands(world, pivot, right, plain, sign * this.beside(world, pivot, right, sign, room_ * take, false), high + this.lift, want)); }
      // Its place and how tight it finds it there each change the other, on a knife's edge for ever. Once he and the view have been still for a moment, both stay as they are.
      this.stays = this.rests < 0.1 || Math.abs(Math.sin((yaw - this.faced[0]) / 2)) > 0.002 || Math.abs(pitch - this.faced[1]) > 0.004 ? 0 : this.stays + dt; if (!this.stays) this.faced = [yaw, pitch]; const settled = this.stays > SETTLES; if (settled && !this.aside) take = this.chosen;
      this.chosen = take; this.part += Math.max(-4.4 * dt, Math.min(3 * dt, (Math.min(take, mix(1, 0.28, this.tight)) - this.part) * (1 - Math.exp(-12 * dt)) * 2));
      const across = sign * this.beside(world, pivot, right, sign, room_ * this.part, false); base = [pivot[0] + right[0] * across, pivot[1] + high + this.lift, pivot[2] + right[2] * across];
      // Where a turn of the view would sweep it into a wall it stands nearer beforehand: that is what makes one distance for a whole narrow place.
      if (this.open < 0.99) { let snug = 9; for (const [turn, spare_] of FAN) { const d = direction(yaw + turn, pitch + this.tip), c = Math.cos(yaw + turn), n = -Math.sin(yaw + turn); snug = Math.min(snug, this.stands(world, pivot, [c, 0, n], [-d[0], -d[1], -d[2]], sign * room_ * 0.25, high, want) + spare_); } this.snug = ease(this.snug, Math.max(mix(SNUG, 1, this.tight), Math.min(want, snug)), snug < this.snug ? 6 : 1.2, dt); much = Math.min(much, mix(this.snug, want, this.open)); }
      least = much; free = this.beforeEngines(base, behind, much);
      const unrisen: Vec3 = [base[0], base[1] - this.over, base[2]], far_ = this.over > 0.01 ? this.beforeEngines(unrisen, plain, Math.min(this.stands(world, pivot, right, plain, across, high + this.lift - this.over, want), this.open < 0.99 ? mix(this.snug, want, this.open) : want)) : free;
      free = Math.max(0.12, Math.min(free, this.dodge(dt, world, player, shown, unrisen, plain, far_, z)));
      // Something stood in its way when it went out: it stays in front of that until he or the view has moved.
      if (this.stop < 9) { if (Math.hypot(shown[0] - this.stopAt[0], shown[2] - this.stopAt[1]) > 0.25 || Math.abs(Math.sin((this.yaw - this.stopAt[2]) / 2)) > 0.05 || Math.abs(this.pitch - this.stopAt[3]) > 0.1 || Math.abs(this.part - this.stopAt[4]) > 0.1) { this.stop = 9; this.aside = false; } else free = Math.min(free, this.stop); }
      // In at 3 m/s and out at 1, and near to him slower still: what counts is how much larger he becomes.
      if (free < this.back) { this.wait = 0.4; this.back = Math.max(free, this.back - this.goes() * dt * Math.min(1, 0.2 + (this.back - free) * 6)); }
      else if ((this.wait -= dt * (1 + 9 * this.haste)) <= 0) this.back = Math.min(free, this.back + Math.min(OUT + 1.6 * this.open * this.open + 5 * this.haste, 0.1 + 1.1 * this.back + 5 * this.haste) * dt * Math.min(1, (free - this.back) * 3 + 0.05));
      // On his way such a wall is left out of the picture, see `thin`. Where he and the view stand still the lens comes in and stays there.
      // Only a wall that really is between them, or one the lens would stand in, brings it in at once. An edge that passes in a tenth of a second does not.
      let now = this.stands(world, pivot, right, behind, across, high + this.lift, this.back); const in_ = now < this.back - 0.02;
      this.sided += dt; this.cut = ''; this.behindWall = in_ ? this.behindWall + dt : 0; if (jumped) this.back = Math.min(want, now); else if (in_ && (this.stays > 0 || this.shut > 0.03) && (this.behindWall > 0.12 || (this.behindWall > 0.02 && !this.passes(world, views, sign * this.beside(world, views[1].pivot, views[1].right, sign, room_ * this.part, false), high + this.lift)))) { this.cut = `${this.back.toFixed(2)} to ${now.toFixed(2)}, ${this.behindWall > 0.1 ? 'hidden' : 'in a wall'}, part ${this.part.toFixed(2)} of ${take}, soon ${much.toFixed(2)}, turns ${this.spins.toFixed(1)}`;
        // Nearer to his shoulder or behind his head it may keep its distance: a hand's breadth aside is seen far less than twice his size.
        // But only once in a while: if that is undone at once, the two would take turns for ever.
        const again = this.sided < 0.5; if (now < this.back - 0.25 && !again) for (const part of PARTS) { const aside = sign * this.beside(world, pivot, right, sign, room_ * part, false), there = this.stands(world, pivot, right, behind, aside, high + this.lift, this.back); if (there > now + 0.2) { now = there; this.part = this.chosen = part; this.aside = true; this.sided = 0; for (const i of [0, 2]) base[i] = pivot[i] + right[i] * aside; } }
        // A post with room behind it, and he fills the picture: once over it to the other side. Otherwise it stays on this one.
        const over_ = now < 0.8 && free > now + 0.3 ? this.stands(world, pivot, right, behind, across, high + this.lift, free) : 0; if (over_ > now + 0.3) this.back = over_; else if (this.aside && now > this.back - 0.02) { this.stop = 8; this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; } else { this.back = now; this.stop = Math.max(0.12, now - 0.01); this.stopAt = [shown[0], shown[2], this.yaw, this.pitch, this.part]; }
        this.behindWall = 0; }
      if (!settled) this.tight = ease(this.tight, clamp((1.15 - Math.min(least, this.before)) / 0.75), 7, dt); this.close = clamp((1.15 - this.back) / 0.75);
    }
    for (let i = 0; i < 3; i++) this.stood[i] = shown[i];
    // The blow drives the lens back too, as far as there is room.
    const ridden = driving ? this.back : Math.min(this.back + shove * punch, Math.max(this.back, free + 0.12));
    for (let i = 0; i < 3; i++) this.position[i] = base[i] + behind[i] * ridden;
    if (this.apart) { const k = this.apart * this.apart * (3 - 2 * this.apart); for (let i = 0; i < 3; i++) this.position[i] = mix(this.position[i], this.spot[i], k); }
    // Under water with him, and out of it with him.
    if (world?.under) this.position[1] += this.dip = ease(this.dip, driving ? 0 : lensDip(world, base, this.position), 12, dt);
    awnings().duck(base, this.position);

    camera.position.fromArray(this.position);
    this.tips(dt);
    camera.rotation.set(pitch, yaw, cant * punch + this.slant * (driving ? 0 : 1), 'YXZ');
    const scope = SCOPED[player.weapon] ?? 0.72;
    let fov = settings.fov * (1 + (scope - 1) * z) + 3 * this.pace + this.wider * (1 - z) + this.close * (17 - 6 * z) + (driving ? Math.min(8, speed * 0.3) : 0);
    // A wall brought it in at once: then the picture grows wider for that moment, and he becomes larger little by little and not by a leap.
    const half = (v: number) => Math.tan((v * Math.PI) / 360), size = 1 / (Math.max(0.12, ridden) * half(fov)); if (strict || jumped) this.size = size; else {
      this.size = Math.max(this.size * (1 - GROWS * dt), Math.min(this.size * (1 + GROWS * dt), size)); if (size > this.size) { const need = (Math.atan(1 / (Math.max(0.12, ridden) * this.size)) * 360) / Math.PI; fov = Math.max(fov, Math.min(WIDEST, need)); this.size = 1 / (Math.max(0.12, ridden) * half(fov)); }
    }
    const near = driving || down || this.apart > 0.05 || !world ? NEAR : this.thin(dt, world, player, shown, pitch, yaw, fov);
    if (Math.abs(camera.fov - fov) > 0.01 || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  /** Metres behind him at which something stopped it on its way out, and where he stood and looked then: x, z, yaw, pitch, and how far at his shoulder it was. */
  private aside = false; private stop = 9; private stopAt = [0, 0, 0, 0, 0];
  private snug = ROOM; private size = 1;
  /** Metres a second it may come in now: near to him less, for there every hand's breadth makes him much larger. */
  private goes() { return Math.min(IN, 0.12 + this.back); }
  /** Metres from the lens at which the picture begins, and seconds he has been behind a wall that could not be left out. */
  private near = NEAR; private shut = 0; /** Seconds since it stepped aside for a wall. */ private sided = 9;
  /**
   * He is through a door, the view turns, and the wall beside the frame sweeps between him and the lens. Then the picture begins behind that wall
   * and not before it: he is never hidden, and the lens need not leap after him. Never nearer to him than his own back, and never so far that the floor
   * or a ceiling before the lens would be left out as well. Returns where the picture begins.
   */
  private thin(dt: number, world: World, player: PlayerState, shown: Vec3, pitch: number, yaw: number, fov: number) {
    const eye = this.position, look = direction(yaw, pitch), rx = Math.cos(yaw), rz = -Math.sin(yaw), tall = player.stance === 'crouch' ? 0.65 : 1, d: Vec3 = [0, 0, 0], at: Vec3 = [0, 0, 0]; let need = 0, middle = 0, him = 9;
    for (const [side, up] of BODY) {
      at[0] = shown[0] + rx * side; at[1] = this.floor! + up * tall; at[2] = shown[2] + rz * side; let l = 0, deep = 0; for (let i = 0; i < 3; i++) { d[i] = eye[i] - at[i]; deep -= d[i] * look[i]; l += d[i] * d[i]; } l = Math.sqrt(l); if (l < 0.3 || deep < 0.3) continue;
      if (!side) him = Math.min(him, deep); for (let i = 0; i < 3; i++) d[i] /= l; let hit = solidRay(world, at, d, l, true), more = 0.07; if (hit >= l - 0.02) { for (let i = 0; i < 3; i++) d[i] = -d[i]; const there = solidRay(world, eye, d, l, true); if (there < l - 0.02) { hit = l - there; more = JAMB; } } if (hit < l - 0.02 && hit > 0.03) { const from = Math.min(deep * (1 - hit / l) + more, more === JAMB ? Math.max(him - CLEAR, deep * (1 - hit / l) + 0.07) : 9); need = Math.max(need, from); if (!side && up > 1) middle = Math.max(middle, from); }
    }
    const half = (fov * Math.PI) / 360; let most = him - CLEAR; for (const way of [-1, 1]) { const a = way * pitch + half; if (a > 0.05) { const gap = way < 0 ? eye[1] - this.floor! : solidRay(world, [shown[0], this.floor! + 1.2 * tall, shown[2]], [0, 1, 0], 4) + this.floor! + 1.2 * tall - eye[1]; most = Math.min(most, (Math.max(0, gap) / Math.sin(a)) * Math.cos(half) * 0.93); } }
    this.shut = middle > most + 0.05 ? this.shut + dt : 0; const to = Math.max(NEAR, Math.min(need, most));
    // At once when it is needed, for he may not be hidden for more than one picture, and gone again a little later than the wall.
    this.near = to > this.near ? to : ease(this.near, to, 14, dt); if (this.near < NEAR + 0.004) this.near = NEAR; return Math.min(this.near, Math.max(NEAR, most));
  }
  /** Why the lens was brought in at once, for the measure. */ cut = '';
  private chosen = 1; private readonly stood: Vec3 = [0, 0, 0];
  /** Where he and the view will be, if both go on as they do. No further than the next wall. */
  private soon(world: World | null, player: PlayerState, pivot: Vec3, yaw: number, pitch: number) {
    const v = player.velocity, speed = Math.hypot(v[0], v[2]), way: Vec3 = [v[0] / (speed || 1), 0, v[2] / (speed || 1)], room = speed > 0.3 ? Math.max(0, solidRay(world, pivot, way, speed * 0.4 + 0.4, true) - 0.35) : 0;
    return AHEAD.map((t) => { const far = Math.min(speed * t, room), turn = yaw + Math.max(-0.8, Math.min(0.8, this.spins * t * 0.8)), d = direction(turn, pitch); return { t, pivot: [pivot[0] + way[0] * far, pivot[1], pivot[2] + way[2] * far] as Vec3, right: [Math.cos(turn), 0, -Math.sin(turn)] as Vec3, behind: [-d[0], -d[1], -d[2]] as Vec3 }; });
  }
  /** Is what hides him now only an edge that goes by? In a fifth of a second the lens would see him again from where it is. */
  private passes(world: World | null, views: { pivot: Vec3; right: Vec3; behind: Vec3 }[], across: number, up: number) { const v = views[1]; return this.stands(world, v.pivot, v.right, v.behind, across, up, this.back) > this.back - 0.02; }
  /** Metres behind him, at most `want`, at which the lens stands in the open and sees his head. What the way there passes beside his shoulder, a door frame, a post, does not count. */
  private stands(world: World | null, pivot: Vec3, right: Vec3, behind: Vec3, across: number, up: number, want: number) {
    if (!world) return want; const base: Vec3 = [pivot[0] + right[0] * across, pivot[1] + up, pivot[2] + right[2] * across].map(hair) as Vec3, back = behind.map(hair) as Vec3, d: Vec3 = [0, 0, 0], e: Vec3 = [0, 0, 0], at: Vec3 = [0, 0, 0];
    // And back again: a ray that goes into the opening of a door does not notice the jamb it leaves through. From the other side that is a wall.
    const back_ = (l: number) => { for (let i = 0; i < 3; i++) { at[i] = pivot[i] + d[i] * l; e[i] = -d[i]; } return solidRay(world, at, e, l, true) > l - 0.02; };
    const good = (far: number) => { let l = 0; for (let i = 0; i < 3; i++) { d[i] = base[i] + back[i] * far - pivot[i]; l += d[i] * d[i]; } l = Math.sqrt(l); if (l < 0.05) return true; for (let i = 0; i < 3; i++) d[i] /= l; const spare = this.rests > 0.4 ? Math.max(0.07, Math.min(0.13, 0.07 + (far - 0.25) * 0.6)) : 0.13; return solidRay(world, pivot, d, l + 0.2, true) > l + spare && !this.crowded(world, base, back, far, spare) && back_(l); };
    if (good(want)) return want; for (let far = want - 0.15; far > 0.12; far -= 0.15) if (good(far)) { let a = far, b = far + 0.15; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (good(m)) a = m; else b = m; } return a; }
    return 0.12;
  }

  /**
   * Something between the lens and him for more than a quarter of a second: a car roof, a low wall, a horse, somebody kneeling. The lens rises
   * until it sees his hips over it; what is too high for that it leaves behind itself. Judged from where the lens would be without that, or it
   * would go up and down. Returns the furthest it may stand.
   */
  private dodge(dt: number, world: World | null, player: PlayerState, shown: Vec3, from: Vec3, behind: Vec3, far: number, z: number) {
    const hips: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 0.55 : 0.95), shown[2]], head: Vec3 = [shown[0], shown[1] + (player.stance === 'crouch' ? 1.05 : 1.6), shown[2]], up = player.stance === 'stand' || player.stance === 'crouch' || player.stance === 'air';
    const sees = (to: Vec3, rise: number, walls: boolean) => this.between(world, player, to, [from[0] + behind[0] * far, from[1] + behind[1] * far + rise, from[2] + behind[2] * far], walls);
    let rise = 0, near = 9, bar = 0;
    if (up && far > 0.9 && z < 0.5) {
      const free = far - 0.15, thing = sees(hips, 0, false); let body = sees(hips, 0, true);
      // A horse right before the lens fills the picture also from above. Then in front of it, if there is room between them.
      if (thing < free && thing > 1.1 && far - thing < 1.9) near = thing - 0.25;
      else if (body < free) { for (rise = 0.3; rise < 1.15 && body < free; rise += 0.3) body = sees(hips, rise, true); rise = body < free ? 0 : rise - 0.3; }
      // A bar thinner than an arm keeps no lens away, but it lies across his back: on a catwalk the lens hangs outside the rail. It goes up until the bar passes under his hips.
      if (!rise && near === 9 && world) { const chest: Vec3 = [shown[0], shown[1] + 1.2, shown[2]]; const d: Vec3 = [from[0] + behind[0] * far - chest[0], from[1] + behind[1] * far - chest[1], from[2] + behind[2] * far - chest[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; if (solidRay(world, chest, d, l) < l - 0.02 && solidRay(world, chest, d, l, true) >= l - 0.02) bar = 0.24; /* With the tip of the view a third of a metre. */ }
      // His head is hidden too, and not by a wall: those keep the lens away anyway.
      if (!rise && near === 9) { const face = sees(head, 0, false); if (face < free) near = Math.max(0.8, face - 0.3); }
    }
    if (!rise) rise = bar; this.hidden = rise || near < 9 ? Math.min(0.6, this.hidden + dt) : Math.max(0, this.hidden - dt * 0.8);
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
