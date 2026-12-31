import { POS_SCALE, predictRow, ROW, writeSoldier, type Channel, type RowTable } from '../../shared/codec.ts';
import { emptyView } from './net-playout.ts';
import type { HeroSets } from '../../shared/city.ts';
import { inOtherHands } from '../../shared/movement.ts';
import type { InputFrame, PlayerState, Quat, SimEvent, Snapshot, Vec3, VehicleState } from '../../shared/types.ts';
import { pressed, pressOf } from '../../shared/press.ts';
import { movedWith, rainOf } from '../../shared/vehicle.ts';
import { applyHeroSets } from '../../sim/hero-sets.ts';
import { ram } from '../../sim/ram.ts';
import { applyDamage, resetWorld, type Level } from './level.ts';
import { DrivePredictor, Predictor } from './predict.ts';
import { carried, carryRiders, onDeck } from './riders.ts';
import type { NetTransport } from './transport.ts';

/** Metres around him in which a man counts, with what both of them walk until the next answer, and ticks after which nobody can say where a man walks. */
const NEAR = 10, KNOWN = 15;
const row = new Int32Array(ROW);

type Ground = Pick<Partial<Snapshot>, 'parked' | 'course' | 'heroSets' | 'ladders' | 'flood' | 'felled' | 'people' | 'soldiers'>;

/**
 * What this machine knows about the ground the player moves on, and where that puts the player. The simulation answers later and
 * is always right. The better the two agree, the less anybody is pulled about. No graphics here: the network tests run it as it is.
 */
export class Mirror {
  private nearby = emptyView(32);
  /** Who of the men may come near him before the next answer, and the tick of the last one. */
  private around: number[] = [];
  /** How tightly bodies pressed on him then, as the room said it and as it follows from where they stood. */
  private said = 0;
  private then = 0;
  private men: { table: RowTable; tick: number; channels: Channel[] } | null = null;
  private crew: Snapshot['players'] | null = null;
  readonly predictor: Predictor;
  readonly drive: DrivePredictor;
  private level: Pick<Level, 'world' | 'cityIndex'>;
  private sets: HeroSets = {};
  private confirmed: unknown = null;
  /** Somebody else moves him. What is left of the step from his own guess to that, or back, fades away. */
  private led = false;
  /** He stands on a boat, and is drawn where that is drawn. */
  private moored = false;
  private rest: Vec3 = [0, 0, 0];
  private last: Vec3 | null = null;
  /** Ticks by which he, and the ground he stands on, are ahead of what the snapshots show of the others. */
  private lead = NaN;
  /** Panels he has just driven through as far as this machine can tell, and for how many more steps it believes that without an answer. */
  private expected = new Map<number, { hp: number; steps: number; /** The step that broke it. */ seq: number }>();
  private at = 0;
  constructor(level: Pick<Level, 'world' | 'cityIndex'>) {
    this.level = level;
    this.predictor = new Predictor(level.world, (steps, who) => this.march(steps, who));
    const { world } = level;
    this.drive = new DrivePredictor(world, (car, _dx, _dz, _vx, _vz, panels) => ram(world, car, panels, (hit, force) => {
      // Furniture falls as a whole.
      const panel = world.boxes[world.boxes[hit].owner].panel.furnishing ? world.boxes[hit].owner : hit;
      if (!(world.hp[panel] > 0) || world.hp[panel] > force) return false;
      this.expected.set(panel, { hp: world.hp[panel], steps: 45, seq: this.at });
      world.hp[panel] = 0;
      world.revision++;
      return true;
    }));
  }
  /** Everything he can stand on or run into, as the server had it when it moved him last. */
  ground(now: Ground, vehicles: Snapshot['vehicles'], players: Snapshot['players'], online = false) {
    const { world, cityIndex } = this.level;
    world.syncParked(now.parked ?? []);
    world.syncTrees([...(now.felled ?? [])]);
    if (world.course && now.course) world.course.state = now.course;
    if (now.ladders) world.ladderState = now.ladders;
    if (now.flood && world.ground) Object.assign(world.ground.flood, now.flood);
    world.boats = vehicles;
    world.steerCrew = !online;
    world.crew = players;
    world.people = now.people;
    world.soldiers = now.soldiers;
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
    this.men = null;
    this.lead = NaN;
  }
  /** Online, at the top of each frame: takes the newest answer of the server. */
  answer(net: NetTransport): boolean {
    const { self, newest } = net;
    if (!self || !newest || newest === this.confirmed) return false;
    this.confirmed = newest;
    this.ground(newest.world, newest.vehicles, newest.players, true);
    // Prediction replays against the last authoritative positions. The
    // interpolated display is several ticks behind and would stop him late.
    const { men } = net, { around } = this, [x, , z] = self.position;
    this.men = { table: men, tick: newest.tick, channels: newest.channels };
    around.length = 0;
    for (let id = 0; id < men.top; id++) {
      if (!men.alive[id]) continue;
      predictRow(men.rows, id * ROW, newest.tick, row, 0);
      if (Math.abs(row[0] / POS_SCALE - x) < NEAR && Math.abs(row[2] / POS_SCALE - z) < NEAR) around.push(id);
    }
    if (this.nearby.id.length < around.length) this.nearby = emptyView(around.length * 2);
    if (newest.world.weather) this.level.world.rain = rainOf(newest.world.weather);
    this.crew = newest.players;
    this.predictor.answer(self, inOtherHands(self));
    // The steps since that answer are driven again. What broke in them has to stand for them, or breaking it costs nothing this time.
    // What broke before is behind the car already, and would cost it twice.
    const { world } = this.level, waiting = [...this.expected].filter(([, e]) => e.seq > self.ackSeq);
    if (waiting.length) { for (const [panel, e] of waiting) world.hp[panel] = e.hp; world.revision++; }
    this.drive.answer(net.vehicle?.occupants[0] === self.id ? net.vehicle : null, self.ackSeq);
    // Not met again: the server has driven through it already, or somewhere else. Believed as long as before, and not longer.
    if (waiting.length) { for (const [panel, e] of waiting) { world.hp[panel] = 0; this.expected.set(panel, e); } world.revision++; }
    return true;
  }
  /** The room takes his steps one tick after the other, and the men walk on between them. So they do here: where they are after so many ticks. */
  private march(steps: number, who: PlayerState) {
    // So do his friends, unless their own line is stuck: then the room waits for them.
    if (this.crew) this.level.world.crew = steps ? this.crew.map((p) => (p.id === who.id || p.vehicle !== null || p.behind ? p : { ...p, position: p.position.map((v, i) => (i === 1 ? v : v + (p.velocity[i] * Math.min(steps, KNOWN)) / 30)) as Vec3 })) : this.crew;
    const { men, around, nearby } = this;
    if (!men) return;
    nearby.count = 0;
    for (const id of around) { predictRow(men.table.rows, id * ROW, men.tick + Math.min(steps, KNOWN), row, 0); writeSoldier(nearby, nearby.count++, id, row, 0, men.channels); }
    this.level.world.soldiers = nearby;
    // The first of his steps is taken with what the room has said of it.
    if (!steps) { this.said = who.crush ?? 0; this.then = pressOf(who, nearby, this.level.world.crew as PlayerState[]); return; }
    const crush = pressed(this.said, this.then, pressOf(who, nearby, this.level.world.crew as PlayerState[]));
    if (crush) who.crush = crush; else delete who.crush;
  }
  step(frame: InputFrame) {
    const me = this.predictor.current;
    if (me && inOtherHands(me)) this.predictor.look(frame); else this.predictor.step(frame);
    this.at = frame.seq;
    this.drive.step(frame);
    // It did not break after all.
    for (const [panel, e] of this.expected) if (!--e.steps) { this.level.world.hp[panel] = e.hp; this.level.world.revision++; this.expected.delete(panel); }
  }
  /**
   * Where to draw him in this frame. Who drives sits in the car as this machine expects it, and that car takes the place of the one
   * in both snapshots. Who only rides along sits in the car as it is drawn, or his seat would slip about under him.
   */
  show(dt: number, alpha: number, net: NetTransport | null, previous: Snapshot | null, snapshot: Snapshot | null, blend: number): Vec3 {
    const position = this.predictor.show(dt, alpha), me = this.predictor.current, id = me?.vehicle;
    if (net && me?.clock !== undefined && snapshot) { const lead = me.clock + alpha - snapshot.tick - blend; this.lead = Math.abs(lead - this.lead) < 3 ? this.lead + (lead - this.lead) * 0.1 : lead; }
    const { berth } = this.predictor, boat = me && berth && me.deck === berth.id && snapshot ? drawn(berth.id, previous, snapshot, blend) : null;
    if (boat) { const at = movedWith(berth!, boat, position); for (let i = 0; i < 3; i++) position[i] = at[i]; }
    if (me && snapshot) this.follow(dt, position, me, previous ?? snapshot, snapshot, blend, !!net, !!boat);
    if (!net?.self || !net.vehicle || !snapshot || id === null || id === undefined || net.vehicle.id !== id) return position;
    let car = this.drive.show(dt, alpha);
    if (car) for (const s of [previous, snapshot]) { const at = s?.vehicles.findIndex((v) => v.id === id) ?? -1; if (at >= 0) { this.take(s!, s!.vehicles[at], car); s!.vehicles[at] = car; } }
    else {
      car = drawn(id, previous, snapshot, blend);
      if (!car) return position;
    }
    const turn = heading(car) - heading(net.vehicle), c = Math.cos(turn), s = Math.sin(turn), [x, y, z] = net.self.position.map((v, i) => v - net.vehicle!.position[i]);
    position[0] = car.position[0] + x * c + z * s;
    position[1] = car.position[1] + y;
    position[2] = car.position[2] + z * c - x * s;
    this.last = [...position];
    return position;
  }
  /** Who stood where on the boat he drives, as each snapshot had it. */
  private readonly standing = new WeakMap<Snapshot, { boat: VehicleState; crew: [number, Vec3][]; men: [number, Vec3][] }>();
  /** They go with it to where he sees it. */
  private take(s: Snapshot, boat: VehicleState, car: VehicleState) {
    if (car.kind !== 'glassBoat') return;
    const v = s.soldiers;
    let was = this.standing.get(s);
    if (!was) {
      const { crew, men } = onDeck(boat, s.players, v);
      this.standing.set(s, was = { boat, crew: crew.map((i) => [i, s.players[i].position]), men: men.map((i) => [i, [v.x[i], v.y[i], v.z[i]]]) });
    }
    for (const [i, at] of was.crew) s.players[i] = { ...s.players[i], position: movedWith(was.boat, car, at) };
    for (const [i, at] of was.men) [v.x[i], v.y[i], v.z[i]] = movedWith(was.boat, car, at);
  }
  /** What the playout has to know of the moving ground, see NetTransport.carries. */
  readonly carries = (p: PlayerState, at: Vec3, from: number, to: number) => { const { course } = this.level.world; return course ? carried(course, p, at, from, to) : null; };
  readonly floor = (x: number, y: number, z: number) => { const { world } = this.level; return Math.max(world.groundHeight(x, z, y + 0.39), world.vehicleTop?.(x, z, y + 0.39) ?? -Infinity); };
  /** Online, for each snapshot as it is given out: who stands on a big moving piece is shown on it where it is drawn. */
  aboard(snapshot: Snapshot, self: number, previous?: Snapshot | null) { const { course } = this.level.world; if (course && Number.isFinite(this.lead)) carryRiders(course, snapshot, self, Math.min(20, this.lead), previous); }
  /** Puts `position` where the others see him, as long as he is in other hands. */
  private follow(dt: number, position: Vec3, me: PlayerState, previous: Snapshot, snapshot: Snapshot, blend: number, online: boolean, moored: boolean) {
    const led = online && inOtherHands(me), a = led && previous.players.find((p) => p.id === me.id), b = led && snapshot.players.find((p) => p.id === me.id);
    if (a && b) for (let i = 0; i < 3; i++) position[i] = a.position[i] + (b.position[i] - a.position[i]) * blend;
    // From a seat to the deck of the same boat he stays on it. Off it into the water, or onto it, he goes over to the other clock.
    if (led !== this.led || (moored !== this.moored && me.vehicle === null)) {
      this.led = led;
      this.moored = moored;
      const gap = this.last ? this.last.map((v, i) => v - position[i]) : [0, 0, 0];
      this.rest = (Math.hypot(...gap) < 2.5 ? gap : [0, 0, 0]) as Vec3;
    }
    const keep = Math.exp(-dt * 10);
    for (let i = 0; i < 3; i++) position[i] += this.rest[i] *= keep;
    this.last = [...position];
  }
}
/** A vehicle between two snapshots. */
function drawn(id: number, previous: Snapshot | null, snapshot: Snapshot, blend: number): VehicleState | null {
  const b = snapshot.vehicles.find((v) => v.id === id), a = previous?.vehicles.find((v) => v.id === id) ?? b;
  return a && b ? { ...b, position: b.position.map((v, i) => a.position[i] + (v - a.position[i]) * blend) as Vec3, rotation: between(a.rotation, b.rotation, blend) } : null;
}
const heading = (v: VehicleState) => 2 * Math.atan2(v.rotation[1], v.rotation[3]);
/** Two rotations one step apart: a normalized blend is as good as a slerp. */
export function between(a: Quat, b: Quat, t: number): Quat {
  const flip = a.reduce((n, v, i) => n + v * b[i], 0) < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * flip - v) * t), length = Math.hypot(...q);
  return q.map((v) => v / length) as Quat;
}
