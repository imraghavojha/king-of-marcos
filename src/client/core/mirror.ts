import type { HeroSets } from '../../shared/city.ts';
import { inOtherHands } from '../../shared/movement.ts';
import type { InputFrame, PlayerState, Quat, SimEvent, Snapshot, Vec3, VehicleState } from '../../shared/types.ts';
import { applyHeroSets } from '../../sim/hero-sets.ts';
import { ram } from '../../sim/ram.ts';
import { applyDamage, resetWorld, type Level } from './level.ts';
import { DrivePredictor, Predictor } from './predict.ts';
import type { NetTransport } from './transport.ts';

type Ground = Pick<Snapshot, 'parked' | 'course' | 'heroSets' | 'ladders' | 'flood'>;

/**
 * What this machine knows about the ground the player moves on, and where that puts the player. The simulation answers later and
 * is always right. The better the two agree, the less anybody is pulled about. No graphics here: the network tests run it as it is.
 */
export class Mirror {
  readonly predictor: Predictor;
  readonly drive: DrivePredictor;
  private level: Pick<Level, 'world' | 'cityIndex'>;
  private sets: HeroSets = {};
  private confirmed: unknown = null;
  /** Somebody else moves him. What is left of the step from his own guess to that, or back, fades away. */
  private led = false;
  private rest: Vec3 = [0, 0, 0];
  private last: Vec3 | null = null;
  /** Panels he has just driven through as far as this machine can tell, and for how many more steps it believes that without an answer. */
  private expected = new Map<number, { hp: number; steps: number; /** The step that broke it. */ seq: number }>();
  private at = 0;
  constructor(level: Pick<Level, 'world' | 'cityIndex'>) {
    this.level = level;
    this.predictor = new Predictor(level.world);
    const { world } = level;
    this.drive = new DrivePredictor(world, (car, dx, dz) => ram(world, car, dx, dz, (hit, force) => {
      // Furniture falls as a whole.
      const panel = world.boxes[world.boxes[hit].owner].panel.furnishing ? world.boxes[hit].owner : hit;
      if (!(world.hp[panel] > 0) || world.hp[panel] > force) return false;
      this.expected.set(panel, { hp: world.hp[panel], steps: 45, seq: this.at });
      world.hp[panel] = 0;
      return true;
    }));
  }
  /** Everything he can stand on or run into, as the server had it when it moved him last. */
  ground(now: Ground, vehicles: Snapshot['vehicles'], players: Snapshot['players']) {
    const { world, cityIndex } = this.level;
    world.syncParked(now.parked ?? []);
    if (world.course && now.course) world.course.state = now.course;
    if (now.ladders) world.ladderState = now.ladders;
    if (now.flood && world.ground) Object.assign(world.ground.flood, now.flood);
    world.boats = vehicles;
    world.crew = players;
    if (cityIndex && now.heroSets && Object.entries(now.heroSets).some(([slug, sets]) => Object.entries(sets).some(([name, shown]) => this.sets[slug]?.[name] !== shown)))
      applyHeroSets(world, cityIndex, this.sets, now.heroSets);
  }
  /** Walls that break. */
  hear(events: SimEvent[]) {
    applyDamage(this.level.world, events);
    if (!this.expected.size) return;
    for (const e of events) if (e.type === 'panelBreak' || e.type === 'collapse') { const at = this.level.world.panelBase(e.building); if (at !== undefined) for (const p of e.type === 'panelBreak' ? [e.panel] : e.panels) this.expected.delete(at + p); }
  }
  /** The mission begins, or a checkpoint is loaded, or this player has just come in. */
  reset(broken: Record<number, number[]>) {
    resetWorld(this.level.world, broken);
    // Everything stands as it was built. The next answer says what belongs there now.
    this.sets = {};
    this.expected.clear();
    this.predictor.forget();
    this.drive.forget();
    this.confirmed = this.last = null;
  }
  /** Online, at the top of each frame: takes the newest answer of the server. */
  answer(net: NetTransport): boolean {
    const { self, newest } = net;
    if (!self || !newest || newest === this.confirmed) return false;
    this.confirmed = newest;
    this.ground(newest.world, newest.vehicles, newest.players);
    this.predictor.answer(self, inOtherHands(self));
    // The steps since that answer are driven again. What broke in them has to stand for them, or breaking it costs nothing this time.
    // What broke before is behind the car already, and would cost it twice.
    const { world } = this.level, waiting = [...this.expected].filter(([, e]) => e.seq > self.ackSeq);
    for (const [panel, e] of waiting) world.hp[panel] = e.hp;
    this.drive.answer(net.vehicle?.occupants[0] === self.id ? net.vehicle : null, self.ackSeq);
    // Not met again: the server has driven through it already, or somewhere else. Believed as long as before, and not longer.
    for (const [panel, e] of waiting) { world.hp[panel] = 0; this.expected.set(panel, e); }
    return true;
  }
  step(frame: InputFrame) {
    const me = this.predictor.current;
    if (me && inOtherHands(me)) this.predictor.look(frame); else this.predictor.step(frame);
    this.at = frame.seq;
    this.drive.step(frame);
    // It did not break after all.
    for (const [panel, e] of this.expected) if (!--e.steps) { this.level.world.hp[panel] = e.hp; this.expected.delete(panel); }
  }
  /**
   * Where to draw him in this frame. Who drives sits in the car as this machine expects it, and that car takes the place of the one
   * in both snapshots. Who only rides along sits in the car as it is drawn, or his seat would slip about under him.
   */
  show(dt: number, alpha: number, net: NetTransport | null, previous: Snapshot | null, snapshot: Snapshot | null, blend: number): Vec3 {
    const position = this.predictor.show(dt, alpha), me = this.predictor.current, id = me?.vehicle;
    if (net && me && snapshot) this.follow(dt, position, me, previous ?? snapshot, snapshot, blend);
    if (!net?.self || !net.vehicle || !snapshot || id === null || id === undefined || net.vehicle.id !== id) return position;
    let car = this.drive.show(dt, alpha);
    if (car) for (const s of [previous, snapshot]) { const at = s?.vehicles.findIndex((v) => v.id === id) ?? -1; if (at >= 0) s!.vehicles[at] = car; }
    else {
      const b = snapshot.vehicles.find((v) => v.id === id), a = previous?.vehicles.find((v) => v.id === id) ?? b;
      if (!a || !b) return position;
      car = { ...b, position: b.position.map((v, i) => a.position[i] + (v - a.position[i]) * blend) as Vec3, rotation: between(a.rotation, b.rotation, blend) };
    }
    const turn = heading(car) - heading(net.vehicle), c = Math.cos(turn), s = Math.sin(turn), [x, y, z] = net.self.position.map((v, i) => v - net.vehicle!.position[i]);
    position[0] = car.position[0] + x * c + z * s;
    position[1] = car.position[1] + y;
    position[2] = car.position[2] + z * c - x * s;
    return position;
  }
  /** Puts `position` where the others see him, as long as he is in other hands. */
  private follow(dt: number, position: Vec3, me: PlayerState, previous: Snapshot, snapshot: Snapshot, blend: number) {
    const led = inOtherHands(me), a = led && previous.players.find((p) => p.id === me.id), b = led && snapshot.players.find((p) => p.id === me.id);
    if (a && b) for (let i = 0; i < 3; i++) position[i] = a.position[i] + (b.position[i] - a.position[i]) * blend;
    if (led !== this.led) {
      this.led = led;
      const gap = this.last ? this.last.map((v, i) => v - position[i]) : [0, 0, 0];
      this.rest = (Math.hypot(...gap) < 2.5 ? gap : [0, 0, 0]) as Vec3;
    }
    const keep = Math.exp(-dt * 10);
    for (let i = 0; i < 3; i++) position[i] += this.rest[i] *= keep;
    this.last = [...position];
  }
}
const heading = (v: VehicleState) => 2 * Math.atan2(v.rotation[1], v.rotation[3]);
/** Two rotations one step apart: a normalized blend is as good as a slerp. */
export function between(a: Quat, b: Quat, t: number): Quat {
  const flip = a.reduce((n, v, i) => n + v * b[i], 0) < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * flip - v) * t), length = Math.hypot(...q);
  return q.map((v) => v / length) as Quat;
}
