import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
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
const ARM = 1, FLIGHT = 2.4, HIT = ARM + FLIGHT, SAYS = HIT + 2.6;
const warning = { speaker: 'dhruv', line: 'That’s their horn. Get away from the window!' };
const inside = (p: C['players'][number]) => p.health > 0 && p.position[0] < -786.5 && p.position[0] > -822 && p.position[2] > 236 && p.position[2] < 298;
const storey = (y: number) => Math.max(2, Math.min(4, Math.floor((y + 2) / STOREY)));

function stone(c: C) {
  const n = c.counters, t = since(c, 'siege/horn');
  if (t < 0) {
    const p = c.players.find((p) => inside(p) && p.position[1] > 6.2 && p.position[1] < 19.5);
    if (!p || c.big || !quiet(c)) return;
    mark(c, 'siege/horn');
    n['siege/storey'] = storey(p.position[1]);
    c.act({ signal: 'siege/horn' });
    c.act(warning); spoken(c, warning);
  }
  const at: Vec3 = [WALL[0], WALL[1] + (n['siege/storey'] - 2) * STOREY, WALL[2]], [x, y, z] = ENGINES[0], from: Vec3 = [x, y + 7, z];
  if (t >= ARM && mark(c, 'siege/thrown')) {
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

/** The two ways up behind the open stair. */
const SIDES: Vec3[] = [[-800, 7.4, 250], [-808, 7.4, 287]];
/** Seconds without anybody near, and between the pair from one side and the pair from the other. */
const ALONE = 4, OTHER = 4, NEAR = 24;
function pairs(c: C) {
  const n = c.counters, g = host(c), a = g.s.army, v = a.view, up = c.players.filter(inside);
  if (c.seen || c.noise > 22) mark(c, 'siege/awake');
  if (n['siege/awake'] === undefined || !up.length) return;
  if (n['siege/second'] !== undefined && since(c, 'siege/second') > OTHER) { const k = n['siege/second/side']; delete n['siege/second']; c.act({ send: ['levy', 'spearman'], from: SIDES[k], contingent: 'guild' }); }
  if (c.tick % 10) return;
  let near = g.s.acts.sends.length > 0;
  for (let i = 0; i < v.count && !near; i++) near = a.hp[i] > 0 && !v.engine[i] && !v.pose[i] && up.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < NEAR && Math.abs(p.position[1] - v.y[i]) < 9);
  if (near) { n['siege/last'] = c.tick; return; }
  if (n['siege/last'] === undefined) mark(c, 'siege/last');
  if (since(c, 'siege/last') < ALONE) return;
  const k = (n['siege/pairs'] = (n['siege/pairs'] ?? 0) + 1) % 2;
  n['siege/last'] = c.tick;
  c.act({ send: ['levy', 'manAtArms'], from: SIDES[k], contingent: 'guild' });
  n['siege/second'] = c.tick; n['siege/second/side'] = 1 - k;
}
export function siege(c: C) {
  if (c.id !== 'site') return;
  stone(c);
  if (!c.big) pairs(c);
}
