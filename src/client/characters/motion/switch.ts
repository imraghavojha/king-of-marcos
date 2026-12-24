// Which parts of motion/ the game shows. Everything is off: then the game draws exactly what it drew without the patches, down to the text of
// the shader (switch.test.ts). To keep a part, write true. To look at it once: ?mission=yard-bodies&motion=feet,weight
import { gait } from '../../../shared/gait.ts';
export const PARTS = ['feet', 'weight', 'rise', 'hands', 'horse', 'ranks'] as const;
export type Part = (typeof PARTS)[number];
export const on: Record<Part, boolean> = {
  /** Players: a foot that is down stays where it is, on stairs and slopes as well. */
  feet: false,
  /** Soldiers lean into starts and stops, and a blow costs them their balance instead of moving them at once. Players, only together with feet: the hips go over the foot that carries. */
  weight: false,
  /** Getting up takes over from the pose on the floor in half a second instead of a fifth. */
  rise: false,
  /** Who helps a friend up has the left hand on them, if they are near enough. */
  hands: false,
  /** Horses that players ride, that run loose or stand in a scene: hooves that stand, a trunk that lies on them. */
  horse: false,
  /** Soldiers near by: feet that stand. A switch of its own, because it changes the shader of the army, and that part has only ever been read, never seen on a graphics chip by its owner. */
  ranks: false,
};
const asked = new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get('motion');
if (asked) for (const p of asked.split(',')) if ((PARTS as readonly string[]).includes(p)) on[p as Part] = true;
// The new gait needs feet that stand wherever no recorded take moves them: standing, side steps, crouching.
if (gait.on) on.feet = on.weight = on.rise = true;
