// What the director does not know about a group: how dangerous, where it works, what helps. Who comes and what they
// want is in ../choice.ts.

/** The names of ../choice.ts. A plan is only ever chosen under the name it has there. */
export const GROUPS = ['shields', 'drum', 'riders', 'engineers', 'hooks', 'archers', 'falcon', 'smoke'] as const;
export type GroupId = (typeof GROUPS)[number];

export interface Card {
  id: GroupId;
  title: string;
  /** One sentence for a designer: what it does to the player. */
  does: string;
  /** 1 a nuisance, 3 as much as an ordinary fight, 5 everything a good team has. For the number of players it is made for. */
  danger: 1 | 2 | 3 | 4 | 5;
  /** Seconds a fight with it lasts when nobody breaks it, about. */
  lasts: number;
  /** Rest before the same one may come again, in seconds. */
  again: number;
  /** The existing signal special/<sound>. Give it `warning` ticks before they appear. */
  sound: 'horn' | 'dogs' | 'falcon' | 'drum' | 'bell' | 'fuse';
  warning: number;
  /** What it wants from ../control.ts. Two bands that want something get in each other's way. */
  takes?: 'pull' | 'knock';
  needs: Needs;
  /** What to do against it, in plain words, the most obvious first. For hints. */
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
