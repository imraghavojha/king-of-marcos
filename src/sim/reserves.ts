import type { Game } from './index.ts';
import type { UnitId, Vec3 } from '../shared/types.ts';
import { hidden } from './director.ts';
import { spawn } from './army.ts';
import { counter } from './state.ts';

// Paired responses to a noisy breakthrough. A screen buys time for
// crossbows to wind up. A second file tries to reach the exposed side.
const [screen, hunt, hook, smoke]: readonly (readonly UnitId[])[] = [
  ['pavise', 'spearman', 'crossbowman', 'penitent'],
  ['porter', 'netter', 'dog', 'crossbowman'],
  ['manAtArms', 'hookman', 'penitent', 'pavise'],
  ['spearman', 'censer', 'crossbowman', 'penitent'],
];
const guards: UnitId[] = ['porter', 'pavise', 'netter', 'crossbowman'];
const scouts: UnitId[] = ['dog', 'netter', 'crossbowman', 'crossbowman'];
const aisle: UnitId[] = ['pavise', 'porter', 'crossbowman', 'penitent'];
const household: UnitId[] = ['porter', 'netter', 'pavise', 'crossbowman', 'penitent'];
interface ResponsePlan {
  waves: readonly (readonly UnitId[])[];
  interior?: boolean;
  maxHeight?: number;
  loss?: number;
  maxFoes?: number;
}
const plans: Record<string, ResponsePlan> = {
  '03-dine-in': { waves: [guards, screen], maxFoes: 8 },
  '04-new-year': { waves: [scouts] },
  '05-still-water': { waves: [hunt, hook] },
  '06-home-court': { waves: [guards, scouts], interior: true },
  '07-high-water': { waves: [scouts], loss: 9, maxFoes: 4 },
  '08-command-performance': { waves: [guards, scouts, screen], interior: true },
  '09-top-down': { waves: [aisle, aisle, aisle], interior: true },
  // Reinforce the street fight only. The procession cannot climb to the roofs.
  '10-epiphany': { waves: [guards, scouts], interior: true, maxHeight: -22 },
  '11-last-mile': { waves: [smoke, screen] },
  '12-quiet-floor': { waves: [screen, hunt] },
  '13-bus-loop': { waves: [hunt, hook] },
  // The Quad already has a complete siege line and an authored retreat.
  '16-first-day': { waves: [household, screen], interior: true, maxHeight: 5, maxFoes: 16, loss: 1 },
};
export function reserves(g: Game) {
  const s = g.s,
    m = g.mission,
    d = s.director;
  if (m.acts || m.director || !d.enabled || d.recovering || s.players.length !== 1 || !s.objective || s.duel || s.weaponsLowered)
    return;
  const plan = plans[m.id],
    drill = plan?.waves[d.responses];
  if (!drill || s.time < d.reform) return;
  const goal = m.objectives[s.step],
    p = s.players[0],
    v = s.army.view;
  if (
    p.ammo + p.reserve < 8 ||
    p.position[1] > (plan.maxHeight ?? Infinity) ||
    p.health < 65 ||
    !s.kit[0].self ||
    p.vehicle !== null ||
    p.swimming ||
    p.deck !== undefined ||
    goal.kind === 'stealth' ||
    goal.kind === 'boss' ||
    goal.kind === 'chase' ||
    goal.phases?.length ||
    s.kills < d.lastLoss + (plan.loss ?? 3) ||
    v.count + drill.length > v.id.length ||
    s.noise < 40 ||
    s.time - s.since < 6 * (plan.loss ?? 3)
  )
    return;
  if (!g.events.some((e) => e.type === 'shot' && e.shooter === p.id)) return;
  if (g.runtime.remaining() > (plan.maxFoes ?? 12)) return;
  const [x, y, z] = p.position;
  const side = d.responses % 2 ? 1 : -1;
  d.reform = s.time + 36;
  const sites: Vec3[] = [];
  // Only admit a whole group, strictly outside the view, on the same
  // walkable surface. Do not respawn inside closed rooms or over water.
  const narrow = plan.interior;
  for (let j = 0; j < (narrow ? 54 : 16) && sites.length < drill.length; j++) {
    const angle = p.yaw + side * (narrow ? 1.84 + 0.15 * (j % 18) : 1.99 + 0.25 * (j % 6)) * (j % 2 ? -1 : 1);
    const range = narrow ? 12.4 + Math.floor(j / 18) * 2.7 : 13 + Math.floor(j / 4) * 2;
    const X = x - Math.sin(angle) * range,
      Z = z - Math.cos(angle) * range,
      Y = g.world.groundHeight(X, Z, y + 1.2);
    if (
      Math.abs(Y - y) > 1.4 ||
      g.world.waterHeight(X, Z) > Y + 0.65 ||
      g.world.blocked(X, Y, Z, 0.39, 1.8) ||
      !hidden(g, X, Y, Z) ||
      g.world.covered(X, Y + 1, Z, x, y + 1, z)
    )
      continue;
    sites.push([X, Y, Z]);
  }
  if (sites.length < drill.length) return;
  d.lastLoss = s.kills;
  d.responses++;
  d.reform = s.time + 30 * (narrow ? 48 : 66);
  for (let i = 0; i < sites.length; i++) {
    const at = sites[i];
    spawn(g, { unit: drill[i], at, yaw: Math.atan2(at[0] - x, at[2] - z), fixed: true, group: 'sim/reserve' });
  }
  counter(s, 'sim/responses');
}
