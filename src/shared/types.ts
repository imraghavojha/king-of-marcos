import type { ANIMS, CHARACTERS, SURFACES, TIERS, UNITS, VEHICLES, WEAPONS, WEATHERS } from './constants.ts';

export type Vec3 = [x: number, y: number, z: number];
export type Quat = [x: number, y: number, z: number, w: number];

export type CharacterId = (typeof CHARACTERS)[number];
export type TierName = (typeof TIERS)[number];
export type UnitId = (typeof UNITS)[number];
export type AnimId = (typeof ANIMS)[number];
export type WeaponId = (typeof WEAPONS)[number];
export type VehicleId = (typeof VEHICLES)[number];
export type SurfaceId = (typeof SURFACES)[number];
export type WeatherId = (typeof WEATHERS)[number];

export type PlayerId = number;
export type EntityId = number;

/** Bits for InputFrame.buttons. */
export const Button = {
  fire: 1 << 0, aim: 1 << 1, jump: 1 << 2, sprint: 1 << 3, crouch: 1 << 4, reload: 1 << 5,
  melee: 1 << 6, use: 1 << 7, throwItem: 1 << 8, swapShoulder: 1 << 9, dive: 1 << 10,
  /** Held down: he walks, whatever goes on around him. */
  walk: 1 << 11, bag: 1 << 12, prevPocket: 1 << 13, nextPocket: 1 << 14,
} as const;

export interface InputFrame {
  seq: number;
  /** Camera-relative movement, each -1..1. */
  moveX: number;
  moveY: number;
  yaw: number;
  pitch: number;
  buttons: number;
  weaponSlot: number;
}

/** drag: he has a friend or a wounded man by the collar. free: cuts somebody loose. jam: sticks something on a pedal. */
export type UseAction = 'take' | 'help' | 'carry' | 'drive' | 'work' | 'drag' | 'free' | 'jam' | 'drop' | 'pull';
/** Something the use key can mean, and which one: the index of a prop, of a pickup or of one of the people, the id of a car, a player or a soldier. */
export type Thing = [kind: 'prop' | 'pickup' | 'person' | 'player' | 'car' | 'engine', id: number];
export interface PlayerState {
  /** Current action on the use key, null when there is none. Decided in src/sim/offers.ts and nowhere else. */
  use?: UseAction | null;
  /** The thing it is about. Absent: about himself. The prompt stands there. */
  on?: Thing;
  /** The key wants to be held for it, and how far it has got, 0 to 1. */
  holds?: boolean;
  done?: number;
  /** He has just tried the key at something nobody can use, and why. */
  no?: 'locked' | 'wreck' | 'full' | 'dead' | 'empty' | 'well' | 'far';
  /** What he could use a few steps on. */
  around?: Thing[];
  /** The next door, corner or stair on his way to the target, and how many metres are left. Metres alone: he can go straight at the target. */
  way?: Vec3; far?: number;
  /** On the ground: how much of his time is left, 1 to 0. */
  bleeds?: number;
  /** Local parked obstacles for replay when only player inputs are predicted. */
  parked?: Pick<VehicleState,'kind'|'position'|'rotation'>[];
  swimming?: boolean;
  deck?: number;
  carrying?: string;
  /** The player id or person he is dragging along backwards. Pistol only, and slow. */
  dragging?: PlayerId | string;
  /** More than one has hold of the heavy thing named in `dragging`, and it goes faster. */
  hands?: number;
  /** The friend who is dragging him. He moves with his `velocity`, not with his own keys. */
  draggedBy?: PlayerId;
  /** Knocked off his feet. Counts down to 0, on every machine alike. */
  floored?: number;
  /** The hookman who has him on the rope, and since which tick. After 180 he is in their line. He turns, but the rope moves him. */
  hooked?: EntityId;
  hookedAt?: number;
  /** What a big moment asks of him now. value: breath left, or how loose he has got. danger: how close he is to losing. 0 to 1. */
  play?: { kind: 'chase' | 'hide' | 'hold' | 'carried' | 'ring' | 'burden'; value: number; danger: number };
  /** Weapons are down and his hand is moving to his. 0 to 1, and at 1 it is drawn. */
  reaching?: number;
  /** One thing off the street. The throwing key throws it before any grenade. */
  pack?: import('./pockets.ts').Pack;
  holding?: import('./toss.ts').Junk;
  /** The throwing key is down and his arm is back. He throws when it is let go. */
  arming?: boolean;
  /**
   * How tightly bodies press on him, two bits for each of eight directions, the first toward +z, then towards +x.
   * 0 free, 1 pushes past one man, 2 hardly moves, 3 cannot. Obeyed by stepMovement on both sides.
   */
  crush?: number;
  /** A crowd takes him along, x and z in metres per second, in eighths. Obeyed by stepMovement on both sides. */
  swept?: [number, number];
  /** Hanging, climbing, sliding, swept away, held by a hand. Absent on his own feet. See stunts.ts. */
  stunt?: import('./stunts.ts').Stunt;
  /** Missions with moving ground only: the simulation's own tick this state belongs to. Not the tick of a room, which never goes back. */
  clock?: number;
  netTicks?: number;
  blindTicks?: number;
  markedTicks?: number;
  motion?: import('./movement.ts').Motion;
  id: PlayerId;
  character: CharacterId;
  position: Vec3;
  velocity: Vec3;
  yaw: number;
  pitch: number;
  stance: 'stand' | 'crouch' | 'slide' | 'air' | 'mantle' | 'dive' | 'downed' | 'driving' | 'dead';
  health: number;
  weapon: WeaponId;
  /** A quiet scene: he walks unless he sprints. Set by the host, obeyed by stepMovement on both sides. */
  stroll?: boolean;
  /** Empty hands. `weapon` means nothing while this is set. */
  unarmed?: boolean;
  ammo: number;
  reserve: number;
  reloading: boolean;
  aiming: boolean;
  vehicle: EntityId | null;
  /** He walks round a vehicle to its door, see boards.ts. */
  boards?: import('./boards.ts').Boards;
  /** He jumps out of a car at speed: the door is open, and in a moment he is out, see getsOut() in sim/vehicles.ts. */
  leaves?: boolean;
  /** He walks up to what he has hold of: where it is, x and z. With a 1 one press was enough, and he goes without the key. See nears.ts. */
  nears?: [number, number, 1?];
  /** Online, his line is stuck: so many ticks he should have moved on already. His friends show him that much further. */
  behind?: number;
  /** Last input the sim has applied, for client prediction. */
  ackSeq: number;
}

/** Structure of arrays. Only the first `count` entries are valid. */
export interface SoldierView {
  /** 0 normal, 1 sit, 2 eat, 3 guard, 4 work, 5 talk, 6 spectate, 7 flee, 8 on patrol, with his ordinary walk. */
  pose?: Uint8Array;
  /** Water state 1 swimming, 2 submerged, 3 sinking, 4 on deck. */
  water?: Uint8Array;
  /** Remaining shield quadrants (low left, low right, high left, high right). */
  shield?: Uint8Array;
  /** 1 trebuchet, 2 ballista, 3 ram, 4 siege tower, 5 mantlet. */
  engine?: Uint8Array;
  count: number;
  id: Uint16Array;
  unit: Uint8Array;
  anim: Uint8Array;
  /** 0..1 through the current animation. */
  phase: Float32Array;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  yaw: Float32Array;
  /** Seed that picks helmet, armor, cloth, heraldry, weapon, build and dirt. */
  look: Uint16Array;
  /** Bit 0 shield, bit 1 helmet, bit 2 on fire, bit 3 mounted. */
  flags: Uint8Array;
}

export interface VehicleState {
  /** So many steps until whoever got in at the wheel sits: until then his hands do nothing. */
  settles?: number;
  /** As for players: the tick this state belongs to, only where the ground moves. */
  clock?: number;
  /** The piece of the course whose body it is now, by position in the course. Nobody can drive it, and `rotation` is its whole attitude. */
  held?: number;
  driveSpeed?: number;
  /** As for players: its driver's line is stuck, and it should be so many ticks further on. */
  behind?: number;
  slip?: number;
  /** After a tug at the handbrake: for so many steps its tail still slides. Only a player's own hand sets it, see vehicle.ts. */
  slide?: number;
  /** 1 while the handbrake holds its rear wheels and it still moves. Only for the picture and the sound. */
  hand?: number;
  /** What a car with tyres remembers besides, as whole numbers in the order of FIELDS in car-grid.ts. Only there while car.ts moves it. */
  chassis?: number[];
  throttleLocked?: boolean;
  /** A dirt bike lies on its side: nobody held it when it went over. Whoever gets on picks it up. */
  fell?: boolean;
  /** Nobody drives, a brick lies on the pedal. Until this tick at the latest. It moves off 240 ticks before that. */
  runaway?: number;
  id: EntityId;
  kind: VehicleId;
  position: Vec3;
  rotation: Quat;
  velocity: Vec3;
  steer: number;
  wheelSpin: number;
  health: number;
  occupants: PlayerId[];
}

export interface Snapshot {
  heroSets?: import('./city.ts').HeroSets;
  /** Absolute state for every changed parked row. Omitted rows use their original placement. */
  parked?: import('./parked.ts').ParkedChange[];
  weaponsLowered?: boolean;
  people?: {id:string;kind:'neighbour'|'prisoner'|'student'|'wounded';position:Vec3;mode:'wait'|'follow'|'hide'|'carry'|'drag';player?:number;hideAt?:Vec3;
    /** Of somebody wounded. 0: passed out, cannot be moved until somebody holds use beside him. */
    health?:number;
    /** The player he holds by the wrist. */
    grip?:number;
    /** Hangs from this edge of the course and needs a hand. */
    hang?:string;
    /** Metres a second at which he falls: the floor he stood on is gone. */
    falls?:number;
    /** A car or a horse has knocked him down: ticks until he stands again, and which way he looks, radians: against the way he flies. */
    down?:number;toward?:number}[];
  /** Which big pieces have begun to move, and what is shut. Where they are follows from course.ts. */
  course?: import('./course.ts').CourseState;
  ladders?: number[];
  /** Trees and posts that lie: number (see shared/trunks.ts) and direction in hundredths of a radian, 0 is +z. The picture shows exactly these. */
  felled?: number[];
  /** Things of the stage that a car has knocked over, see tipped() in stage-set.ts. */
  tipped?: number[];
  /** `on`: the vehicle in whose bed it stands. */
  /** `shut`: on a car that people have to stand behind and push. Bullets do nothing to it. */
  tanks?: {position:Vec3;velocity:Vec3;on?:EntityId;shut?:true}[];
  /** Soldiers with a wound that lasts, or who have given up. Bits of `what` in src/sim/BODY.md. */
  maimed?: { id: number; what: number }[];
  /** Telephones that are ringing. Each bursts at tick `until`. */
  phones?: { id: number; position: Vec3; until: number; owner?: PlayerId }[];
  flood?: {startZ:number;endZ:number;frontZ:number;drawdown:number;crest:number};
  duel?: { soldier: number; player: number; center: Vec3; radius: number; accepted: boolean } | null;
  props?: { id: string; position: Vec3; active: boolean }[];
  bossPhase?: string;
  smoke?: { soldier: number; position: Vec3; radius: number; ticks: number }[];
  birds?: { soldier: number; position: Vec3; target: number; ticks: number }[];
  lightsOut?: number;
  weather?: WeatherId;
  hour?: number;
  /** `owner`: a player dropped it as he went down. Only the host needs to know, it does not go over the network. */
  pickups?: { position: Vec3; reward: WeaponId | "heal" | "repair" | "ammo" | import('./toss.ts').Junk; owner?: PlayerId; /** Who has had his share of it, where little lies about. */ had?: PlayerId[]; /** Host only. A finite find on a fallen carrier. */ loose?: number; hint?: string }[];
  fires?: { position: Vec3; radius: number; ticks: number }[];
  /** Every signal the mission has given, and at which tick last. Whoever joins late can see from it what has happened. */
  told?: { id: string; at: number }[];
  /** Rooms only: the film that somebody in this room is watching now, and the tick at which it began. Whoever comes in meanwhile joins it there. */
  film?: { id: string; at: number };
  tick: number;
  players: PlayerState[];
  soldiers: SoldierView;
  vehicles: VehicleState[];
  objective: { id: string; target: Vec3 | null; progress: number; startTick?: number;
    /** Missions made of acts. id is then the act, target the beacon, and only goal is meant to be read. */
    act?: number; goal?: string } | null;
}

/** What happened to a body: the contract is src/sim/BODY.md. `who` is a soldier, or a player when `player` is set. */
export type BodyEvent = {
  type: 'body'; who: number; player?: true;
  what: 'stagger' | 'shove' | 'fall' | 'limp' | 'kneel' | 'drop' | 'yield' | 'dead' | 'up';
  part?: 'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR';
  /** Metres per second, world axes, at the moment of contact. */
  push: Vec3;
  /** For how long he is not his own master, and how far the simulation moves him meanwhile. */
  ticks: number; metres: number;
  /** Where he was touched. */
  at?: Vec3;
  cause?: 'bullet' | 'blast' | 'vehicle' | 'hands' | 'body' | 'kerb' | 'floor';
  /** The soldier who ran, fell or was thrown into him. */
  by?: number;
};
export type SimEvent =
  | BodyEvent
  | { type:'collapseWarning'; building:number; panels:number[]; position:Vec3; ticks:number; seed:number }
  | { type:'rangedWarning'; soldier:number; player:number; unit:UnitId; position:Vec3; ticks:number }
  | { type: 'shot'; shooter: PlayerId; weapon: WeaponId; origin: Vec3; direction: Vec3; seed: number }
  | { type: 'impact'; position: Vec3; normal: Vec3; surface: SurfaceId; energy: number; seed: number }
  | { type: 'soldierHit'; soldier: number; position: Vec3; impulse: Vec3; part: 'head' | 'torso' | 'arm' | 'leg'; armor: 'none' | 'deflect' | 'pierce' }
  | { type: 'soldierDeath'; soldier: number; unit: UnitId; look: number; position: Vec3; yaw: number; impulse: Vec3; cause: 'bullet' | 'blast' | 'vehicle' | 'melee' | 'fall' | 'fire' | 'crush' }
  | { type: 'projectile'; kind: 'arrow' | 'bolt' | 'firePot' | 'boulder' | 'grenade' | 'rocket' | import('./toss.ts').Junk; id: number; origin: Vec3; velocity: Vec3 }
  | { type: 'explosion'; position: Vec3; radius: number; kind: 'grenade' | 'dynamite' | 'propane' | 'firework' | 'firePot' | 'boulder'; seed: number }
  | { type: 'panelBreak'; building: number; panel: number; impulse: Vec3; point: Vec3; seed: number }
  | { type: 'collapse'; building: number; panels: number[]; seed: number }
  | { type: 'playerHurt'; player: PlayerId; from: Vec3; amount: number }
  | { type: 'playerDowned'; player: PlayerId }
  | { type: 'playerRevived'; player: PlayerId; by: PlayerId | null }
  | { type: 'pickup'; player: PlayerId; weapon: WeaponId }
  /** The host has put another of his guns into his hands, because the one he had is empty. */
  | { type: 'swap'; player: PlayerId; weapon: WeaponId }
  | { type: 'supply'; player: PlayerId; reward: 'heal' | 'ammo' | 'repair'; amount: number; weapon?: WeaponId }
  /** Boot meets man. `edge`: something to fall down is close, so he flies further. */
  | { type: 'kick'; player: PlayerId; soldier: number; position: Vec3; direction: Vec3; push: number; edge: boolean }
  /** What becomes of him and of those he hits. `by` is the man the boot met. */
  | { type: 'tumble'; soldier: number; what: 'struck' | 'through' | 'over' | 'landed'; position: Vec3; velocity: Vec3; by: number }
  /** Somebody is dragged out, a player by id or a wounded person by name. */
  | { type: 'drag'; player: PlayerId; who: PlayerId | string; on: boolean }
  /** Somebody hit the fire pot, lamp or charge a man was about to use. The explosion comes as its own event. */
  | { type: 'chargeShot'; soldier: number; unit: UnitId; position: Vec3; by: PlayerId }
  /** Struck down with somebody on his shoulders. `from`: where the blow came from. */
  | { type: 'felled'; player: PlayerId; from: Vec3; who: string }
  /** Somebody wounded passes out, or comes round. */
  | { type: 'faint'; who: string; position: Vec3; on: boolean }
  /** One press at a thing of the mission, and it is done: where his hand goes. */
  | { type: 'touch'; player: PlayerId; prop: number; at: Vec3 }
  /** Something off the street goes into the free hand. */
  | { type: 'pocket'; player: PlayerId; what: import('./toss.ts').Junk }
  /** A thrown bottle or brick arrives. `reach`: how far it is heard. `soldier`: the man it hit, who now sees stars. */
  | { type: 'clatter'; kind: 'bottle' | 'brick'; position: Vec3; reach: number; soldier?: number }
  /** A thrown telephone lies there and rings for so many ticks. The explosion comes as its own event. */
  | { type: 'ring'; id: number; position: Vec3; ticks: number; reach: number }
  /** The hook holds, and he is dragged off. In so many ticks he is in their line. Without `hook` it was only a short pull. */
  | { type: 'hook'; player: PlayerId; soldier: number; position: Vec3; ticks: number }
  /** And how it ends. hit: somebody struck the hookman. cut: the rope. freed: a friend's hand. torn: by himself. over: anything else. */
  | { type: 'unhook'; player: PlayerId; soldier: number; how: 'hit' | 'cut' | 'freed' | 'torn' | 'over'; position: Vec3; by?: PlayerId }
  /** Alone, he tears at it. So many more in time and he is off. */
  | { type: 'tug'; player: PlayerId; left: number }
  /** A brick on the pedal. The engine howls for so many ticks, then it drives off by itself. */
  | { type: 'jam'; player: PlayerId; vehicle: EntityId; position: Vec3; ticks: number }
  /** Somebody begins to hang, climb, slide, be swept off, held or lifted. */
  | { type: 'stunt'; player: PlayerId; kind: import('./stunts.ts').StuntKind; position: Vec3 }
  /** Somebody who would have missed a big moment has been put where it happens. */
  | { type: 'brought'; player: PlayerId; yaw: number }
  /** Panels that a mission has taken away or put up by hand. Only for whoever walks against them: nothing is seen or heard of it. */
  | { type: 'walls'; building: number; gone: number[]; back: number[] }
  /** He is somewhere else from one tick to the next, and nobody said why. The game notices that by itself. A blink hides it. */
  | { type: 'moved'; player: PlayerId }
  /** A big piece of the course does something. energy 0 to 1. After `break` it is gone. */
  | { type: 'heave'; piece: string; what: import('./course.ts').Cue['what']; position: Vec3; energy: number; seed: number; dust?: number }
  /** A gas tank stands in the bed of a pickup. */
  | { type: 'loaded'; vehicle: EntityId; position: Vec3 }
  /** The driverless car has hit something it cannot go through. With tanks in the bed the explosion comes as its own event. */
  | { type: 'crash'; vehicle: EntityId; position: Vec3; speed: number; load: number }
  /** Somebody who suspects nothing hears it, and turns after so many ticks. `goes`: he is the one who walks over. */
  | { type: 'heard'; soldier: number; position: Vec3; goes: boolean; ticks: number }
  /** must: whoever hears it cannot go on without it, see client/core/turns.ts. by: the soldiers who could have said it, the likeliest first, see sim/voices.ts. */
  | { type: 'line'; speaker: string; id: string; must?: boolean; by?: number[] }
  | { type: 'mission'; id: string; phase: string; at?: Vec3 };

export interface Hit {
  point: Vec3;
  normal: Vec3;
  distance: number;
  surface: SurfaceId;
  building: number;
  panel: number;
}

export interface SessionConfig {
  mission: string;
  /** Regular if left out. */
  difficulty?: 'easy' | 'regular' | 'hard';
  /** What earlier missions decided. Missions play without it. */
  campaign?: import('../../content/missions/campaign.ts').Campaign;
  seed: number;
  /** habits: what the army remembers of him from the missions before. See habits.ts. */
  players: { id: PlayerId; character: CharacterId; name: string; habits?: readonly number[] }[];
}

/** The client's only link to the simulation, whether it runs in a worker or on a server. */
export interface Transport {
  readonly playerId: PlayerId;
  readonly latencyMs: number;
  /** Rooms only: this page watches the film of the snapshot, or no longer. */
  watches?(on: boolean): void;
  send(input: InputFrame): void;
  onSnapshot(listener: (snapshot: Snapshot) => void): void;
  onEvents(listener: (events: SimEvent[]) => void): void;
  close(): void;
}
