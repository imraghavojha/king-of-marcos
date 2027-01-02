import type { Boss, Contingent } from '../shared/look.ts';
import type { Vec3, UnitId, VehicleId, WeatherId, WeaponId, PlayerState } from '../shared/types.ts';

export type Engine = 'trebuchet' | 'ballista' | 'ram' | 'siegeTower' | 'mantlet';
export interface Area {
  center: Vec3;
  radius: number;
  /** Half the height range around center y. Omitted: every storey. */
  height?: number;
  /** Outline as [x, z] corners. Center and radius must then enclose it. Use polygon() from region.ts. */
  points?: readonly (readonly [number, number])[];
}
export type { Contingent } from '../shared/look.ts';
export interface Encounter {
  id: string;
  contingent: Contingent;
  units: UnitId[];
  /** They fight by this plan. See BANDS.md. */
  plan?: string;
  /** What they may be sent for. Default: whatever they can do. */
  goals?: import('./choice.ts').Goal[];
}
export interface Director {
  entries: (Vec3 | string)[];
  combinations?: Encounter[];
  quiet?: [number, number];
  limit?: number;
  waves?: number;
  initialDelay?: number;
}
export interface Prop {
  id: string;
  at: Vec3 | string;
  via: 'use' | 'shot' | 'vehicle';
  radius?: number;
  phase?: string;
  bossIn?: string;
  repeat?: boolean;
  /** One for each of them: the counter that says who has his, with the number of the player after it ('plank/'). To him it is not offered again. */
  each?: string;
  /** Seconds of holding use, by anybody. Letting go keeps the progress. Acts only. */
  work?: number;
  /** Two to four words beside the key: what it does here. Shown like every prompt, for three seconds. */
  says?: string;
  /** Too heavy to lift. Whoever holds use pulls it along, slowly, and two almost twice as fast. `actions` run when it is there. */
  heavy?: { to: Vec3 | string; /** Metres. Default 2. */ within?: number };
  /** Open while somebody holds use, and `lasts` seconds longer (4). After `wedge` seconds of holding (8) it stays open and `actions` run. Acts only. */
  hold?: { open: Action[]; shut: Action[]; lasts?: number; wedge?: number };
  actions: Action[];
}
export interface BossPhase {
  id: string;
  enter?: Action[];
  blocked?: Action[];
  finish?: Action[];
}
export type TrucePose = 'sit' | 'eat' | 'guard' | 'work' | 'talk' | 'spectate' | 'flee' | 'patrol';
export type Posture = 'lowered' | 'aim' | 'fire' | 'melee' | 'reload';
export type BossRole = 'mounted' | 'foot';
export type PersonKind = 'neighbour' | 'prisoner' | 'student' | 'wounded';
export interface Spawn {
  pose?: TrucePose;
  role?: BossRole;
  deck?: string;
  diver?: boolean;
  submerged?: boolean;
  /** The height of `at` is given: he stands on something the world does not know, or a script carries him. */
  held?: boolean;
  boss?: Boss;
  contingent?: Contingent;
  unit: UnitId | Engine;
  at: Vec3 | string;
  count?: number;
  yaw?: number;
  fixed?: boolean;
  /** The mission has made sure that nobody sees him come (hidden() in director.ts): he starts just there. Else he starts behind the next corner, and from a gantry or a roof that is the street. */
  stays?: boolean;
  passive?: boolean;
  group?: string;
  /** Acts, for men with a pose: all of them join in when one is hurt, or also when they see or hear a player. */
  wakes?: 'hurt' | 'seen';
}
export type Action =
  | { heroSets: import('../shared/city.ts').HeroSets }
  /** Moving ground, see shared/course.ts. start: it begins to move, 0.4 s later or after `in` seconds. */
  /** `done`: it happened long ago and lies where it ends up, without noise, dust or a blow. For whoever begins at a later act. */
  | { piece: string; do: 'start' | 'then' | 'remove' | 'done'; in?: number }
  /** A piece with a hinge, wide open or shut. */
  | { piece: string; do: 'open' | 'shut' }
  /** Pulls the view of everybody gently towards something. null ends it. */
  | { gaze: import('../shared/course.ts').Gaze | null }
  /** An edge or line can be used from now on, or no longer. */
  | { course: string; open: boolean }
  /** Water, a crowd or a blast carries off everybody, or those within `radius` (8 m) of `near`, along a line of kind sweep. */
  | { sweep: string; near?: Vec3 | string; radius?: number }
  /**
   * Something strikes. Either a push in metres per second, in the world, for everybody within `radius` (3 m) of `near` in the same tick; with `fades` less of it further
   * out, with `stands` he keeps his feet and reels (a shoulder in passing: 1 to 3). If the floor shakes, `lasts` gives the minimum seconds of reeling. Or the piece that comes at them: whoever it meets in the next `lasts` seconds (1) gets his speed from its own and its weight. Everything after that is his own fall, bodies.ts.
   * `still`: so many seconds longer he lies before he gets up, unless his player wants to go on. With the push [0, 0, 0] he lets himself fall where he stands.
   * `now`: in the very next tick instead of 0.4 seconds from now, for a blade or a ring whose sweep has him already. A friend far away sees it on his own screen as late as his line is slow; whoever can say it ahead leaves it out.
   */
  | { throw: Vec3 | string; near?: Vec3 | string; radius?: number; fades?: true; stands?: true; still?: number; player?: number; now?: true; lasts?: number; in?: number }
  /** A stream of the course begins or ends, 0.4 s later or after `in` seconds. lasts: it ends by itself. speed: so many times as fast. */
  | { stream: string; do: 'start' | 'stop'; in?: number; lasts?: number; speed?: number }
  /** Somebody of the story hangs from an edge until a player holds use beside it. */
  | { person: string; hang: string }
  /**
   * Something comes down that is no piece of the course: water, a stone, a wall. It strikes `at` in so many seconds, and everybody knows it like the fall of a
   * piece (shared/blow.ts). `out`: where it is now, default 12 m above. wave: it runs out from `at`, so far and so fast. Pieces say it by themselves.
   */
  | { blow: Vec3 | string; in: number; radius: number; force: number; out?: Vec3; kind?: import('../shared/blow.ts').Blow['kind']; far?: number; speed?: number }
  | { weaponsLowered: boolean; allowRaise?: boolean }
  | { throttle: string; enabled: boolean }
  | { patrol: string; route: (Vec3 | string)[]; speed?: number }
  /** Something is about to break, breaks, or it is time to hold on: what soldiers near it do, see dread.ts. */
  | import('./dread.ts').Dread
  | { turnBoss: Boss; toward: Vec3 | string; charge?: boolean }
  | { moveProp: string; at: Vec3 | string }
  | { target: Vec3 | string | null }
  | { retire: number }
  /** join: up and into the fight. resume (acts): back to what the population was doing before. */
  | { group: string; pose: TrucePose | 'join' | 'resume' }
  | { boss: Boss; role: BossRole; at?: Vec3 | string }
  | { ladder: string | number; state: 'disable' | 'topple' | 'enable' }
  /** `unseen`: if a player would see him appear at `at`, he begins at the nearest place where nobody does, from which he can walk there. */
  | { person: string; kind: PersonKind; at: Vec3 | string; hideAt?: Vec3 | string; unseen?: true }
  | { person: string; mode: 'follow' | 'hide' | 'wait' | 'carry' | 'drop'; player?: number }
  /** Sends somebody to a place on foot, however far, by a real way. He waits there. Acts only. */
  | { person: string; to: Vec3 | string; pace?: 'walk' | 'run' }
  | { divers: string; submerged: boolean }
  | { flood: Partial<import('../shared/height.ts').Flood> }
  | { advanceBoss: true }
  | { setProp: string; active: boolean }
  | { director: boolean | 'no waves' }
  /** Acts: how people move when they do not sprint. */
  | { pace: 'walk' | 'run' }
  | { spawn: Spawn }
  | { vehicle: VehicleId; at: Vec3 | string; yaw?: number; tag?: string; parked?: { held?: number; health?: number } }
  | { weather: WeatherId; hour?: number }
  /** must: he cannot go on without it. It waits for its turn instead of being dropped (client/core/turns.ts). For questions he answers, and where he has to be. */
  | { line: string; speaker: string; must?: boolean }
  /** `alone`: what leans on them stands on by itself, like the next piece of a parapet. */
  | { collapse: number; panels?: number[]; alone?: true }
  | { blast: Vec3 | string; radius: number; kind?: import('./state.ts').Blast; damage?: number }
  | { reward: WeaponId | 'heal' | 'repair' | 'ammo' | import('../shared/toss.ts').Junk; at: Vec3 | string; hint?: string }
  /**
   * What the key gives at a thing goes to whoever pressed it: he drinks and feels better, he takes the cartridges and has them. Nothing appears beside the
   * thing. `by`: the prop. Only who has no room for cartridges finds them lying at `at`.
   */
  | { give: 'heal' | 'ammo'; by: string; at: Vec3 | string }
  | { alert: boolean }
  | { signal: string }
  /** Acts: a group that arrives out of sight, from the direction of a place. The horn sounds first. */
  /**
   * A whole group in poses moves as one. Without `press` it runs along the way and takes players with it, and whoever
   * reaches the end unseen is gone. With `press` it pushes slowly, body against body, as in a breach. `way: null` ends it.
   */
  | { herd: string; way: (Vec3 | string)[] | null; press?: boolean; pace?: number; width?: number }
  /** `quick`: they start no farther from there than so many metres, if there is a place out of sight. Else they may come from ninety metres away. */
  | { send: UnitId[]; from: Vec3 | string; contingent?: Contingent; group?: string; horn?: boolean; plan?: string; atDoor?: boolean; quick?: number }
  /** The men of a group fight by a plan from now on. See BANDS.md. */
  | { band: string; plan: string; goal?: string; about?: import('./bands.ts').About; clumsy?: number }
  /** The director sends this one now. It comes unseen, and he counts it like his own. */
  | { encounter: { band: string; goal?: import('./choice.ts').Goal; from?: Vec3 | string } }
  /** For any group. `apart`: four metres between them. `lookUp`: so many watch roofs and windows. */
  | { cars: 'soft' | 'solid' }
  | { orders: string; apart?: boolean; lookUp?: number }
  | { checkpoint: true }
  | { goto: string };
export interface Trigger {
  posture?: Posture;
  melee?: boolean;
  after?: number;
  enter?: string;
  noise?: number;
  kills?: number;
  bossBelow?: number;
  phase?: string;
  used?: string;
  cleared?: string;
  actions: Action[];
}
export interface MissionContext {
  readonly counters: Record<string, number>;
  readonly projectiles: readonly import('./state.ts').Projectile[];
  vehicle(tag: string): import('./state.ts').Car | undefined;
  prop(id: string): NonNullable<import('../shared/types.ts').Snapshot['props']>[number] | undefined;
  retire(soldier: number, now?: boolean): boolean;
  posture(player: number): Posture;
  melee(player?: number): boolean;
  nearest(at: string | Vec3): PlayerState | undefined;
  boss(id: Boss): { id: number; health: number; role: BossRole } | undefined;
  /** How strong a habit of the players is, 0 to 1, as far as the army knows. From about 0.5 it is one. For a line, or a boss who has studied them. */
  habit(id: import('../shared/habits.ts').HabitId): number;
  person(id: string): NonNullable<import('../shared/types.ts').Snapshot['people']>[number] | undefined;
  tick: number;
  elapsed: number;
  id: string;
  players: readonly PlayerState[];
  kills: number;
  noise: number;
  bossHealth: number;
  phase: string;
  /** Living men of a group, awake or not. Use this in acts. remaining() leaves out everybody who is posed. */
  alive(group?: string): number;
  /** Somebody in the population has noticed a player during this act. */
  readonly seen: boolean;
  /** 0 calm to 1 overwhelmed, for the player who has it worst. */
  readonly intensity: number;
  /** A living player within this many metres, on the same storey. */
  near(at: string | Vec3, radius: number): PlayerState | undefined;
  /** A living player who looks at a place with a clear line to it. */
  looks(at: string | Vec3, distance: number): PlayerState | undefined;
  /** Somebody whose picture shows this place, feet or head: for whoever comes, goes or is moved while nobody sees it. `looks` is the middle
   * of the picture only, and from the head: people stood there all at once at the edge of it. */
  sees(at: string | Vec3, distance: number): PlayerState | undefined;
  /** Progress of a prop with `work`, 0 to 1. */
  work(prop: string): number;
  used(id: string): boolean;
  /** The player whose hands were on it when it was last used. Undefined if it was not a player. */
  usedBy(id: string): number | undefined;
  /** The big moment of this act: its step, '' before it begins, 'over' at the end. */
  readonly big: string;
  /** Seconds since a piece of the course began to move, 0 before. */
  piece(id: string): number;
  inside(area: string): boolean;
  /** Air left in somebody's lungs, 1 to 0. Always 1 in a mission without `under`. */
  breath(player: number): number;
  remaining(group?: string): number;
  act(action: Action): void;
}
export interface ReadyEarly {
  /** Override the objective area, and optionally wait for jobs or a hook. */
  area?: string;
  after?: number;
  used?: string[];
  when?: (ctx: MissionContext) => boolean;
}
export interface Objective {
  /** On the opening objective only, allow looking around before engagement. */
  holdForInput?: boolean;
  readyEarly?: true | ReadyEarly;
  id: string;
  kind: 'reach' | 'clear' | 'defend' | 'escort' | 'stealth' | 'chase' | 'boss' | 'interact' | 'survive' | 'script';
  area?: string;
  group?: string;
  seconds?: number;
  vehicle?: string;
  noiseLimit?: number;
  timeout?: number;
  failTo?: string;
  next?: string;
  checkpoint?: boolean;
  start?: Action[];
  triggers?: Trigger[];
  finish?: Action[];
  phases?: BossPhase[];
  update?(ctx: MissionContext): void;
}
type Place = Vec3 | string;
/** Men who live in an act's region and do something before they notice anybody. */
export interface Group {
  /** Name for ctx.alive(id) and { group: id, pose: 'join' }. */
  id?: string;
  kind: 'patrol' | 'camp' | 'guard' | 'looters' | 'stragglers' | 'prisoners' | 'horses';
  /** An area to be somewhere in, or an exact point. Omitted: anywhere in the region. */
  at?: Place;
  /** How many such groups. Default 1. */
  groups?: number;
  /** Men in each group: for one player, or a list for one to four players. */
  count?: number | readonly number[];
  units?: UnitId[];
  contingent?: Contingent;
  /** What they do. Each kind has its own default. */
  pose?: TrucePose;
  /** Patrols only. Omitted: a round trip nearby. */
  route?: Place[];
  yaw?: number;
  /** Fights only when hurt, alerted, or told to join. */
  calm?: boolean;
  /** Up on a roof or a wall, where nobody can walk to: exactly `at` this point, side by side across `yaw`. */
  perch?: boolean;
  /** For a group with an `id`: until they notice somebody they warm their hands, quarrel, pray and so on by themselves (pastime.ts).
   * Groups without a name do that anyway. */
  pastime?: boolean;
}
/** Settings for the director. All of them have defaults. */
export interface Pressure {
  /** Most men awake at once for one player. Default 14. */
  limit?: number;
  /** Seconds of rest after a peak. Default [25, 45]. */
  rest?: [number, number];
  /** Groups to draw from. Default: all combinations, the mission's contingent first. */
  mix?: Encounter[];
  /** False: no large crowds. */
  mobs?: boolean;
  /** False: no announced specials. */
  specials?: boolean;
  /** Seconds between small groups. Default [15, 25]. */
  every?: [number, number];
  /** Only these goals. Default all that make sense here. See docs/DIRECTOR.md. */
  goals?: import('./choice.ts').Goal[];
  /** Only these groups, by the id in `mix` or in BANDS of choice.ts. */
  bands?: string[];
  /** What a goal is about, when that isn't obvious: an area, a car by its tag, a person. { burn: 'truck', free: 'marshal' } */
  things?: Partial<Record<import('./choice.ts').Goal, string>>;
  /** False: nothing is noted about how they play here. For a tutorial, or an act that asks for one way of playing. */
  learn?: boolean;
  /** Which habits the army answers here: false for none, or a list. Default all. See answers.ts. */
  answers?: boolean | import('../shared/habits.ts').HabitId[];
  /** The same for this act alone. */
  second?: import('./second.ts').Second;
}
/** A place in the world, an area by name, a point in the metres of a piece that moves, or `u` metres along a line, holding on to it. */
export type Spot = Place | { on: string; at: Vec3 } | { line: string; u?: number };
/** What the players have to do in a step, when nothing collapses. `lost` names the step that follows if it goes wrong. Without it the step begins again. See plays.ts. */
export type Play = { lost?: string } & (
  /** The men of a group are right behind them, all the way, until everybody is at `to`. gap: metres, [2.6, 7]. */
  | { kind: 'chase'; group: string; to: Place; gap?: [near: number, far: number] }
  /** The group searches from place to place, a metre away. Keep still in `place`, out of their sight, and hold use to hold your breath. dark: they only hear. */
  | { kind: 'hide'; group: string; place: Place; path: Place[]; dark?: true }
  /** Keep a door shut: a piece with a `hinge`. Lean against it or hold use. */
  | { kind: 'hold'; door: string; seconds: number; group?: string }
  /** Carried off along a line of kind sweep by the first four of a group. Kick with melee, use or jump, or a friend helps. */
  | { kind: 'carried'; group: string; line: string; who?: 'all' }
  /** A ring of shields that gets smaller, and somebody in it to beat: the group `against`. */
  | { kind: 'ring'; group: string; at: Place; radius: [wide: number, tight: number]; against: string; seconds?: number }
  /** Somebody has to be carried to `to` while a group closes in. */
  | { kind: 'burden'; group: string; person: string; to: Place }
);
/** One step of a big moment: warning, first hit, worse, a different worse, the finish, the look back. */
export interface BigStep {
  id: string;
  /** What the picture is about. The view leans towards it, and the test lab checks that everybody sees it. */
  matters: { at: Place; /** The piece it is on. `at` is then in its metres. */ on?: string; /** Half its size, if it is not the whole piece. */ half?: Vec3; pull?: number; wider?: number; back?: number; /** Metres the lens stands lower. */ low?: number; /** The lens stands here and not behind him, see Gaze. */ stands?: Place };
  /** Begins when all of these are true: seconds since the step before (4), somebody in this place, somebody facing what matters, your own condition. */
  after?: number;
  place?: Spot;
  faces?: true;
  when?(ctx: MissionContext): boolean;
  /** Begins then in any case. */
  atMost?: number;
  /** What happens: pieces start, lines open, a gate drops behind them. */
  actions?: Action[];
  /** Where everybody stands after a restart, one per player. With it the step is a checkpoint. */
  stand?: Spot[];
  /** An area that is closed from now on. Whoever is still in it after three seconds is brought along. */
  behind?: string;
  /** Where somebody comes in who would miss it. Default Big.late, then `stand`. */
  late?: Spot[];
  /** Metres from the first `stand` at which somebody is missing. Default 24, and never while they run, carry somebody or are carried off. */
  lost?: number;
  /** What soldiers within 60 m do. busy: they stay on their feet as well as they can and hit nobody. look: one after another they stop and stare at what matters. Default fight. */
  men?: 'fight' | 'busy' | 'look' | 'flee';
  /** Weapons are down. `drawn` is the step that follows at once if somebody draws anyway. Name one, or nothing happens. */
  truce?: true;
  drawn?: string;
  /** Something to win. The next step waits for it. */
  play?: Play;
  /** Only reached by a drawn weapon or a lost play. */
  onlyDrawn?: true;
  /** Last step only: seconds until the moment is over. Default 8. */
  lasts?: number;
}
/** The big moment of an act. See SETPIECES.md. */
export interface Big {
  /** Without the people or equipment needed for this scene it cannot begin or continue. */
  available?(ctx: MissionContext): boolean;
  /** An optional scene may still need to finish an action already in progress before changing acts. */
  holds?(ctx: MissionContext): boolean;
  /** Run the scene from the party's own positions after this many seconds in the act.
   * Players still approaching can join the action without a cut to a different place. */
  fromHereAfter?: number;
  /** Seconds the crew gets to come together, instead of seven. Whoever is not there after that is not put there: he sees it from where he is. */
  waits?: number;
  /** Optional upper limit in seconds for a friend still on the way. A stationary friend gets the usual seven, one who is walking the last 12 m up to eight more. */
  catchUp?: number;
  /** It waits until somebody stands here and looks at what matters in the first step, and up to 7 s for the rest of the crew. On a piece that moves: within 3 m of the point, and up there with it. */
  place: Spot;
  steps: BigStep[];
  late?: Spot[];
  /** It may be refused: whoever leaves is not brought back, and the ground of another act leads on as usual. The lab does not mind if somebody misses it. */
  pass?: true;
}
/** Something that can happen in an act. Beats know nothing of each other. */
export interface Beat {
  id: string;
  when(ctx: MissionContext): boolean;
  actions: Action[];
  /** False: runs again each time the condition becomes true again. */
  once?: boolean;
  /** Seconds that must have passed since any other beat. */
  gap?: number;
}
export interface Act {
  id: string;
  /** Free ground for a fresh start at this act when the previous goal is a moving target. */
  resumeAt?: Vec3;
  /** At most four words, shown once. */
  goal?: string;
  /** Names from Mission.areas. Together they are all the ground of this act. */
  region: string[];
  /** 'done': only the end of the act before leads here, not walking in. For ground that several acts share. */
  enter?: 'done';
  /** For acts without an end: cleared streets fill up again out of sight, and calm moments are saved. */
  refill?: boolean;
  /** Cars that stand about in the streets, ready to be driven. */
  cars?: VehicleId[];
  /** The thing in the world that is the goal. It may move. */
  beacon: Place | null | ((ctx: MissionContext) => Place | null);
  /** A place for this one player instead of the beacon, for whoever has lost the others: the car that is left, and not the road they drive on. Undefined: the beacon. Asked three times a second. */
  mark?: (ctx: MissionContext, player: PlayerState) => Place | undefined;
  /** Runs once when the act becomes current. Must be safe from any state. */
  arrive?: Action[];
  /** The state this act would have left behind. Runs instead when players skip the rest of it. */
  settle?: Action[];
  population?: Group[];
  /**
   * true: no director and no filling up of empty streets until { director: true }.
   * 'no waves': nobody new comes, but those who are here do more than wait: groups join a fight in turns, get ideas, come to look
   * when it has been calm for too long, and spare somebody who is nearly down. Men in a scene (calm, or steady for good) stay in it.
   */
  quiet?: boolean | 'no waves';
  /** When finding cover for incoming fighters, keep them on their assigned side of this boundary. */
  entranceBoundary?: Area;
  /** Everybody walks, unless he holds sprint. { pace: 'run' } ends it. */
  pace?: 'walk';
  /** Seconds of silence when the act begins, after the big moment of the one before: nobody comes at all. */
  breath?: number;
  pressure?: Pressure;
  beats?: Beat[];
  /** One way, and a thrilling one. The director is silent while it runs. */
  big?: Big;
  /** Called after 45 s without progress, and every 45 s after that. */
  nudge?(ctx: MissionContext): Action[] | undefined;
  /** A fact about the world, never about what happened before. */
  done(ctx: MissionContext): boolean;
}
export interface Mission {
  /** Release scene props when a player leaves, before another hand can complete work on the next tick. */
  departed?(ctx: MissionContext, player: number): void;
  /** False: nobody rings whoever plays alone. For missions in which he has no phone, or in which it would give him away. */
  phone?: boolean;
  /** What the army has heard about whoever brings no habits of his own: eight numbers from 0 to 100. For yards. */
  habits?: readonly number[];
  /** Shots from a second side and men who go round, in every act that says nothing else. Default none. See second.ts. */
  second?: import('./second.ts').Second;
  /** Replaces objectives, which must then be empty. */
  acts?: Act[];
  /** Hours of the day that pass in one minute of play. Acts only. */
  clock?: number;
  heroSets?: import('../shared/city.ts').HeroSets;
  /** Local framing while the player lets the camera rest. Authored scenes take priority. */
  approach?(act: string, position: Vec3, player: PlayerState, snapshot: import('../shared/types.ts').Snapshot): { at: Vec3; pull: number; wider: number; back: number } | null;
  /** Ground that moves, lips to hang from, lines to climb, squeeze through or be swept along. */
  course?: import('../shared/course.ts').CourseDef;
  /** Where one can go under water. See UNDER.md. */
  under?: readonly Area[];
  /** Boxes in which the water stands at a level of its own: air to breathe, a dry room. Only with `under`. */
  pockets?: readonly import('../shared/under.ts').Pocket[];
  /** Seconds of air. Default 14. */
  breath?: number;
  /** Plants of the city that are gone in this mission, by x and z, each within half a metre. Only drawn away: what is left of one is a thing of the mission. */
  felled?: readonly (readonly [number, number])[];
  /** How much ammunition lies about (shared/supplies.ts). Nothing said: as much as anybody could want. */
  supplies?: import('../shared/supplies.ts').Supplies;
  /** Groups that do nothing at all when somebody dies beside them, because their scene must not move. 'extras*' stands for all that begin with it. See ranks.ts. */
  unmoved?: readonly string[];
  /** Groups that a scene holds in a pose, and that are let go at the first warning of something large that comes down near them: from then on they run, fall and hold on by themselves (dread.ts), and do not kneel down again. */
  letsGo?: readonly string[];
  structures?: readonly import('../shared/city.ts').CompiledBuilding[];
  /** Walls of a real building that are stouter in this story than houses are built: one bullet does not bring down what holds eight people. */
  stout?: readonly { building: number; panels: readonly number[]; health: number }[];
  /** Cars that somebody has left standing, on a road, a bridge or a ramp. They are parked cars like those of the town, and the picture draws them by itself. See shared/parked.ts. */
  cars?: readonly import('../shared/parked.ts').OwnCar[];
  /** What the score draws and what is solid of it: `set.json`, written by tools/sets/build.mjs. Nobody edits it. See shared/stage-set.ts. */
  set?: import('../shared/stage-set.ts').StageSet;
  id: string;
  /** Whose mouth a line comes out of, by speaker or by the whole sentence: a group, a person, a thing. See voices.ts. */
  voices?: import('./voices.ts').Voices;
  start: Vec3;
  /** A place of their own for each player, in joining order. Others use start. */
  starts?: Vec3[];
  /** The height of start does not matter: players begin on open ground close to it. Acts only. */
  startOnGround?: boolean;
  yaw?: number;
  areas: Record<string, Area>;
  /** Streets between the places, as corners x, z. Whoever is within 40 m of one is on the ground of the mission. */
  roads?: Record<string, readonly (readonly [number, number])[]>;
  setup?: Action[];
  objectives: Objective[];
  weapons?: WeaponId[];
  /** False: whoever goes down has only what he carried, no pistol out of nowhere. */
  sidearm?: boolean;
  props?: Prop[];
  director?: Director;
  contingent?: Contingent;
  day?: number;
  armedLooters?: boolean;
  /** Horses squeeze through nothing, no wall and no car (horse.ts). */
  firmHorses?: boolean;
  /** Every ridden horse, a commander's as well, goes only where its head points, pulls up before it wheels, and wheels as tightly as its speed allows. */
  heavyHorses?: boolean;
  /** `face`: the yaw of somebody who climbs it, towards the wall or the edge it stands against; without one he looks against the mission's yaw. `off`: how far its rungs stand in front of `foot`, .32 m where the wall leaves room. */
  ladders?: { id?: string; foot: Vec3; height: number; face?: number; off?: number }[];
  /** Where a tower docks and how far its ramp drops below horizontal, radians. */
  siegeRamps?: { dock: Vec3; pitch: number }[];
}
