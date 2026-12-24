import type { HeroSets } from '../../shared/city.ts';
import type { InputFrame, Quat, SimEvent, Snapshot, Vec3, VehicleState } from '../../shared/types.ts';
import { applyHeroSets } from '../../sim/hero-sets.ts';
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
  private confirmed = -1;
  constructor(level: Pick<Level, 'world' | 'cityIndex'>) {
    this.level = level;
    this.predictor = new Predictor(level.world);
    this.drive = new DrivePredictor(level.world);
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
  hear(events: SimEvent[]) { applyDamage(this.level.world, events); }
  /** The mission begins, or a checkpoint is loaded, or this player has just come in. */
  reset(broken: Record<number, number[]>) {
    resetWorld(this.level.world, broken);
    // Everything stands as it was built. The next answer says what belongs there now.
    this.sets = {};
  }
  /** Online, at the top of each frame: takes the newest answer of the server. */
  answer(net: NetTransport): boolean {
    const { self, newest } = net;
    if (!self || !newest || self.ackSeq === this.confirmed) return false;
    this.confirmed = self.ackSeq;
    this.ground(newest.world, newest.vehicles, newest.players);
    this.predictor.answer(self);
    this.drive.answer(net.vehicle?.occupants[0] === self.id ? net.vehicle : null, self.ackSeq);
    return true;
  }
  step(frame: InputFrame) {
    this.predictor.step(frame);
    this.drive.step(frame);
  }
  /**
   * Where to draw him in this frame. Who drives sits in the car as this machine expects it, and that car takes the place of the one
   * in both snapshots. Who only rides along sits in the car as it is drawn, or his seat would slip about under him.
   */
  show(dt: number, alpha: number, net: NetTransport | null, previous: Snapshot | null, snapshot: Snapshot | null, blend: number): Vec3 {
    const position = this.predictor.show(dt, alpha), id = this.predictor.current?.vehicle;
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
}
const heading = (v: VehicleState) => 2 * Math.atan2(v.rotation[1], v.rotation[3]);
/** Two rotations one step apart: a normalized blend is as good as a slerp. */
export function between(a: Quat, b: Quat, t: number): Quat {
  const flip = a.reduce((n, v, i) => n + v * b[i], 0) < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * flip - v) * t), length = Math.hypot(...q);
  return q.map((v) => v / length) as Quat;
}
