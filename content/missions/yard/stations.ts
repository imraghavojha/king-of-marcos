import type { Action, Mission } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

// The training yard, one mechanic at a time. Each station starts where the thing can be tried at once,
// and sets itself up again. None of this is ever shown to players.

const station = (id: string, start: Vec3, yaw: number, again: Action[], every: number, alarm = 0, weapons: Mission['weapons'] = ['pistol', 'pumpShotgun', 'knife']): Mission => ({
  id: 'yard-' + id, start, yaw,
  weapons,
  areas: { here: { center: start, radius: 30 } },
  setup: [{ weather: 'clear', hour: 10 }],
  objectives: [{
    id: 'yard-' + id, kind: 'survive', seconds: 100000,
    start: again,
    // Twenty rounds is more than anybody needs to get the feel of it.
    triggers: [
      ...Array.from({ length: 20 }, (_, n) => ({ after: every * (n + 1), actions: again })),
      // Time to look around before they notice you.
      ...(alarm ? Array.from({ length: 20 }, (_, n) => ({ after: every * n + alarm, actions: [{ group: 'yard', pose: 'join' }, { alert: true }] satisfies Action[] })) : []),
    ],
  }],
});

const WEST = Math.PI / 2;
/** Third floor of the flats on the slope. A man at the balcony door, two outside at the railing, six metres down. Sprint and F. */
export const kick = station('kick', [1612.4, -28.9, -298.3], WEST, [
  { spawn: { unit: 'levy', at: [1610.75, -28.9, -298.3], yaw: -WEST, count: 1, fixed: true, pose: 'talk' } },
  { spawn: { unit: 'levy', at: [1609, -28.9, -298.7], yaw: WEST, count: 1, fixed: true, pose: 'guard' } },
  { spawn: { unit: 'levy', at: [1608.9, -28.9, -297.8], yaw: WEST, count: 1, fixed: true, pose: 'guard' } },
], 12);

/** A bottle at your feet and five men who suspect nothing. E takes it, hold G to aim, let go. */
export const bottle = station('bottle', [1600, -34, -266], 0, [
  { reward: 'bottle', at: [1600, -34, -267] },
  { reward: 'brick', at: [1601.2, -34, -267] },
  { spawn: { unit: 'levy', at: [1595, -34, -279], yaw: Math.PI, count: 1, fixed: true, pose: 'guard', group: 'yard' } },
  { spawn: { unit: 'levy', at: [1596.4, -34, -280], yaw: 0.6, count: 1, fixed: true, pose: 'talk', group: 'yard' } },
  { spawn: { unit: 'manAtArms', at: [1594.6, -34, -281], yaw: -1.4, count: 1, fixed: true, pose: 'talk', group: 'yard' } },
  { spawn: { unit: 'spearman', at: [1598, -34, -281.5], yaw: Math.PI, count: 1, fixed: true, pose: 'guard', group: 'yard' } },
], 60);
/** A telephone taped to dynamite, and ten men on their way. E, then G. They run to it. */
export const phone = station('phone', [1600, -34, -266], 0, [
  { reward: 'phone', at: [1600, -34, -267] },
  { spawn: { unit: 'levy', at: [1600, -34.4, -286], yaw: Math.PI, count: 7, fixed: true } },
  { spawn: { unit: 'manAtArms', at: [1595, -34.3, -287], yaw: Math.PI, count: 3, fixed: true } },
  { spawn: { unit: 'knight', at: [1604, -34.3, -287], yaw: Math.PI, count: 1, fixed: true } },
  { alert: true },
], 45);
/** Behind a pickup. Q changes to the gas tank, crouch and click drops it in the bed. Then hold E at the driver's door, the brick is in your hand. */
export const truck = station('truck', [1603.4, -33.6, -258.2], 0, [
  { vehicle: 'pickup', at: [1604, -33.6, -262], tag: 'truck' },
  { reward: 'brick', at: [1602.3, -33.6, -261] },
  { spawn: { unit: 'levy', at: [1604, -34.3, -284], yaw: Math.PI, count: 8, fixed: true, pose: 'guard', group: 'yard' } },
], 200, 6, ['pistol', 'propane']);
/** Alone against a hookman and his friends. He warns, he catches you, he drags you off. Hammer F or E. */
export const hook = station('hook', [1600, -34, -266], 0, [
  { spawn: { unit: 'hookman', at: [1600, -34, -277], yaw: Math.PI, count: 1, fixed: true } },
  { spawn: { unit: 'levy', at: [1601, -34.4, -288], yaw: Math.PI, count: 4, fixed: true, pose: 'guard' } },
  { alert: true },
], 45);
/** On the slope below. A wounded neighbour at your feet, a dozen men coming. Hold E and walk backwards. Two follow, the others shout. */
export const drag = station('drag', [1600, -34, -276], 0, [
  { person: 'ana', kind: 'wounded', at: [1600, -34, -277.3] },
  { spawn: { unit: 'levy', at: [1600, -34.4, -291], yaw: Math.PI, count: 9, fixed: true } },
  { spawn: { unit: 'manAtArms', at: [1594, -34.3, -291], yaw: Math.PI, count: 3, fixed: true } },
  { alert: true },
], 60);
/** Two pot throwers among their own men, 15 m away. Shoot the glowing pot while the arm is up. */
export const pot = station('pot', [1600, -34, -272], 0, [
  { spawn: { unit: 'firePot', at: [1597, -33.9, -287], yaw: Math.PI, count: 1, fixed: true, pose: 'guard', group: 'yard' } },
  { spawn: { unit: 'firePot', at: [1603, -34.2, -287], yaw: Math.PI, count: 1, fixed: true, pose: 'guard', group: 'yard' } },
  { spawn: { unit: 'levy', at: [1600, -34.2, -288.5], yaw: Math.PI, count: 8, fixed: true, pose: 'guard', group: 'yard' } },
], 25, 4);
