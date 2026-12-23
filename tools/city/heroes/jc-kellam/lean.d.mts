import type { World, Effects } from '../../../../src/sim/world.ts';

export interface KellamSite {
  pivot: number[];
  protected: number[];
  stages: { name: string; ids: number[] }[];
}
export function applyStage(world: World, fx: Effects, buildingId: number, site: KellamSite, stage: number): void;
export function leanWorld(world: World, buildingId: number, site: KellamSite, amount: number): void;
export function stageLean(stage: number): number;
