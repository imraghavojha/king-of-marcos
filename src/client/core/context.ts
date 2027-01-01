import type { Culprit, Down } from './fallen.ts';
import type * as THREE from 'three/webgpu';
import type { Hit, PlayerState, SimEvent, Snapshot, TierName, Transport, Vec3, WeatherId } from '../../shared/types.ts';
import type { Level } from './level.ts';

export interface Environment {
  weather: WeatherId;
  /** Local solar time in hours, 0 to 24. */
  hour: number;
  /** Day of year, for sun height. Dec 29 is 363. */
  day: number;
  /** 0 dry to 1 soaked. */
  wetness: number;
  /** 0 bare to 1 covered. */
  snow: number;
  wind: Vec3;
}

export interface AssetStore {
  /** Optional files generated only for installed builds. */
  has?(path: string): boolean;
  /** On the first visit only, wait for play before reading optional detail. */
  afterStart?: Promise<void>;
  /** Resolves once every file in the pack is on this machine. */
  ensure(pack: string, onProgress?: (done: number, total: number) => void): Promise<void>;
  buffer(path: string): Promise<ArrayBuffer>;
  json<T>(path: string): Promise<T>;
}

export interface WorldQuery {
  groundHeight(x: number, z: number): number;
  /** Highest support below a piece, using the local collision grid when available. `bare`: only ground and buildings, nothing that moves. */
  floorBelow?(x: number, z: number, maxY: number, bare?: boolean): number;
  /** Speed of the floor under these feet, m/s, when it is one that moves: the bed of a truck in the course, the side of a house that goes over. Null: it stands still. The array is used again. */
  drives?(x: number, y: number, z: number): ArrayLike<number> | null;
  raycast(origin: Vec3, direction: Vec3, maxDistance: number): Hit | null;
  /** How far to the bark of the first tree or post on a line, at most `maxDistance`. raycast() goes past them, because the lens does. */
  bark?(origin: Vec3, direction: Vec3, maxDistance: number): number;
}

/** This machine's own player, predicted ahead of the snapshot. Draw this one from here, everyone else from the snapshot. */
export interface LocalPlayer {
  /** The lens is that of core/arm.ts: it stands beside his head where there is no room, and people between the two let it look through. */
  atHim?: boolean; /** How far he himself has gone from the picture, 0 to 1, for whoever measures. */ gone?: number;
  state: PlayerState;
  /** 0..1 between his own last two steps. Online they do not fall together with the snapshots, and `alpha` below belongs to those. Missing: they do. */
  phase?: number;
  /** Smoothed foot position for this frame. */
  position: Vec3;
  /** Where the camera looks. */
  yaw: number;
  pitch: number;
  /** The point under the crosshair. Guns and arms aim here. */
  aim: Vec3;
  /** 0 at the hip, 1 fully aimed. */
  zoom: number;
  shoulder: 1 | -1;
  /** Metres of water above the lens, less than nothing in the air. -Infinity in a mission without `under`. For the light, the haze and the sound under water. */
  depth: number;
  /** Hips and head as they were drawn last, seen from his feet, and whether he is thrown, lies or gets up. The players write it, the lens follows it. */
  down?: Down;
  /** The car or the horse that hit him, from the first touch until half a second after he is up: it stays in the picture, see near.ts. */
  hit?: Culprit | null;
  /** Where he would stand if his chest were where the lens looks: for whatever goes away because it hides him. His place, and while he lies something lower and at his hips. */
  seen: Vec3;
  /** Where somebody would stand who hides what comes down on them all, see core/strikes.ts. Most of the time there is none. */
  blow?: Vec3[];
  /** Metres from the lens to it, 0 without one. */
  blowFar?: number;
  shake(amount: number): void;
  /** What the mouse has turned since this picture was worked out, in radians. For a renderer that draws it a refresh later. */
  turned?(): readonly [yaw: number, pitch: number];
}

/** A short scene with its own camera, run by stage/film. The simulation never knows about it. */
export interface FilmControl {
  /** The scene has the picture and this player's input is neutral. */
  readonly holds: boolean;
  /** Also true while the camera is on its way back to the player, who can already move. */
  readonly active: boolean;
  /** The name of the mission stands in the lower corner, where the goal stands otherwise. */
  readonly names?: boolean;
  /** Where the player must be looking when the picture comes back. */
  readonly facing: readonly [yaw: number, pitch: number] | null;
  /** Ends it at once, wherever it is. */
  stop?(ctx: ClientContext): void;
  /** Runs right after the chase camera has placed `ctx.camera`, and may move it. */
  camera(dt: number, ctx: ClientContext): void;
  /** How fast people walk when nothing is wrong, as a share of the stick. 1 outside quiet scenes. Sprinting ignores it. */
  readonly pace: number;
  /** Runs after a player's pose is worked out and before it is drawn. True: a scene has taken the body over. */
  body(id: number, animator: import('../characters/players/animator.ts').Animator, rig: import('../characters/players/skeleton.ts').Rig, group: THREE.Group): boolean;
}

export interface ClientContext {
  usingPad?: boolean;
  renderer: THREE.WebGPURenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  tier: TierName;
  environment: Environment;
  assets: AssetStore;
  transport: Transport;
  ui: HTMLElement;
  /** Set by the world module during init. Flat ground until then. */
  world: WorldQuery;
  /** Set by the render module to take over drawing. */
  draw: (() => void) | null;
  /** Newest snapshot, and the one before it for interpolation. */
  snapshot: Snapshot | null;
  previous: Snapshot | null;
  /** 0..1 between previous and snapshot at this frame. */
  alpha: number;
  params: URLSearchParams;
  /** A film that waits for the same first view as the title card. */
  preroll?: boolean;
  /** Null in test pages opened with ?only= and without &play. The camera is free there. */
  local: LocalPlayer | null;
  level: Level | null;
  /** Set by the stage module. */
  film?: FilmControl;
}

export interface ClientModule {
  name: string;
  init(ctx: ClientContext): Promise<void> | void;
  /** False while things near the start of the mission are still loading. The title card stays up until every module agrees. */
  readonly settled?: boolean | ((ctx: ClientContext) => boolean);
  /** Runs every frame in the order modules are listed in core/modules.ts. */
  update?(dt: number, ctx: ClientContext): void;
  /** The original batch retains shot and impact ordering. Shown omits
   * shots whose muzzle is still coming up. */
  events?(events: SimEvent[], ctx: ClientContext, shown?: SimEvent[]): void;
  /** Presentation only. These shots were already in the original batch. */
  fired?(shots: Extract<SimEvent,{type:'shot'}>[], ctx: ClientContext): void;
  /** Back to a checkpoint or into a running mission. Every wall stands except the panels listed by building id. Drop bodies, debris and marks. */
  reset?(broken: Record<number, number[]>, ctx: ClientContext): void;
  resize?(width: number, height: number, ctx: ClientContext): void;
}

/** The two ends of the interval used to draw players, vehicles and the army. */
export function receiveSnapshot(ctx: Pick<ClientContext, 'snapshot' | 'previous'>, snapshot: Snapshot, rewound: boolean): void {
  ctx.previous = rewound ? snapshot : ctx.snapshot ?? snapshot;
  ctx.snapshot = snapshot;
}
