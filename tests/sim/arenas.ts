import { CHARACTERS } from '../../src/shared/constants.ts';
import type { CompiledBuilding, Panel } from '../../src/shared/city.ts';
import type { SessionConfig, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/index.ts';
export const config = (seed = 123, n = 1): SessionConfig => ({
  seed,
  mission: 'arena',
  players: CHARACTERS.slice(0, n).map((character, id) => ({ id, character, name: '' })),
});
export const arena = (m: Partial<Mission> = {}): Mission => ({
  id: 'arena',
  start: [0, 0, 0],
  areas: {},
  objectives: [],
  ...m,
});
export const wall = (center: Vec3, half: Vec3 = [3, 1.5, 0.09], p: Partial<Panel> = {}): Panel => ({
  kind: 'wall',
  build: 'studBrick',
  surface: 'brick',
  center,
  half,
  yaw: 0,
  pitch: 0,
  storey: 0,
  health: 125,
  mass: 150,
  supports: [],
  need: 0.5,
  outline: null,
  opening: null,
  ...p,
});
export const building = (...panels: Panel[]): CompiledBuilding => ({
  id: 6,
  name: null,
  enterable: true,
  hero: true,
  min: [-20, 0, -20],
  max: [20, 6, 20],
  panels,
});
