import type { CompiledBuilding } from '../../../src/shared/city.ts';
import { placePanels, type PanelStore } from '../../../src/shared/city-load.ts';
import type { Vec3 } from '../../../src/shared/types.ts';

/** Where the scoreboard comes to rest: across centre court, broken through the boards, low enough to shoot over. */
export const boardAt: Vec3 = [598.71, -36.05, 81.28];
export const BOARD = 30006, TOP = 1.12;

/** The simulation owns it as cover and the stage draws it. It stands only while the prop `board` is active. */
export const board: CompiledBuilding = {
  id: BOARD, name: 'Fallen scoreboard', hero: false, enterable: false,
  min: [boardAt[0] - 2.6, boardAt[1] - 0.1, boardAt[2] - 2.6], max: [boardAt[0] + 2.6, boardAt[1] + TOP, boardAt[2] + 2.6],
  panels: [{
    kind: 'partition', surface: 'metal', build: 'woodPost', storey: 0, center: [boardAt[0], boardAt[1] + TOP / 2, boardAt[2]], half: [1.86, TOP / 2, 2.44], yaw: 0.0367, pitch: 0,
    health: 1e6, mass: 4000, supports: [], need: 0, outline: null, opening: null,
  }],
};

/** Puts the board into a world, or takes it out. Both the host and the client's prediction call this, and it only acts on a change. */
export function settle(world: PanelStore & { panelBase(id: number): number | undefined }, standing: boolean) {
  const base = world.panelBase(BOARD);
  if (base !== undefined && world.hiddenHp?.has(base) === standing) placePanels(world, BOARD, [0], standing);
}
