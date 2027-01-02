import type { CompiledBuilding } from '../../shared/city.ts';
import type { World } from '../../sim/world.ts';
import type { SimEvent } from '../../shared/types.ts';
import type { PanelSpec } from '../world/buildings/chunks.ts';
import { hex } from '../world/buildings/mesh.ts';
import { RAW } from '../world/buildings/wounds.ts';
import type { Frame } from './score.ts';

/** How far the middle of a wall lies over the ground it was put on, see `planks` in src/sim/bosses/works.ts: 2.4 m over it, half a metre into it. */
const MIDDLE = 0.95;
/** Walls other missions bring along, by the name of the structure: a model for each panel, its foot at the foot of the panel. */
const WALLS: Record<string, Parameters<Frame['put']>[1][]> = { 'Waiting room': ['pewBoards', 'pewOver', 'pewWall', 'pewWallB', 'pewWallShort'] };
/**
 * The timber walls round the lances on the field of mission 15. They are ordinary panels of the world and stop everybody, but the
 * city draws only its own houses: they stood there and nobody saw them. What lies there after one breaks: `planks`.
 */
export function pens(f: Pick<Frame, 'put'>, world: Pick<World, 'panelBase' | 'hp'>, structures: readonly CompiledBuilding[] = []) {
  for (const b of structures) {
    const looks = WALLS[b.name ?? ''], stands = looks && world.panelBase(b.id);
    if (stands !== undefined) b.panels.forEach((p, k) => { if (world.hp[stands + k] > 0) f.put(`wall/${b.id}/${k}`, looks[k], [p.center[0], p.center[1] - p.half[1], p.center[2]], { yaw: p.yaw, far: 120 }); });
    const base = b.name === 'Lances' ? world.panelBase(b.id) : undefined;
    if (base === undefined) continue;
    b.panels.forEach((p, k) => { if (world.hp[base + k] > 0) f.put(`pen/${b.id}/${k}`, 'boardWall', [p.center[0], p.center[1] - MIDDLE, p.center[2]], { yaw: p.yaw, far: 220 }); });
    // Right behind the front wall, which are the first two. Nobody can stand between them.
    const [l, r] = b.panels, yaw = l.yaw, back = 0.36;
    f.put(`pen/${b.id}/lances`, 'lanceRack', [(l.center[0] + r.center[0]) / 2 + Math.sin(yaw) * back, l.center[1] - MIDDLE, (l.center[2] + r.center[2]) / 2 + Math.cos(yaw) * back], { yaw, far: 220 });
  }
}

/** The boards of the model, weathered. */
const BOARD = { layer: RAW.plank.layer, tint: hex('#8a6b45') }, POST = { layer: RAW.stud.layer, tint: hex('#6d5133') }, PEW = { layer: RAW.plank.layer, tint: hex('#54331d') };
/** What falls when one of them breaks, for the rubble of the city: it cuts the panel into planks, and they stay. It leaves out by itself what is none of its houses. */
export function planks(events: readonly SimEvent[], structures: readonly CompiledBuilding[], drop: (specs: PanelSpec[], seed: number, push: readonly [number, number, number]) => void) {
  for (const e of events) {
    if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
    const b = structures.find((s) => s.id === e.building && (s.name === 'Lances' || (s.name ?? '') in WALLS || s.name === 'waitingShut'));
    if (!b) continue;
    const old = b.name !== 'Lances', specs = (e.type === 'panelBreak' ? [e.panel] : e.panels).flatMap((k): PanelSpec[] => { const p = b.panels[k]; return p ? [{ ...p, outer: old ? PEW : BOARD, inner: old ? PEW : POST, slabs: [] }] : []; });
    if (specs.length) drop(specs, e.seed, e.type === 'panelBreak' ? e.impulse : [0, -1, 0]);
  }
}
