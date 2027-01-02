import { OWN } from '../../shared/parked.ts';
import { tipped, type Tip } from '../../shared/stage-set.ts';
import { fallen } from './tipped.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../shared/types.ts';
import type { Mission, Action } from '../../sim/mission.ts';
import type { Pose } from './people.ts';
import { uses, type Blown, type Handled, type Raised } from '../core/uses.ts';
import type { models } from './props.ts';
import type { crossing } from './crossing.ts';
import type { business } from './business.ts';
import type { effects } from './effects.ts';
import type { street } from './street.ts';
import type { supplies } from './supplies.ts';
import type { arena } from './arena.ts';
import type { river } from './river.ts';
import type { workshops } from './workshops.ts';
import type { ThingName } from './things/index.ts';

export type Model =
  | keyof typeof models
  | keyof typeof crossing
  | keyof typeof business
  | keyof typeof effects
  | keyof typeof street
  | keyof typeof supplies
  | keyof typeof arena
  | keyof typeof river
  | keyof typeof workshops
  | ThingName
  | 'ladder'
  | 'actor'
  | 'light'
  /** Real flames, smoke, embers and their light, `size` metres across. */
  | 'blaze'
  /** Grit and thin dust that fall from there, over about `size` metres to every side (sift.ts). */
  | 'dust'
  /** A torn cable or steel on stone: sparks fly from there for as long as it is asked for. `size` 1 is a cable as thick as a thumb (sift.ts). */
  | 'sparks'
  /** Nothing one sees: as long as it is asked for, explosions light their surroundings only `size` times as much, 0 to 1. */
  | 'glare'
  | 'sedan'
  | 'spring'
  | 'torchFire'
  | 'steam'
  | 'fume'
  | 'spume'
  | 'silt'
  /** The wave of mission 7, what flies off it, and a jet out of a dam (flood.ts). */
  | 'bore'
  | 'crest'
  | 'gush'
  /** The lake where it runs up a floor: foam on the water, 21.8 m wide, its front towards +z. `height` is how fresh it is, 1 to 0. */
  | 'surge'
  /** The hem of foam round the bandstand of the ballroom once the lake stands there. Origin on the water. */
  | 'foamRing'
  | 'poolWake'
  /** Daylight that stands in a hall under a hole in its roof, with dust in it: origin in the hole, it goes down, `size` 1 is 3.4 m. */
  | 'dayShaft'
  /** Where water stands in a room: a wet, dark band on the walls above it and a ragged edge of foam along them. Origin on the water. For a room of 22 by 9.8 m. */
  | 'wetWalls'
  | 'rainGlass' | 'rainEdge' | 'rainSill'
  /** The roof of the ballroom for the renderer's map of roofs, and the part of it that falls in. Never seen. */
  | 'roofMap'
  | 'lidMap'
  | 'lakeSeam';
export type Mark = string | Vec3;
export interface Note {
  key: string;
  /** Same actor after the simulation hands control back to the stage. */
  actorKey?: string;
  model: Model;
  position: Vec3;
  yaw: number;
  pitch?: number;
  roll?: number;
  /** Rides in something that tilts with him (aboard.ts), and is drawn as it lies. Without this a slight tilt of somebody is not drawn. */
  tips?: true;
  size?: number;
  height?: number;
  /** A ladder: how high its rails stand over its foot, for whoever steps off at its top. */
  rails?: number;
  role?: string;
  pose?: Pose;
  ground?: boolean;
  /** Heavy prop this belongs to, visible to the player pulling it. */
  pulled?: string;
  carrier?: number;
  /** It is on its way to there out of his hand, 0 to 1: takes.ts. */
  rises?: { from: Vec3; k: number };
  /** When he has it no more he has let go of it: it falls and lies there, falls.ts. */
  falls?: true;
  /** Vehicle whose side this actor is climbing over while getting out. */
  dismount?: number;
  /** Long and thin: the carrier has it under the side straps of the pack, upright, instead of on the shoulder. */
  slung?: boolean;
  /** It hangs across his pack, and goes to his mouth while he blows it. */
  raised?: Raised;
  /** Not on the shoulder of `carrier`: he lies over it in the water, with both arms. */
  hugged?: true;
  fall?: number;
  leftHand?: Vec3;
  rightHand?: Vec3;
  /** Radians the hand that holds something turns round its forearm, as with a key. */
  leftTurn?: number;
  rightTurn?: number;
  /** A pen somebody is to write with now: quills.ts puts it into his hand. */
  writes?: boolean;
  cd?: number;
  color?: number;
  radius?: number;
  /** A light that shines one way only: where to, and half its opening in radians. */
  dir?: Vec3;
  angle?: number;
  /** Not drawn when it comes nearer to the lens than this: what the river carries may shoot past it, and never fills it. */
  clear?: number;
  /** false: this lamp never gets one of the few shadow maps. */
  shadow?: boolean;
  /** Seen from this many metres away instead of the usual 76. */
  far?: number;
  /** What a death or a bang does to this person, see shock.ts: 'eyes' moves only the head, 'still' nothing. */
  nerve?: 'eyes' | 'still';
  /** Somebody gets something out of this bag, chest or toolbox: lying on it, by walking up, or with the key. See PLAIN. */
  gives?: boolean;
}
type Options = Partial<Omit<Note, 'key' | 'model' | 'position'>>;
export type Score = (frame: Frame) => void;
/**
 * What helps by itself has no key and no mark, only its look: the red bag with the cross, the green chest with the brass, the
 * red toolbox. So nothing else in the whole game may look like that. Whatever a mission puts there as decoration is drawn as
 * its plain twin of the same size, unless its note says `gives`.
 */
export const PLAIN: Partial<Record<Model, Model>> = { aid: 'satchel', ammo: 'woodChest', tools: 'greyToolbox' };
export function shift([x, y, z]: Vec3, dx = 0, dy = 0, dz = 0, yaw = 0): Vec3 {
  return [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y + dy, z + dz * Math.cos(yaw) - dx * Math.sin(yaw)];
}
export const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const mix = (p: Vec3, q: Vec3, t: number): Vec3 => [
  p[0] + (q[0] - p[0]) * t,
  p[1] + (q[1] - p[1]) * t,
  p[2] + (q[2] - p[2]) * t,
];
export const face = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);

// A late spectator can recover the clock from the next unambiguous scripted
// line or signal. A conditional or repeated event never identifies a time.
function anchor(triggers: NonNullable<Mission['objectives'][number]['triggers']>, events: SimEvent[], mission: string) {
  let latest = -1;
  for (const e of events) {
    if (e.type !== 'line' && (e.type !== 'mission' || e.id !== mission)) continue;
    let found = -1;
    for (const tr of triggers) {
      if (
        !tr.actions.some((a) =>
          e.type === 'line'
            ? 'line' in a && a.speaker === e.speaker && a.line === e.id
            : 'signal' in a && a.signal === e.phase,
        )
      )
        continue;
      if (found >= 0 || tr.after === undefined || Object.keys(tr).some((k) => k !== 'after' && k !== 'actions')) {
        found = -1;
        break;
      }
      found = tr.after;
    }
    latest = Math.max(latest, found);
  }
  return latest;
}

/** Ticks before he stands again at which somebody who was knocked down begins to get up: as long as that takes (FRIGHT.over and FRIGHT.haul in folk/mind.ts). */
const GETS_UP = 64;
/** Only observed signals are latched. At a join we can also restore the
 * current start actions, phase and unconditional time triggers with a clock. */
export class Timeline {
  cues = new Map<string, number>();
  private objective = '';
  private since = 0;
  private joining = false;
  private last = -1;
  reset() {
    // Crowd and actor paths belong to this map. Online a restore advances the room clock.
    this.cues = new Map();
    this.objective = '';
    this.last = -1;
  }
  read(m: Mission, s: Snapshot, events: SimEvent[] = []) {
    const tick = s.tick,
      id = s.objective?.id ?? 'complete';
    if (tick < this.last || events.some((e) => e.type === 'mission' && e.id === m.id && e.phase === 'restore'))
      this.reset();
    const initial = this.last < 0;
    this.last = tick;
    const add = (actions: Action[] | undefined, time: number) => {
      for (const a of actions ?? []) if ('signal' in a && !this.cues.has(a.signal)) this.cues.set(a.signal, time);
    };
    const o = m.objectives.find((o) => o.id === id);
    if (id !== this.objective) {
      this.objective = id;
      const start = s.objective?.startTick;
      this.joining =
        initial &&
        start === undefined &&
        o?.kind === 'script' &&
        o !== m.objectives[0] &&
        !events.some((e) => e.type === 'mission' && e.id === m.id && e.phase === id);
      this.since = start ?? tick - Math.round((o?.seconds ?? 0) * (s.objective?.progress ?? 0) * 30);
      if (o && o === m.objectives[0]) this.since = 0;
      add(o?.start, this.since);
      if (initial && o && o === m.objectives[0]) add(m.setup, 0);
    }
    // The worker can advance several ticks between renders. The progress
    // clock wins over delivery time on timed objectives, including a late join.
    if (o?.kind === 'survive' && o.seconds && s.objective) {
      this.since = tick - Math.round(o.seconds * s.objective.progress * 30);
    }
    let aligned = false;
    if (this.joining && events.length && o?.triggers) {
      const time = anchor(o.triggers, events, m.id);
      if (time >= 0) {
        this.since = Math.min(this.since, tick - Math.round(time * 30));
        this.joining = false;
        aligned = true;
        for (const a of o.start ?? []) if ('signal' in a) this.cues.set(a.signal, this.since);
      }
    }
    const elapsed = Math.max(0, (tick - this.since) / 30);
    for (const e of events)
      if (e.type === 'mission' && e.id === m.id && e.phase !== 'restore') this.cues.set(e.phase, tick);
    for (const t of o?.triggers ?? []) {
      if (t.after === undefined || t.after > elapsed || Object.keys(t).some((k) => k !== 'actions' && k !== 'after'))
        continue;
      const at = this.since + Math.round(t.after * 30);
      if (o?.kind === 'survive' || aligned) {
        for (const action of t.actions) if ('signal' in action) this.cues.set(action.signal, at);
      } else add(t.actions, at);
    }
    add(o?.phases?.find((p) => p.id === s.bossPhase)?.enter, tick);
    // What the simulation remembers counts for more than what this screen happened to see.
    for (const { id, at } of s.told ?? []) this.cues.set(id, at);
    return new Frame(m, s, this.cues, id, elapsed);
  }
}
export class Frame {
  notes: Note[] = [];
  /** The drawn weapon, after the player, recoil and weapon switch have posed it. */
  weapon?: (id: number) => import('three/webgpu').Object3D | undefined;
  /** Direction from the posed glass to the walk or the crosshair. */
  beam?: (player: Snapshot['players'][number], glass: Vec3) => Vec3;
  courtHeight?: number;
  cargo?: Snapshot['vehicles'][number];
  /** A passenger is using this door in this picture. */
  holdDoor?: (id: number, door: string) => void;
  sets: Snapshot['heroSets'];
  /** How bright each of the great lamps of a hall still is, 0 to 1, for a mission that breaks them. */
  house?: number[];
  /** Where the lens stands on this screen. */
  eye?: Vec3;
  low = false;
  /** The cars that stand parked, and how far this picture is between the last two steps of the game. */
  lot?: Pick<import('../../sim/parking.ts').Parking, 'bodies'>;
  before?: Snapshot | null;
  alpha?: number;
  /** For a scene that needs its people where they are: the same as on a note, for everybody, in this picture only. shock.ts */
  nerve?: Note['nerve'];
  shown(slug: string, name: string, fallback = true) {
    return this.sets?.[slug]?.[name] ?? fallback;
  }
  m: Mission;
  s: Snapshot;
  id: string;
  elapsed: number;
  t: number;
  step: number;
  cues: ReadonlyMap<string, number>;
  constructor(m: Mission, s: Snapshot, cues: ReadonlyMap<string, number>, id: string, elapsed: number) {
    this.m = m;
    this.s = s;
    this.sets = s.heroSets;
    this.cues = cues;
    this.id = id;
    this.elapsed = elapsed;
    this.t = s.tick / 30;
    this.tips = tipped(m.set, s.tipped, s.tick);
    this.step = id === 'complete' ? m.objectives.length : m.objectives.findIndex((x) => x.id === id);
  }
  is(...ids: string[]) {
    return ids.includes(this.id);
  }
  from(id: string) {
    const k = this.m.objectives.findIndex((o) => o.id === id);
    return k >= 0 && this.step >= k;
  }
  /** What a car has knocked over, as it is in this picture. */
  readonly tips: readonly Tip[];
  has(cue: string) {
    return this.cues.has(cue);
  }
  /** Where one of the mission's own parked cars is in this picture (`Mission.cars`, in its order). Somebody may have shoved it. */
  car(k: number): { at: Vec3; yaw: number; health: number } {
    const id = OWN + k, set = this.m.cars![k], home = this.lot?.bodies.get(id)?.home ?? { x: set.at[0], y: set.at[1], z: set.at[2], yaw: set.yaw, health: 100 };
    const now = this.s.parked?.find((c) => c.id === id) ?? home, was = this.before?.parked?.find((c) => c.id === id) ?? home, a = this.alpha ?? 1, to = (p: number, q: number) => p + (q - p) * a;
    return { at: [to(was.x, now.x), to(was.y, now.y), to(was.z, now.z)], yaw: was.yaw + Math.atan2(Math.sin(now.yaw - was.yaw), Math.cos(now.yaw - was.yaw)) * a, health: now.health };
  }
  age(cue: string) {
    const tick = this.cues.get(cue);
    return tick === undefined ? -1 : (this.s.tick - tick) / 30;
  }
  recent(cue: string, seconds: number) {
    const a = this.age(cue);
    return a >= 0 && a < seconds;
  }
  active(id: string) {
    return !!this.s.props?.find((p) => p.id === id)?.active;
  }
  at(mark: Mark, x = 0, y = 0, z = 0, yaw = 0) {
    const point =
      typeof mark === 'string'
        ? (this.s.props?.find((p) => p.id === mark)?.position ?? this.m.areas[mark]?.center)
        : mark;
    return point ? shift(point, x, y, z, yaw) : ([NaN, NaN, NaN] as Vec3);
  }
  put(key: string, model: Model, mark: Mark, opts: Options = {}) {
    const position = this.at(mark);
    if (!Number.isFinite(position[0])) return;
    const note: Note = { key, model: opts.gives ? model : (PLAIN[model] ?? model), position, yaw: 0, ...opts };
    this.notes.push(this.tips.length ? fallen(note, this.tips) : note);
  }
  /** A thing that moves in the hands of whoever uses it, and not by itself: core/uses.ts. Where it is now, for what hangs on it. */
  handled(key: string, model: Model, how: Handled, opts: Options = {}) {
    const at = uses.tell(key, how);
    this.put(key, model, [0, 0, 0], { ...opts, ...at });
    return at;
  }
  /** The same for a thing that is his from then on: when he has it, it is no longer drawn. */
  taken(key: string, model: Model, how: Handled, opts: Options = {}) {
    const at = uses.tell(key, how);
    if (!how.done || !uses.over(key)) this.put(key, model, [0, 0, 0], { ...opts, ...at });
  }
  /** A horn: across his pack, and at his mouth while he holds the key at `use`, the prop that goes with him. */
  blown(key: string, model: Model, use: string, how: Blown) {
    const p = this.s.players.find((q) => q.id === how.by); if (p) this.put(key, model, p.position, { carrier: p.id, raised: uses.raised(use, how) });
  }
  actor(key: string, role: string, mark: Mark, pose: Pose = 'wait', yaw = 0, opts: Options = {}) {
    // A car has knocked him down (sim/cars.ts): whatever his scene has him do, he falls, lies, and gets up.
    const h = key.startsWith('person:') ? this.s.people?.find((p) => p.down && 'person:' + p.id === key) : undefined;
    // Where his scene draws him between two ticks, as long as that is where he is.
    if (h) { const at = this.at(mark), near = Math.hypot(at[0] - h.position[0], at[2] - h.position[2]) < 1; this.put(key, 'actor', near ? [at[0], h.position[1], at[2]] : h.position, { role, pose: h.down! > GETS_UP ? 'felled' : 'rises', yaw: h.toward ?? yaw, ground: true }); return; }
    this.put(key, 'actor', mark, { role, pose, yaw, ...opts });
  }
  route(key: string, role: string, a: Mark, b: Mark, progress: number, pose: Pose = 'walk', up = 0) {
    const p = this.at(a),
      q = this.at(b),
      f = clamp(progress);
    this.actor(key, role, shift(mix(p, q, f), 0, up), f === 0 || f === 1 ? 'wait' : pose, face(p, q));
  }
  light(key: string, mark: Mark, cd = 100, radius = 5, color = 0xffba72, far?: number) {
    if (!this.s.lightsOut && cd > 0) this.put(key, 'light', mark, { cd, radius, color, far });
  }
  lamp(key: string, mark: Mark, on = true, cd = 32) {
    this.put(key, 'lamp', mark);
    const flame = this.at(mark, 0, 0.18);
    if (on && !this.s.lightsOut) {
      this.put(key + 'wick', 'flame', flame);
      this.light(key + 'fire', flame, cd, 5);
    }
  }
}
