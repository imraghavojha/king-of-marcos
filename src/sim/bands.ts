import type { Game } from './index.ts';
import type { PlayerState, UnitId, Vec3 } from '../shared/types.ts';
import { UNITS } from '../shared/constants.ts';
import { counter } from './state.ts';
import { castSize, leanOf } from './front.ts';
import { waver } from './nerve.ts';

// Groups with an idea: a shield wall with crossbows behind it, riders who drive you onto spears. This file
// knows no idea. It gives a plan its men, asks it where they go and who may strike, and takes the band apart
// when it is broken. How to write a plan is in BANDS.md.

export interface Role {
  id: string;
  units: readonly UnitId[];
  /** Below this the band cannot form, and breaks if it falls under it later. Default 0. */
  least?: number;
  /** Default: all who fit. */
  most?: number;
}
export interface Order {
  /** Where to, in the world. */
  x: number;
  z: number;
  /** Metres per second. 0: he stands. */
  pace: number;
  /** Which way he looks. Left out: at the player. */
  yaw?: number;
  /** Number of an animation, for what he does there. Left out: the usual one. */
  anim?: number;
}
export interface Plan<S = any> {
  id: string;
  /** In order of importance. Everybody gets the first role that still wants him. */
  roles: readonly Role[];
  /** Plain data only: it is saved with checkpoints. */
  begin(c: Band): S;
  /** Every fifth tick. Changes phases with c.enter(). */
  think(c: Band, state: S): void;
  /** One man's place, whenever he thinks. Return false: he does what a man without a band does. */
  place(c: Band, i: number, state: S, out: Order): boolean | void;
  /** Out of the player's sight: true keeps them in formation. Left out: each comes on by himself. */
  stays?(c: Band, state: S): boolean;
  /** May he begin a blow or a shot now? The limits for everybody still apply. Left out: always. */
  strikes?(c: Band, i: number, state: S): boolean;
  /** The id of the player they all mean, however close another one is. Left out or -1: everybody whoever is closest to him. */
  aims?(c: Band, state: S): number;
  /** Is the idea lost? Asked with every think. Too few men in a role breaks it in any case. */
  broken?(c: Band, state: S): boolean;
  /** Told once when the band is no more, however that came about. */
  ends?(c: Band, state: S): void;
  /** Told of every explosion, wherever it is, in the moment it happens. */
  hears?(c: Band, state: S, at: Vec3): void;
  /** The same for something that only makes them look: a bottle, a brick, a telephone. */
  notices?(c: Band, state: S, at: Vec3): void;
  /** When it breaks: 'run' most flee, 'waver' as if an officer had fallen (default), 'hold' they go on as ordinary men. */
  after?: 'run' | 'waver' | 'hold';
}
/** What is saved of a band. */
export interface BandState {
  id: number;
  plan: string;
  /** Soldier ids. */
  men: number[];
  /** Their slots in the army, and their roles as numbers. */
  slots: number[];
  roles: number[];
  /** Player id. */
  player: number;
  phase: string;
  since: number;
  /** Everybody awake and in sight of a player once. Before that they are just men. */
  formed: boolean;
  state: unknown;
  /** What they want: kill, door, burn, free, cut, steal, hold, leave. See docs/DIRECTOR.md. */
  goal: string;
  about: About | null;
  /** 0 to 1: how likely somebody spoils it. */
  clumsy: number;
  /** Who finds no way to his place, by slot, and the tick at which he looks again. */
  lost?: Record<number, number>;
}
/** The thing a goal is about. */
export type About = { at: Vec3 } | { car: string } | { person: string } | { player: number };
export interface Mission {
  goal?: string;
  about?: About;
  clumsy?: number;
}
const plans = new Map<string, Plan>();
export function registerPlan(plan: Plan) {
  plans.set(plan.id, plan);
}
export const planNames = () => [...plans.keys()];

/** The band as its plan sees it. One object, filled anew for every call: keep nothing of it. */
export class Band {
  g!: Game;
  data!: BandState;
  player!: PlayerState;
  /** Index of the player, for g.crowd and g.s.kit. */
  k = 0;
  /** Slots in the army of all who live and have not fled. */
  men: number[] = [];
  private role: number[] = [];
  private plan!: Plan;
  load(g: Game, data: BandState) {
    const a = g.s.army,
      b = a.view;
    this.g = g;
    this.data = data;
    this.plan = plans.get(data.plan)!;
    this.k = Math.max(0, g.playerIndex(data.player));
    this.player = g.s.players[this.k];
    this.men.length = this.role.length = 0;
    for (let n = 0; n < data.men.length; n++) {
      const i = data.slots[n];
      if (data.roles[n] < 0 || b.id[i] !== data.men[n] || a.exiting[i] || !(a.hp[i] > 0) || a.panic[i]) continue;
      this.men.push(i);
      this.role.push(data.roles[n]);
    }
    return this;
  }
  /** Slots of the men in a role. */
  in(role: string) {
    const r = this.plan.roles.findIndex((x) => x.id === role);
    return this.men.filter((_, n) => this.role[n] === r);
  }
  is(i: number, role: string) {
    return this.plan.roles[this.data.roles[this.data.slots.indexOf(i)]]?.id === role;
  }
  get goal() {
    return this.data.goal;
  }
  /** Where the thing is now that this is about. Null when it is gone. Without one: the player. */
  about(): Vec3 | null {
    const { g } = this,
      o = this.data.about;
    if (!o) return this.player.position;
    if ('at' in o) return o.at;
    if ('car' in o) return g.s.vehicles.find((v) => v.tag === o.car)?.position ?? null;
    if ('person' in o) return g.runtime.person(o.person)?.position ?? null;
    return g.s.players[g.playerIndex(o.player)]?.position ?? null;
  }
  /** Does this man spoil it, this time? `what` tells one occasion from another. The answer stays the same for both. */
  spoils(i: number, what: number) {
    let h = Math.imul(this.g.s.army.view.look[i] + 7, 0x9e3779b1) ^ Math.imul(what + 3, 0x85ebca6b) ^ Math.imul(this.data.id, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296 < this.data.clumsy;
  }
  get phase() {
    return this.data.phase;
  }
  /** Ticks since this phase began. */
  get age() {
    return this.g.s.time - this.data.since;
  }
  /** A new phase. Everybody near hears and sees it: event `mission`, phase `band/<plan>/<phase>`, with the place. */
  enter(phase: string) {
    if (this.data.phase === phase) return;
    this.data.phase = phase;
    this.data.since = this.g.s.time;
    this.g.events.push({ type: 'mission', id: this.g.mission.id, phase: `band/${this.data.plan}/${phase}`, at: this.centre() });
    counter(this.g.s, `band/${this.data.plan}/${phase}`);
  }
  centre(men = this.men): Vec3 {
    const b = this.g.s.army.view,
      n = Math.max(1, men.length);
    let x = 0,
      y = 0,
      z = 0;
    for (const i of men) {
      x += b.x[i] / n;
      y += b.y[i] / n;
      z += b.z[i] / n;
    }
    return [x, y, z];
  }
  /** He finds no way to the place the plan gave him, and stands where he is. Go on without him, or wait. */
  cannot(i: number) {
    return this.data.lost?.[i] !== undefined;
  }
  /** Metres from a man to the player. */
  far(i: number) {
    return this.g.crowd.distance[i];
  }
  /**
   * Lets a man go in and fight like anybody who has left the front. False: there are enough round this player
   * already. He is on his own until call() brings him back.
   */
  send(i: number) {
    const { g, k } = this,
      a = g.s.army;
    if (a.cast[i]) return true;
    let out = 0;
    for (let j = 0; j < a.view.count; j++) if (a.cast[j] === this.player.id + 1 && a.hp[j] > 0) out++;
    if (out >= Math.min(8, castSize(g) + 2 + Math.round(leanOf(k) * 3))) return false;
    a.cast[i] = this.player.id + 1;
    return true;
  }
  call(i: number) {
    this.g.s.army.cast[i] = 0;
  }
}
const band = new Band(),
  inner = new Band();

/** Makes a band of these men, given by their slots. False: the plan does not fit them, and they stay as they are. */
export function formBand(g: Game, name: string, slots: readonly number[], { goal = 'kill', about, clumsy = { easy: 0.4, regular: 0.2, hard: 0.05 }[g.s.difficulty] }: Mission = {}) {
  const plan = plans.get(name),
    a = g.s.army,
    b = a.view;
  if (!plan) throw new Error('No such plan: ' + name);
  const roles: number[] = [],
    filled = plan.roles.map(() => 0);
  for (const i of slots) {
    const unit = UNITS[b.unit[i]],
      r = plan.roles.findIndex((x, n) => x.units.includes(unit) && filled[n] < (x.most ?? Infinity));
    roles.push(r);
    if (r >= 0) filled[r]++;
  }
  if (plan.roles.some((x, n) => filled[n] < (x.least ?? 0))) return false;
  const id = (g.s.bands.at(-1)?.id ?? 0) + 1;
  g.s.bands.push({ id, plan: name, men: slots.map((i) => b.id[i]), slots: [...slots], roles, player: g.s.players[0]?.id ?? 0, phase: '', since: g.s.time, formed: false, state: null, goal, about: about ?? null, clumsy });
  slots.forEach((i, n) => {
    if (roles[n] < 0) return;
    a.band[i] = id;
    a.cast[i] = a.sent[i] = a.round[i] = a.flank[i] = a.slotUntil[i] = 0;
  });
  return true;
}
/** The same for everybody alive in a named group who is not in a band yet. */
export function bandGroup(g: Game, name: string, group: string, mission: Mission = {}) {
  const a = g.s.army,
    index = a.groups.indexOf(group),
    slots: number[] = [];
  if (index >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === index && a.hp[i] > 0 && !a.band[i]) slots.push(i);
  return slots.length > 0 && formBand(g, name, slots, mission);
}
export function dissolve(g: Game, data: BandState, broken: boolean) {
  const a = g.s.army,
    c = band.load(g, data),
    how = plans.get(data.plan)!.after ?? 'waver';
  if (data.formed) plans.get(data.plan)!.ends?.(c, data.state);
  if (broken && data.formed) {
    g.events.push({ type: 'mission', id: g.mission.id, phase: `band/${data.plan}/broken`, at: c.centre() });
    counter(g.s, `band/${data.plan}/broken`);
  }
  for (const i of data.slots) if (a.band[i] === data.id) a.band[i] = 0;
  for (const i of c.men) {
    if (broken && data.formed && how !== 'hold') waver(g, i, c.player.position, how === 'run');
  }
  g.s.bands = g.s.bands.filter((o) => o !== data);
}

/** A bang. A plan only thinks every fifth tick and would miss most of them. */
export function bandsHear(g: Game, at: Vec3) {
  for (const data of g.s.bands) if (data.formed) plans.get(data.plan)?.hears?.(new Band().load(g, data), data.state, at);
}
export function bandsNotice(g: Game, at: Vec3) {
  for (const data of g.s.bands) if (data.formed) plans.get(data.plan)?.notices?.(new Band().load(g, data), data.state, at);
}
export function bandTick(g: Game) {
  const s = g.s,
    a = s.army,
    b = a.view;
  for (const data of [...s.bands]) {
    if ((s.time + data.id) % 5) continue;
    const plan = plans.get(data.plan);
    if (!plan || !s.players.length) continue;
    let c = band.load(g, data);
    if (!c.men.length) {
      dissolve(g, data, false);
      continue;
    }
    // Whoever most of them are closest to.
    if (!c.player.health || (s.time + data.id) % 60 === 0) {
      const votes = [0, 0, 0, 0];
      for (const i of c.men) if (s.players[g.crowd.near[i]]?.health) votes[g.crowd.near[i]]++;
      const k = votes.indexOf(Math.max(...votes));
      if (votes[k]) data.player = s.players[k].id;
      c = band.load(g, data);
    }
    if (!data.formed) {
      const awake = c.men.filter((i) => !b.pose[i] && !a.passive[i]).length;
      if (awake < c.men.length * 0.6 || !c.men.some((i) => c.far(i) < 60)) continue;
      data.formed = true;
      data.state = plan.begin(c);
      if (!data.phase) c.enter('form');
      continue;
    }
    const thin = plan.roles.some((r) => c.in(r.id).length < (r.least ?? 0));
    if (thin || plan.broken?.(c, data.state)) {
      dissolve(g, data, true);
      continue;
    }
    plan.think(c, data.state);
  }
}
const found = (g: Game, i: number) => {
  const id = g.s.army.band[i];
  return id ? g.s.bands.find((o) => o.id === id) : undefined;
};
const order: Order = { x: 0, z: 0, pace: 0 };
/** They have something to do that is not the player: hold a place, burn a car. Or they wait for him round the corner. Then they do it out of his sight as well. */
export function bandErrand(g: Game, i: number) {
  const data = found(g, i);
  if (!data?.formed) return false;
  return data.goal === 'hold' || (data.goal !== 'kill' && !!data.about) || !!plans.get(data.plan)!.stays?.(inner.load(g, data), data.state);
}
/** Where the plan wants this man. Null: he is on his own for now. */
export function bandPlace(g: Game, i: number): Order | null {
  const data = found(g, i);
  if (!data?.formed || g.s.army.cast[i]) return null;
  const b = g.s.army.view;
  order.x = b.x[i];
  order.z = b.z[i];
  order.pace = 0;
  order.yaw = order.anim = undefined;
  return plans.get(data.plan)!.place(inner.load(g, data), i, data.state, order) === false ? null : order;
}
export function bandStrikes(g: Game, i: number) {
  const data = found(g, i);
  // Two seconds between showing themselves and the first blow.
  if (!data) return true;
  // Not yet in order. Only somebody who stands right in front of him changes that.
  if (!data.formed) return g.crowd.distance[i] < 8;
  if (data.phase === 'form' && g.s.time - data.since < 60) return false;
  return plans.get(data.plan)!.strikes?.(inner.load(g, data), i, data.state) ?? true;
}

/** Index of the player his plan means, or -1. */
export function bandAims(g: Game, i: number) {
  const data = found(g, i),
    plan = data?.formed ? plans.get(data.plan) : undefined;
  if (!plan?.aims) return -1;
  const k = g.playerIndex(plan.aims(inner.load(g, data!), data!.state));
  return k >= 0 && g.s.players[k].health > 0 ? k : -1;
}

/** Orders for any group, in a band or not. `apart`: they keep four metres between them. `lookUp`: so many watch the roofs. */
export function orderGroup(g: Game, group: string, { apart, lookUp }: { apart?: boolean; lookUp?: number }) {
  const a = g.s.army,
    index = a.groups.indexOf(group);
  if (index < 0) return;
  let watching = 0,
    number = 0;
  for (let i = 0; i < a.view.count; i++) {
    if (a.group[i] !== index || !(a.hp[i] > 0)) continue;
    // His number decides his place, so it has to stay his.
    if (apart !== undefined) a.apart[i] = apart ? Math.min(255, ++number) : 0;
    if (lookUp !== undefined) a.skyward[i] = watching++ < lookUp ? 1 : 0;
  }
}
