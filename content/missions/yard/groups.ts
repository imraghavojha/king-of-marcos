import type { Action, Mission } from '../../../src/sim/mission.ts';
import type { Contingent } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { card } from '../../../src/sim/groups/list.ts';
import type { GroupId } from '../../../src/sim/groups/types.ts';

// The training yard for groups with one mind, one at a time: ?mission=yard-wall and so on. Needs the hooks of
// src/sim/groups/hooks/. The lot east of the stadium: open ground, some parked cars, a tree. None of it is ever shown to players.
// They come from 38 m, alone, for one player. Forty seconds after the last are gone at the latest the next ones stand there.

const START: Vec3 = [1458.5, -37, -240],
  FAR = -278;
/** Until hooks/mission.patch is in, the type of actions does not know this one. */
const band = (kind: GroupId, group: string) => ({ band: kind, group }) as unknown as Action;

/** Everybody of a card, three rows deep, facing the start. */
export function bring(kind: GroupId, name: string, x = START[0], z = FAR, contingent?: Contingent): Action[] {
  const units = card(kind).units(1, 'regular');
  return [
    ...units.map((unit, i): Action => ({
      spawn: { unit, at: [x + ((i % 4) - 1.5) * 1.5, -37, z - Math.floor(i / 4) * 1.8], yaw: Math.PI, count: 1, fixed: true, group: name, contingent: contingent ?? card(kind).of[0] },
    })),
    band(kind, name),
    { alert: true },
  ];
}
const station = (id: string, kind: GroupId, more: Partial<Mission> = {}, extra: Action[] = []): Mission => ({
  id: 'yard-' + id, start: START, yaw: 0,
  weapons: ['pistol', 'pumpShotgun', 'carbine', 'grenadeLauncher', 'knife'],
  areas: { here: { center: START, radius: 60 } },
  setup: [{ weather: 'clear', hour: 16 }],
  objectives: [{
    id: 'yard-' + id, kind: 'survive', seconds: 100000,
    start: extra,
    triggers: Array.from({ length: 20 }, (_, n) => ({ after: 3 + n * 75, actions: bring(kind, 'group' + n) })),
  }],
  ...more,
});

/** Shields that open for a volley and close again. Wait for it, or walk round the end. */
export const shieldWall = station('wall', 'shieldWall');
/** A drum behind two shields. At the roll they part: that is when the drummer and the officer can be hit. */
export const drumOfficer = station('drum', 'drumOfficer');
/** Spears in front, two riders at your side. A step aside when they start, then they need three seconds to turn. */
export const ridersFoot = station('riders', 'ridersFoot');
/** Hammering, planks, bolts. Run to their side at the first blow, or use the planks yourself. */
export const engineers = station('engineers', 'engineers');
/** The shields part, a man swings a rope. Aside, or something between you and him. Alone on the rope: five quick pulls. */
export const hookmen = station('hookmen', 'hookmen');
/** One arrow whistles, their own men step back, two seconds later it rains there. */
export const archersFoot = station('archers', 'archersFoot');
/** A bird, dogs, an arrow. Shoot the bird or its master. */
export const falconDogs = station('falcon', 'falconDogs');
/** Smoke, silence, a cry. Be somewhere else. */
export const smokeRush = station('smoke', 'smokeRush');
