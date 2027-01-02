import { Button, type PlayerState, type VehicleState, type WeaponId } from '../../shared/types.ts';
import { readChassis, type Chassis } from '../../shared/car-grid.ts';
import { WEAPON_STATS } from '../../shared/weapons.ts';
import type { Scene } from './engine.ts';
import { BARE, FLAT } from './mixer.ts';
import { Steps } from './steps.ts';
import { airOf } from './under.ts';

const MECH = new Set<WeaponId>(['autoShotgun', 'battleRifle', 'beltFed', 'carbine', 'doubleBarrel', 'fiftyCal', 'huntingRifle', 'leverAction', 'pistol', 'pumpShotgun']);
interface Track { reload: number; step: number; stance: string; weapon: string; fall: number; ammo: number; buttons: number }

/** Feet, hands and breath of the four players. */
export class Players {
  private readonly scene: Scene;
  private readonly tracks = new Map<number, Track>();
  readonly steps: Steps;
  constructor(scene: Scene) { this.scene = scene; this.steps = new Steps(scene); }
  reset() { this.tracks.clear(); this.steps.reset(); }

  update(dt: number) {
    const { ctx, me, mixer } = this.scene;
    for (const p of ctx.snapshot?.players ?? []) {
      const own = p.id === me, state = own ? ctx.local?.state ?? p : p, at = own ? ctx.local?.position ?? p.position : p.position;
      this.follow(state, at[0], at[1], at[2], own, dt);
      if (!own || p.health <= 0) continue;
      const [beat, pace] = state.under ? this.scene.under.heart(airOf(state, ctx.level?.world)) : [-Infinity, 1], shock = this.scene.after.heart, weak = p.health < 34 ? (34 - p.health) / 6 - 4 : -Infinity;
      if (Math.max(weak, beat, shock[0]) > -Infinity) mixer.hold('heart', 'heart', 0, 0, 0, Math.max(weak, beat, shock[0]), FLAT | BARE, Math.max(pace, shock[0] > -Infinity ? shock[1] : 0, weak > -Infinity ? 1 + (34 - p.health) / 90 : 0));
      this.scene.lungs.update(dt, state);
    }
  }

  private follow(p: PlayerState, x: number, y: number, z: number, own: boolean, dt: number) {
    const { mixer, ground } = this.scene, f = own ? FLAT : 0, trim = own ? -3 : 0;
    let t = this.tracks.get(p.id);
    if (!t) this.tracks.set(p.id, (t = { reload: 0, step: -1, stance: p.stance, weapon: p.weapon, fall: 0, ammo: p.ammo, buttons: p.motion?.buttons ?? 0 }));
    const swims = this.scene.under.swims(p, x, y, z, own, dt);
    this.steps.update(p, x, y, z, own, dt, !swims && p.vehicle === null && (p.stance === 'stand' || p.stance === 'crouch'));
    if (p.stance === 'air') t.fall = Math.max(t.fall, -p.velocity[1]);
    if (p.stance !== t.stance) {
      if (t.stance === 'air' && t.fall > 2 && !swims && p.vehicle === null) {
        this.steps.land(p.id);
        if (own && !p.under && !p.stunt && t.fall >= 8) this.scene.lungs.land(t.fall);
        const foot = ground(x, y, z), hard = foot === 'foot.concrete' || foot === 'foot.tile' || foot === 'foot.metal';
        const load = Math.min(1, (t.fall - 2) / 7);
        // The existing landing take contains concrete. Sink that layer into softer ground.
        mixer.play('land', x, y, z, trim + Math.min(4, t.fall - 5) - (hard ? 2 : 9), f, 1.04 - 0.21 * load);
        mixer.play(foot, x, y, z, trim + 2 - (1 - load) * 3, f, 0.98 - 0.13 * load);
      }
      if (p.stance !== 'air') t.fall = 0;
      if (p.stunt || p.under || swims) { /* stunt.ts and under.ts */ }
      else if (p.stance === 'slide' || p.stance === 'dive') mixer.play('slide', x, y, z, trim, f);
      else if (p.stance === 'mantle') mixer.play(`grab.${ground(x, y + 1, z) === 'foot.metal' ? 'metal' : 'stone'}`, x, y + 1, z, trim, f);
      t.stance = p.stance;
    }
    // The boot and the shoulder are heard on the way, whether they meet somebody or not. What they hit is an event.
    const buttons = p.motion?.buttons ?? 0, pressed = buttons & ~t.buttons;
    t.buttons = buttons;
    if (pressed & Button.melee && p.stance === 'stand' && !p.stunt && p.vehicle === null && p.weapon !== 'knife' && p.weapon !== 'poleaxe') mixer.play(buttons & Button.sprint ? 'kick.swing' : 'shove', x, y + 1, z, trim, f);
    if (p.weapon !== t.weapon) {
      const cut = p.weapon === 'knife' || p.weapon === 'poleaxe';
      // With the picture running a gun says itself when it is in the hands (`draw` in touch.ts).
      if (own && (cut || !this.scene.touch.linked)) mixer.play(cut ? 'blade.draw' : MECH.has(p.weapon) ? `mech.${p.weapon}.magIn` : 'pickup.gun', x, y, z, cut ? 0 : -5, f);
      t.weapon = p.weapon; t.step = -1; t.reload = 0;
    }
    this.reload(p, t, x, y, z, f, dt);
    t.ammo = p.ammo;
  }

  /** Each step of a reload has its own click. Shells go in one by one. */
  private reload(p: PlayerState, t: Track, x: number, y: number, z: number, f: number, dt: number) {
    const { mixer } = this.scene, gun: string = p.weapon === 'revolver' || p.weapon === 'grenadeLauncher' ? 'doubleBarrel' : p.weapon, w = WEAPON_STATS[p.weapon];
    if (this.scene.touch.linked) { if (p.reloading && t.step < 0 && p.id !== this.scene.me) this.scene.friends.say('reload', p.id); t.step = p.reloading ? 0 : -1; return; }
    if (!p.reloading || !w.reload.length) {
      // The last shell is in: close the action.
      if (w.perShell && t.step >= 0) mixer.play(`mech.${gun}.rack`, x, y, z, -2, f);
      t.reload = 0; t.step = -1;
      return;
    }
    if (p.weapon === 'crossbow') { if (t.step < 0) { t.step = 0; mixer.play('crossbow.wind', x, y, z, 0, f, 1.4); } return; }
    if (t.step < 0 && p.id !== this.scene.me) this.scene.friends.say('reload', p.id);
    if (w.perShell && t.step >= 0 && p.ammo > t.ammo) { mixer.play(`mech.${gun}.magIn`, x, y, z, 0, f); return; }
    const at = (t.reload += dt) * 30, open = w.reload[0].ticks, insert = open + w.reload[1].ticks;
    const step = at < 2 ? 0 : at < open ? 1 : at < insert ? 2 : 3;
    if (step === t.step) return;
    if (step === 1 && !w.perShell) mixer.play(`mech.${gun}.magOut`, x, y, z, 0, f) || mixer.play(`mech.${gun}.rack`, x, y, z, -3, f);
    if (step === 2 && !w.perShell) mixer.play(`mech.${gun}.magIn`, x, y, z, 0, f, 1, (w.reload[1].ticks / 30) * 0.45);
    if (step === 3 && !w.perShell && p.weapon !== 'revolver') mixer.play(`mech.${gun}.rack`, x, y, z, 0, f);
    t.step = step;
  }
}

/** Recording set, lowest and highest pitch, gears. */
const ENGINES: Partial<Record<VehicleState['kind'], [set: string, gears: number, top: number, db: number]>> = {
  pickup: ['v8', 4, 36, 1], suburban: ['v8', 4, 36, 0], sedan: ['i4', 4, 40, -2], dirtBike: ['bike', 5, 30, 1], bus: ['diesel', 5, 26, 2], glassBoat: ['marine', 1, 7, -9],
};
interface Car { skid: number; /** m/s at which it has come down while an axle hung in the air. */ fall: number; revs: number; speed: number; vx: number; vz: number; crash: number; on: boolean; steady: number; gear: number; keys: string[] }
const chassis = {} as Chassis;

export class Garage {
  private readonly scene: Scene;
  private readonly cars = new Map<number, Car>();
  private wait = 0;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.cars.clear(); }

  /** The crash has been told already. */
  struck(id: number) { const c = this.cars.get(id); if (c) c.crash = this.scene.mixer.now + 0.8; }
  /** A brick on the pedal, brake on: flat out and going nowhere. */
  howl(v: VehicleState) {
    const set = ENGINES[v.kind]?.[0] ?? 'v8', [x, y, z] = v.position;
    this.scene.mixer.hold(`car:${v.id}:howl`, `engine.${set}.3`, x, y + 0.6, z, 9, 0, 1.12 + 0.03 * Math.sin(this.scene.mixer.now * 9));
  }

  update(dt: number) {
    if ((this.wait -= dt) > 0) return;
    const past = 0.05 - this.wait; this.wait = 0.05;
    const { ctx, mixer } = this.scene;
    for (const v of ctx.snapshot?.vehicles ?? []) {
      const [x, y, z] = v.position, d = mixer.distance(x, y, z);
      // A course piece supplies this vehicle's motion and impact sounds.
      if (v.held !== undefined) { this.cars.delete(v.id); continue; }
      if (d > 220) continue;
      let c = this.cars.get(v.id);
      if (!c) this.cars.set(v.id, (c = { skid: 0, fall: 0, revs: 0, speed: 0, vx: v.velocity[0], vz: v.velocity[2], crash: 0, on: false, steady: 0, gear: 0, keys: ['a', 'b', 'tire', 'skid'].map((k) => `car:${v.id}:${k}`) }));
      const speed = Math.hypot(v.velocity[0], v.velocity[2]), jolt = Math.hypot(v.velocity[0] - c.vx, v.velocity[2] - c.vz);
      const running = v.health > 0 && (v.occupants.length > 0 || speed > 0.8);
      if (running && !c.on && v.occupants.length && ENGINES[v.kind] && v.kind !== 'glassBoat') mixer.play('engine.start', x, y, z);
      c.on = running;
      if (v.kind !== 'horse' && jolt > 4.5 && mixer.now > c.crash) { c.crash = mixer.now + 0.5; if (jolt > 8) mixer.play('car.crash', x, y, z, Math.min(3, jolt / 3 - 4)); else mixer.play('car.hit', x, y, z); }
      // An axle was in the air and comes down. By how fast it came: springs and a bump, or the whole body on the road.
      if (v.chassis && readChassis(v.chassis, chassis) && (Math.max(chassis.springFL, chassis.springFR) < -0.49 || Math.max(chassis.springRL, chassis.springRR) < -0.49)) c.fall = Math.min(c.fall, v.velocity[1]);
      else if (c.fall) { const down = -c.fall; c.fall = 0; if (down > 1.5 && mixer.now > c.crash) { c.crash = mixer.now + 0.3; mixer.play(down > 5 ? 'car.crash' : 'car.hit', x, y, z, Math.min(3, down * 1.5 - 6)); } }
      const push = (speed - c.speed) / 0.05;
      c.vx = v.velocity[0]; c.vz = v.velocity[2]; c.speed = speed;
      if (!running) continue;
      if (v.kind === 'horse') { if (speed > 0.6) this.scene.riders.carry(v.id, x, y, z, speed, past); continue; }
      if (v.kind === 'golfCart') { mixer.hold(c.keys[0], 'engine.cart', x, y, z, Math.min(2, speed / 2 - 6), 0, 0.7 + speed / 14); continue; }
      const [set, gears, top, db] = ENGINES[v.kind]!;
      // Revs climb through each gear and drop at the change.
      const span = top / gears, gear = Math.min(gears - 1, Math.floor(speed / span)), within = speed / span - gear;
      const want = speed < 0.5 ? 0 : Math.min(1, (gear === 0 ? 0.12 : 0.36) + within * (gear === 0 ? 0.68 : 0.5) + Math.max(0, Math.min(0.14, push * 0.02)));
      c.revs += (want - c.revs) * 0.22;
      // A steady engine sinks into the background. A gear change or the throttle brings it back.
      if (gear !== c.gear || Math.abs(push) > 5) c.steady = Math.max(0, c.steady - 0.6); else c.steady = Math.min(8, c.steady + 0.05);
      c.gear = gear;
      const r = c.revs * 3, low = Math.min(2, Math.floor(r)), mix = r - low, load = Math.max(-3, Math.min(2.5, push * 0.4 - 1)) - c.steady * 0.6;
      // Four recordings from idle to flat out. Two sound at a time, each bent a little towards the other.
      const bend = 2 ** (mix * 0.42), back = 2 ** ((mix - 1) * 0.42);
      if (mix < 0.97) mixer.hold(c.keys[0], `engine.${set}.${low}`, x, y + 0.6, z, db + load + 10 * Math.log10(1 - mix), 0, bend);
      if (mix > 0.03) mixer.hold(c.keys[1], `engine.${set}.${low + 1}`, x, y + 0.6, z, db + load + 10 * Math.log10(mix), 0, back);
      if (v.kind !== 'glassBoat' && speed > 2) mixer.hold(c.keys[2], this.scene.soft(x, z) ? 'tire.gravel' : 'tire.roll', x, y, z, Math.min(3, speed / 4 - 8), 0, 0.8 + speed / 60);
      // The tail slides after the handbrake: louder the faster it goes sideways, also when he steers the other way or not at all.
      const aside = v.slide ? Math.abs(v.slip ?? 0) : 0;
      // Straight on, the locked rear wheels alone: quieter, and gone before it stands.
      const locked = v.hand && speed > 2.5 ? Math.min(1, speed / 5 - 4) : -99;
      if (v.kind !== 'glassBoat' && (Math.abs(v.steer) * speed > 7.5 || aside > 2 || locked > -99)) {
        // One bite per turn. Let rolling rubber carry a sustained slide.
        c.skid += past;
        const trim = Math.max(locked, aside > 2 ? Math.min(4, aside * .8 - 2) : -99, Math.min(2, Math.abs(v.steer) * speed / 5 - 4));
        mixer.hold(c.keys[3], 'tire.skid', x, y, z, trim - Math.min(24, Math.max(0, c.skid - .4) * 42), 0, .92 + Math.min(.2, speed / 100));
      } else c.skid = 0;
    }
  }
}
