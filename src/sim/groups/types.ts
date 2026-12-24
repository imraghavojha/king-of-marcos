import type { Contingent } from '../mission.ts';
import type { UnitId, Vec3 } from '../../shared/types.ts';
import type { Difficulty } from '../pressure.ts';

// Names and data only. The director, the missions and the lab can import this without the simulation.

export const GROUPS = ['shieldWall', 'drumOfficer', 'ridersFoot', 'engineers', 'hookmen', 'archersFoot', 'falconDogs', 'smokeRush'] as const;
export type GroupId = (typeof GROUPS)[number];

/** What everybody can read off a group from 40 m. A broken one is gone: its men are single men again. */
export const STATES = ['forming', 'coming', 'striking', 'open', 'broken'] as const;
export type GroupState = (typeof STATES)[number];

/** What ended it. */
export type Why = 'losses' | 'flank' | 'blast' | 'kick' | 'fire' | 'car' | 'silence' | 'officer' | 'unhorsed' | 'panic' | 'cut' | 'blind' | 'water' | 'ground' | 'alone' | 'spent';

export interface Card {
  id: GroupId;
  title: string;
  /** One sentence for a designer: what it does to the player. */
  does: string;
  /** Who comes, for one to four players. Never more life, only more men or another mix. */
  units(players: number, difficulty: Difficulty): UnitId[];
  /** Whose groups these are. The first is the usual one. */
  of: Contingent[];
  /** 1 a nuisance, 3 as much as an ordinary fight, 5 everything a good team has. For the number of players it is made for. */
  danger: 1 | 2 | 3 | 4 | 5;
  /** Seconds a fight with it lasts when nobody breaks it, about. */
  lasts: number;
  /** Rest before the same one may come again, in seconds. */
  again: number;
  /** The existing signal special/<sound>. Give it `warning` ticks before they appear. */
  sound: 'horn' | 'dogs' | 'falcon' | 'drum' | 'bell' | 'fuse';
  warning: number;
  /** Takes control away for a moment. Never two such groups at once. See ../control.ts. */
  takes?: 'pull' | 'knock';
  needs: Needs;
  /** The answers, most obvious first. For hints and for the lab. */
  breaks: Why[];
  /** Says in plain words what each answer is. */
  answers: string[];
}
export interface Needs {
  /** Metres of clear sight it wants between itself and the player: least and best. */
  range: [number, number];
  /** Width of level ground in metres for its front. Below `least` it does not come, or comes undone. */
  wide: [least: number, best: number];
  /** Open sky over the player. */
  sky?: true;
  /** Not in rain, and not in a storm. */
  calm?: true;
  /** Kinds of ground of land.kind() on which it makes sense. */
  land: ('street' | 'yard' | 'room' | 'roof')[];
  /** Greatest difference in height between it and the player, in metres. */
  drop: number;
}
/** A running group, plain data: the state of its band in g.s.bands, so it is saved and restored with everything else. */
export interface Group {
  /** That of its band. */
  id: number;
  kind: GroupId;
  /** Name in army.groups, for ctx.alive(name). */
  name: string;
  state: GroupState;
  /** Tick of the last change of state. */
  since: number;
  /** Tick it was put together. */
  born: number;
  /** Player id it is after. */
  target: number;
  /** Middle of its front, and where the front looks. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Army slots of its men and their ids at the time, in the order of their places. */
  men: number[];
  ids: number[];
  /** What each man is there for: see the file of the group. */
  parts: number[];
  /** Men it began with. */
  of: number;
  /** 100 to 0. At 0 it breaks. */
  nerve: number;
  why?: Why;
  /** How often it has struck. */
  strikes: number;
  /** Tick of the next beat, and counters of its own. */
  next: number;
  n: number;
  /** Metres of front it has room for at the moment, and ticks for which it has had none. */
  room: number;
  stuck: number;
  /** Where it was when it last got anywhere, and when. */
  wasX: number;
  wasZ: number;
  moved: number;
  /** A place it is about: where the arrows will fall, where the riders start, where the stakes stand. */
  atX: number;
  atZ: number;
  /** A tick, or a set of bits, that the group remembers. See its file. */
  mark: number;
  /** Where it was put together. */
  home: Vec3;
  /** It has something else to do than going for the player: the place it goes to and holds. */
  post: Vec3 | null;
  /** Ticks for which half of them have not been where they should be. */
  astray: number;
  /** 0 to 1: how often one of them spoils it. */
  clumsy: number;
}
