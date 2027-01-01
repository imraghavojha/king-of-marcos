import { leant } from '../shared/car-grid.ts';
import { startingReserve } from '../shared/weapons.ts';
import type { CharacterId, InputFrame, SimEvent, Snapshot, UnitId, Vec3, WeaponId, WeatherId } from '../shared/types.ts';
import type { Campaign } from '../../content/missions/campaign.ts';
import { Game, type Mission, type SimOptions } from '../sim/index.ts';
import type { Junk } from '../shared/toss.ts';
import { hurt } from '../sim/combat.ts';
import { inventory } from '../sim/players.ts';
import { place, startAt } from './adapter.ts';

/** Everything needed to build the same first moment again. */
export interface Recipe {
  mission: string;
  campaign?: Campaign;
  seed: number;
  players: { id: number; character: CharacterId; name: string }[];
  /** Empty: from the beginning. */
  act?: string;
  weapons?: WeaponId[];
  hour?: number;
  weather?: WeatherId;
  /** Regular if left out, as in every recording made before there was a choice. */
  difficulty?: 'easy' | 'regular' | 'hard';
  /** How many soldiers stand around at the start. Left out: as the mission says. */
  soldiers?: number;
}

export type Command =
  /** `alone`: nobody of the army and none of the people is there, for looking at one thing in peace. */
  | { do: 'god' | 'ammo' | 'freeze' | 'alone'; on: boolean }
  /** `here`: right there, also where a player would see him appear, and he only stands. Otherwise the game finds him a place out of sight. */
  | { do: 'spawn'; units: UnitId[]; at: Vec3; here?: true }
  | { do: 'teleport'; player: number; to: Vec3 }
  /** Knocked out at once, for finding out what somebody on the ground gets to see. */
  | { do: 'down'; player: number }
  /** Something off the street in his hand, for trying the throw where nobody disturbs it. */
  | { do: 'holds'; player: number; what: Junk }
  /** Broken for good, for looking at what is left of it. */
  | { do: 'wreck'; vehicle: number }
  /** Lays a car with tyres on its right side. */
  | { do: 'lay'; vehicle: number }
  /** Sets a car down somewhere else, standing: for a crash in a place of one's choice. */
  | { do: 'park'; vehicle: number; to: Vec3; yaw: number };

export interface Recording {
  v: 1;
  /** Identifies the simulation code, the missions and the city. Another build may play out differently. */
  build: string;
  recipe: Recipe;
  ticks: number;
  /** Base64 of the packed inputs, one row per player and tick. */
  inputs: string;
  commands: [tick: number, command: Command][];
  /** State fingerprints, so a replay can prove that it is the same game. */
  marks: [tick: number, hash: string][];
}

/** Yaw and pitch of each player's camera, in their order. */
export type Looks = readonly (readonly [number, number])[];
const ROW = 27;
/** Inputs as the simulation receives them, plus where the camera looked. */
export class Tape {
  length = 0;
  private data = new DataView(new ArrayBuffer(ROW * 4096));
  readonly players: number;
  constructor(players: number) { this.players = players; }
  /** Without `looks` a camera is taken to look where the hands point. */
  add(frames: readonly InputFrame[], looks: Looks = []) {
    const at = this.length * this.players * ROW;
    if (at + this.players * ROW > this.data.byteLength) {
      const bigger = new Uint8Array(this.data.byteLength * 2);
      bigger.set(new Uint8Array(this.data.buffer));
      this.data = new DataView(bigger.buffer);
    }
    frames.forEach((f, i) => {
      const o = at + i * ROW, d = this.data;
      d.setFloat32(o, f.moveX); d.setFloat32(o + 4, f.moveY); d.setFloat32(o + 8, f.yaw); d.setFloat32(o + 12, f.pitch);
      d.setUint16(o + 16, f.buttons); d.setUint8(o + 18, f.weaponSlot); d.setFloat32(o + 19, looks[i]?.[0] ?? f.yaw); d.setFloat32(o + 23, looks[i]?.[1] ?? f.pitch);
    });
    this.length++;
  }
  frame(tick: number, player: number): InputFrame {
    const o = (tick * this.players + player) * ROW, d = this.data;
    return { seq: tick + 1, moveX: d.getFloat32(o), moveY: d.getFloat32(o + 4), yaw: d.getFloat32(o + 8), pitch: d.getFloat32(o + 12), buttons: d.getUint16(o + 16), weaponSlot: d.getUint8(o + 18) };
  }
  look(tick: number, player = 0): [number, number] {
    const o = (tick * this.players + player) * ROW;
    return [this.data.getFloat32(o + 19), this.data.getFloat32(o + 23)];
  }
  pack(): string {
    const bytes = new Uint8Array(this.data.buffer, 0, this.length * this.players * ROW);
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  }
  static unpack(text: string, players: number): Tape {
    const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)), tape = new Tape(players);
    tape.data = new DataView(bytes.buffer);
    tape.length = Math.floor(bytes.length / ROW / players);
    return tape;
  }
}

/** Rounds an input the way the tape stores it, so what was played and what is replayed are the same numbers. */
export function settle(f: InputFrame): InputFrame {
  return { seq: f.seq, moveX: Math.fround(f.moveX), moveY: Math.fround(f.moveY), yaw: Math.fround(f.yaw), pitch: Math.fround(f.pitch), buttons: f.buttons & 0xffff, weaponSlot: f.weaponSlot & 0xff };
}

const MARK_EVERY = 30, FEVER = 1e9;

/** One game with a complete memory of how it came to be where it is. */
export class Session {
  readonly game: Game;
  readonly recipe: Recipe;
  readonly tape: Tape;
  readonly commands: Recording['commands'] = [];
  readonly marks: Recording['marks'] = [];
  tick = 0;
  god = false;
  ammo = false;
  freeze = false;
  alone = false;
  private held: Float32Array | null = null;

  /** Steps between two fingerprints. */
  every = MARK_EVERY;

  constructor(recipe: Recipe, level: SimOptions & { mission: Mission }) {
    this.recipe = recipe;
    // The clock and the soldiers belong to one game. Ground can carry a flood from the last one.
    const mission = recipe.weapons?.length ? { ...level.mission, weapons: recipe.weapons } : level.mission;
    this.game = new Game({ mission: recipe.mission, campaign: recipe.campaign, seed: recipe.seed, players: recipe.players, difficulty: recipe.difficulty }, { ...level, mission });
    this.tape = new Tape(recipe.players.length);
    if (recipe.act) startAt(this.game, recipe.act);
    if (recipe.soldiers !== undefined) this.muster(recipe.soldiers);
    this.dress();
  }

  get mission() { return this.game.mission; }

  do(command: Command) {
    this.commands.push([this.tick, command]);
    const { game } = this, { s } = game;
    if ('on' in command) {
      this[command.do] = command.on;
      if (command.do === 'god' && command.on) for (const [i, p] of s.players.entries()) if (!p.health) { p.health = 100; p.stance = 'stand'; s.kit[i] = inventory(s.kit[i].guns, p.yaw); }
    } else if (command.do === 'down') {
      const i = game.playerIndex(command.player), p = s.players[i];
      if (p?.health > 0) hurt(game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]);
    } else if (command.do === 'holds') s.players[game.playerIndex(command.player)].holding = command.what;
    else if (command.do === 'wreck') s.vehicles[command.vehicle].health = 0;
    else if (command.do === 'lay') { const v = s.vehicles[command.vehicle]; if (v.chassis) { v.position[1] += 1; v.chassis = leant(v.chassis, 1.5); } }
    else if (command.do === 'park') { const v = s.vehicles[command.vehicle], yaw = Math.atan2(Math.sin(command.yaw), Math.cos(command.yaw)); v.position = [...command.to]; v.yaw = yaw; v.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; if (v.chassis) v.chassis[0] = Math.round(yaw * 16384); }
    else if ('to' in command) place(game, game.playerIndex(command.player), command.to);
    else for (const [i, unit] of command.units.entries()) {
      const across = (i % 4 - 1.5) * 1.6, back = Math.floor(i / 4) * 1.8;
      const { view } = s.army, n = view.count, at: Vec3 = [command.at[0] + across, command.at[1], command.at[2] + back];
      game.runtime.act({ spawn: { unit, at, fixed: true, group: 'lab', ...(command.here && { passive: true }) } });
      if (command.here && view.count > n) [view.x[n], view.y[n], view.z[n]] = at;
    }
  }

  /** One step for everybody. `looks` is where each player's camera points, for watching it again. */
  step(frames: readonly InputFrame[], ...looks: Looks): { snapshot: Snapshot; events: SimEvent[] } {
    const { game } = this, { players } = game.s, inputs = frames.map((f) => ({ ...settle(f), seq: this.tick + 1 }));
    this.tape.add(inputs, looks);
    inputs.forEach((f, i) => game.input(this.recipe.players[i].id, f));
    if (this.god) for (const p of players) if (p.health > 0) p.health = FEVER;
    if (this.ammo) game.s.players.forEach((p, i) => { p.reserve = startingReserve(p.weapon); const k = game.s.kit[i]; k.grenades = 3; k.guns.forEach((g, j) => { if (k.clips[j] >= 0) k.spare[j] = startingReserve(g); }); });
    if (this.freeze) this.still();
    if (this.alone) { const { army } = game.s, v = army.view; for (let i = v.count - 1; i >= 0; i--) if (army.hp[i] > 0) game.runtime.retire(v.id[i]); }
    const out = game.tick();
    if (this.freeze) this.keepStill();
    // A retry puts the health from before the cheat back, and a snapshot must never show the trick.
    for (const p of game.s.players) if (p.health > 100) p.health = 100;
    if (this.god) for (const p of game.s.players) if (p.health > 0) p.health = 100;
    if (this.alone) out.snapshot.people = [];
    this.dress();
    out.snapshot.weather = game.s.weather; out.snapshot.hour = game.s.hour;
    this.tick++;
    if (this.tick % this.every === 0) this.marks.push([this.tick, fingerprint(game)]);
    return out;
  }

  recording(build: string): Recording {
    const { tick } = this, marks = this.marks.at(-1)?.[0] === tick ? [...this.marks] : [...this.marks, [tick, fingerprint(this.game)] as [number, string]];
    return { v: 1, build, recipe: this.recipe, ticks: tick, inputs: this.tape.pack(), commands: [...this.commands], marks };
  }

  private dress() {
    const { s } = this.game, { hour, weather } = this.recipe;
    if (hour !== undefined) s.hour = hour;
    if (weather !== undefined) s.weather = weather;
  }
  private muster(count: number) {
    const { game } = this, { s } = game, v = s.army.view;
    for (let i = v.count - 1; i >= 0 && game.runtime.remaining() + posing(game) > count; i--) if (s.army.hp[i] > 0) game.runtime.retire(v.id[i]);
    const [x, y, z] = s.players[0].position;
    for (let n = 0, ring = 25; n < 4000 && game.runtime.remaining() + posing(game) < count && v.count < v.id.length - 1; n++) {
      // A sunflower pattern fills the ground evenly.
      const a = n * 2.39996, r = ring + Math.sqrt(n) * 1.4, at: Vec3 = [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
      at[1] = game.world.groundHeight(at[0], at[2]);
      if (!game.world.blocked(at[0], at[1], at[2], 0.4, 1.9)) game.runtime.act({ spawn: { unit: (['levy', 'spearman', 'manAtArms', 'levy', 'crossbowman'] as const)[n % 5], at, fixed: true, group: 'lab' } });
    }
  }
  private still() {
    const { army, director, time } = this.game.s, { view: v } = army;
    this.held = new Float32Array(v.count * 7);
    for (let i = 0; i < v.count; i++) { this.held.set([v.x[i], v.y[i], v.z[i], v.yaw[i], v.anim[i], v.phase[i], army.stun[i]], i * 7); army.stun[i] = 2; }
    director.next = Math.max(director.next, time + 30);
  }
  private keepStill() {
    const { army } = this.game.s, { view: v } = army, h = this.held!;
    for (let i = 0; i < Math.min(v.count, h.length / 7); i++) {
      if (!(army.hp[i] > 0)) continue;
      const o = i * 7;
      v.x[i] = h[o]; v.y[i] = h[o + 1]; v.z[i] = h[o + 2]; v.yaw[i] = h[o + 3]; v.anim[i] = h[o + 4]; v.phase[i] = h[o + 5]; army.stun[i] = h[o + 6];
    }
  }
}

function posing(g: Game) {
  const { army } = g.s;
  let n = 0;
  for (let i = 0; i < army.view.count; i++) if (army.hp[i] > 0 && army.view.pose[i]) n++;
  return n;
}

export interface Replay { session: Session; /** First second at which the state differed, or null while everything matches. */ apart: number | null }

/** Plays a recording and checks every fingerprint on the way. */
export class Player implements Replay {
  readonly session: Session;
  readonly rec: Recording;
  apart: number | null = null;
  private tape: Tape;
  private command = 0;
  private mark = 0;
  constructor(rec: Recording, level: SimOptions & { mission: Mission }) {
    this.rec = rec;
    this.session = new Session(rec.recipe, level);
    this.tape = Tape.unpack(rec.inputs, rec.recipe.players.length);
  }
  get done() { return this.session.tick >= this.rec.ticks; }
  look(tick = this.session.tick, player = 0) { return this.tape.look(Math.min(tick, this.rec.ticks - 1), player); }
  next() {
    const { session, rec } = this, { tick } = session;
    for (; this.command < rec.commands.length && rec.commands[this.command][0] <= tick; this.command++) session.do(rec.commands[this.command][1]);
    const out = session.step(rec.recipe.players.map((_, i) => this.tape.frame(tick, i)), ...rec.recipe.players.map((_, i) => this.tape.look(tick, i)));
    for (; this.mark < rec.marks.length && rec.marks[this.mark][0] <= session.tick; this.mark++) {
      const [at, hash] = rec.marks[this.mark];
      if (at === session.tick && this.apart === null && hash !== fingerprint(session.game)) this.apart = at;
    }
    return out;
  }
}

const scratch = new Float64Array(1), words = new Uint32Array(scratch.buffer);
class Hash {
  private h = 0x811c9dc5;
  int(n: number) { this.h = Math.imul(this.h ^ n, 0x01000193); this.h ^= this.h >>> 15; }
  number(n: number) { scratch[0] = n; this.int(words[0]); this.int(words[1]); }
  text(s: string) { for (let i = 0; i < s.length; i++) this.int(s.charCodeAt(i)); }
  bytes(view: ArrayBufferView, count: number) {
    const size = (view as Uint8Array).BYTES_PER_ELEMENT ?? 1, bytes = Math.min(view.byteLength, count * size);
    const whole = new Uint32Array(view.buffer, view.byteOffset, bytes >> 2);
    for (let i = 0; i < whole.length; i++) this.int(whole[i]);
    const rest = new Uint8Array(view.buffer, view.byteOffset + (bytes & ~3), bytes & 3);
    for (let i = 0; i < rest.length; i++) this.int(rest[i]);
  }
  /** Any plain value, in a fixed order. */
  value(v: unknown, count = Infinity) {
    if (typeof v === 'number') this.number(v);
    else if (typeof v === 'string') this.text(v);
    else if (typeof v === 'boolean') this.int(v ? 1 : 2);
    else if (v === null || v === undefined) this.int(3);
    else if (ArrayBuffer.isView(v)) this.bytes(v, count);
    else if (v instanceof Map) for (const [k, x] of v) { this.value(k); this.value(x); }
    else if (Array.isArray(v)) { this.int(v.length); for (const x of v) this.value(x); }
    else for (const [k, x] of Object.entries(v as object)) { this.text(k); this.value(x); }
  }
  get hex() { return (this.h >>> 0).toString(16).padStart(8, '0'); }
}

/** Four hashes over the whole state, bit for bit: players, soldiers, world, mission. The part that differs says where to look. */
export function fingerprint(g: Game): string {
  const { players, kit, army, hp, hiddenHp, parked, vehicles, ...rest } = g.s;
  const part = (fill: (h: Hash) => void) => { const h = new Hash(); fill(h); return h.hex; };
  return [
    part((h) => { h.value(players); h.value(kit); }),
    part((h) => { const { view, paths, groups, ...columns } = army; h.int(view.count); for (const c of Object.values(view)) if (ArrayBuffer.isView(c)) h.value(c, view.count); for (const c of Object.values(columns)) h.value(c, view.count); h.value(groups); }),
    part((h) => { h.value(hp); h.value(hiddenHp); h.value(parked); h.value(vehicles); }),
    part((h) => h.value(rest)),
  ].join('-');
}
