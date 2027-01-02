import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { launch } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';
import { quiet, spoken } from './voice.ts';

// The siege, where people play: on the stairs of the building site. Two of their trebuchets stand in the street, in sight through the open
// front. When somebody has come up far enough a horn blows, a friend shouts, a stone is in the air for as long as one sees it, and one wall
// of the front is gone for good. Through the hole one sees who has done it. After that nobody stands about on the stairs alone for long:
// they come in twos, from the stair in the north and from the one in the south. All memory is in the saved counters.
type C = MissionContext;
/** Beside the crane, facing the house. Measured from the stairs: there one sees them best. */
export const ENGINES: Vec3[] = [[-741, -1.6, 274], [-711, -2.7, 274]];
const WEST = Math.PI / 2;
export const engines: Action[] = ENGINES.flatMap((at, k): Action[] => [
  { spawn: { unit: 'trebuchet', at, yaw: WEST, pose: 'work', group: 'siege', fixed: true } },
  { spawn: { unit: 'engineer', at: [at[0] + 2.9, at[1], at[2] + (k ? 1.9 : -1.9)], yaw: WEST, pose: 'work', group: 'siege/crew', fixed: true, wakes: 'hurt' } },
]);
/** The wall of the front beside the stair: nothing rests on it, on no floor. Its middle on the third storey, and the next one 4.4 m higher. */
const WALL: Vec3 = [-786.9, 9.3, 273.7], STOREY = 4.4;
/** Seconds: from the horn to the arm, how long it flies, and until somebody says what now. */
const ARM = 1, FLIGHT = 2.4, HIT = ARM + FLIGHT, SAYS = HIT + 2.6, PATIENT = 7;
const warning = { speaker: 'dhruv', line: 'That’s their horn. Get away from the window!' };
const inside = (p: C['players'][number]) => p.health > 0 && p.position[0] < -786.5 && p.position[0] > -822 && p.position[2] > 236 && p.position[2] < 298;
const storey = (y: number) => Math.max(2, Math.min(4, Math.floor((y + 2) / STOREY)));

function stone(c: C) {
  const n = c.counters, t = since(c, 'siege/horn');
  // Once the arm has released it the stone is independent of the battery.
  if (n['siege/thrown'] === undefined && !c.alive('siege')) return;
  if (t < 0) {
    const p = c.players.find((p) => inside(p) && p.position[1] > 6.2 && p.position[1] < 19.5);
    if (!p || c.big || !quiet(c)) return;
    // It comes when he has the front before him, so that he sees who throws and what flies. Whoever never looks there does not wait for ever.
    mark(c, 'siege/ready');
    if (-Math.sin(p.yaw) < 0.55 && since(c, 'siege/ready') < PATIENT) return;
    mark(c, 'siege/horn');
    n['siege/storey'] = storey(p.position[1]);
    c.act({ signal: 'siege/horn' });
    c.act(warning); spoken(c, warning);
  }
  const at: Vec3 = [WALL[0], WALL[1] + (n['siege/storey'] - 2) * STOREY, WALL[2]];
  if (t >= ARM && n['siege/thrown'] === undefined) {
    const a = host(c).s.army, v = a.view;
    const i = a.group.findIndex((group, i) => i < v.count && a.groups[group] === 'siege' && a.hp[i] > 0);
    if (i < 0) return;
    const x = v.x[i], z = v.z[i], from: Vec3 = [x, v.y[i] + 7, z];
    mark(c, 'siege/thrown');
    c.act({ signal: 'stone/loose' });
    launch(host(c), 'boulder', from, [(at[0] - x) / FLIGHT, (at[1] - from[1]) / FLIGHT + (9.81 * FLIGHT) / 2, (at[2] - z) / FLIGHT], false, 0, 9.81, undefined, 0, Math.round(FLIGHT * 30) + 6);
    // Everybody knows it from now on: who stands there ducks, runs or looks up.
    c.act({ blow: [at[0] - 1.6, at[1] - 1.9, at[2]], in: FLIGHT, radius: 2.6, force: 0.9, out: from });
    c.act({ throw: [-5, 2.4, -2], near: [at[0] - 1.6, at[1] - 1.9, at[2]], radius: 6, fades: true, in: FLIGHT });
  }
  if (t >= HIT && mark(c, 'siege/hit')) {
    c.act({ signal: 'stone/hit' });
    c.act({ blast: [at[0] - 0.5, at[1], at[2]], radius: 3, damage: 0, kind: 'boulder' });
    const w = host(c).world;
    for (const j of w.around(at[0], at[2], 1.2)) {
      const { panel, owner, b } = w.boxes[j], [a, h, d] = panel.center;
      if (owner === j && w.hp[j] > 0 && ['wall', 'window'].includes(panel.kind) && Math.hypot(a - at[0], h - at[1], d - at[2]) < 1.2) c.act({ collapse: b, panels: [j - w.panelBase(b)!], alone: true });
    }
  }
  if (t >= SAYS && t < SAYS + 6 && !c.big && n['siege/says'] === undefined && quiet(c)) { mark(c, 'siege/says'); c.act(lines.idleSite); spoken(c, lines.idleSite); }
}

/** A room behind the walls in the north and one in the south, the same on every storey. No place on the stairs sees into them: measured from 48 eyes on each. */
const SIDES: [x: number, z: number][] = [[-802, 246], [-804, 288]];
/** Two men out of one of these rooms, on the storey that whoever has got furthest is on, so that he meets them and has not long gone. Nobody comes where somebody can see him begin. */
function pair(c: C, k: number, units: UnitId[]) {
  const w = host(c).world, up = c.players.filter(inside), [x, z] = SIDES[k], y = 3 + STOREY * Math.max(0, Math.min(3, Math.floor((Math.max(...up.map((p) => p.position[1])) - 2) / STOREY)));
  const free = ([[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]] as const).map(([a, b]): Vec3 => [x + a, y, z + b]).filter((q) => !w.blocked(q[0], y + 0.15, q[2], 0.35, 1.7) && Math.abs(w.groundHeight(q[0], q[2], y + 0.6) - y) < 0.1);
  if (free.length < units.length || up.some((p) => !w.covered(p.position[0], p.position[1] + 1.6, p.position[2], x, y + 1.5, z))) return false;
  units.forEach((unit, n) => c.act({ spawn: { unit, at: free[n], group: 'sent', contingent: 'guild', yaw: k ? 0 : Math.PI, stays: true } }));
  return true;
}
/** Seconds without anybody near, and between the pair from one side and the pair from the other. */
const ALONE = 4, OTHER = 4, NEAR = 24;
/** Alone he has one pair before him until he can have dealt with it. Once he has been down, no second one, and time to climb a flight between them. */
const SOLO = 14, UP = 12;
function pairs(c: C) {
  const n = c.counters, g = host(c), a = g.s.army, v = a.view, up = c.players.filter(inside);
  // Whoever throws stones at him knows that he is there, however quietly he came.
  if (c.seen || c.noise > 22 || n['siege/thrown'] !== undefined) mark(c, 'siege/awake');
  if (n['siege/awake'] === undefined || !up.length) return;
  // On these stairs one hand sends the men. With the director's bands on top they came at one man from the street, both sides and above at once.
  if (n['siege/horn'] !== undefined) g.s.director.next = Math.max(g.s.director.next, c.tick + 150);
  const solo = c.players.length === 1, again = solo && g.s.director.recovering > 0;
  if (again) delete n['siege/second'];
  if (n['siege/second'] !== undefined && since(c, 'siege/second') > (solo ? SOLO : OTHER) && !c.big) { const k = n['siege/second/side']; delete n['siege/second']; pair(c, k, ['levy', 'spearman']); }
  if (c.tick % 10) return;
  let near = g.s.acts.sends.length > 0;
  for (let i = 0; i < v.count && !near; i++) near = a.hp[i] > 0 && !v.engine[i] && !v.pose[i] && up.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < NEAR && Math.abs(p.position[1] - v.y[i]) < 9);
  if (near) { n['siege/last'] = c.tick; return; }
  // The first ones are on their way while the stone is still in the air.
  if (n['siege/last'] === undefined) n['siege/last'] = c.tick - (ALONE - 0.5) * 30;
  if (since(c, 'siege/last') < (again ? UP : ALONE)) return;
  const k = (n['siege/pairs'] = (n['siege/pairs'] ?? 0) + 1) % 2;
  if (!pair(c, k, ['levy', 'manAtArms']) && !pair(c, 1 - k, ['levy', 'manAtArms'])) return;
  n['siege/last'] = c.tick;
  n['siege/second'] = c.tick; n['siege/second/side'] = 1 - k;
}
export function siege(c: C) {
  if (c.id !== 'site') return;
  stone(c);
  if (!c.big) pairs(c);
}
