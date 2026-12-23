import { isFlat, type BuildId, type Panel } from '../../../src/shared/city.ts';
import type { SurfaceId } from '../../../src/shared/types.ts';

/**
 * How strong and heavy each construction is. `health` is per square metre of face, so a big panel takes more to bring
 * down. For scale: a rifle round does about 60 and a grenade about 900 at its centre.
 */
export const BUILD_FACTS: Record<BuildId, { surface: SurfaceId; health: number; density: number }> = {
  studSiding: { surface: 'wood', health: 38, density: 38 },
  studBrick: { surface: 'brick', health: 75, density: 210 },
  studStone: { surface: 'limestone', health: 85, density: 250 },
  studStucco: { surface: 'stucco', health: 45, density: 60 },
  brick: { surface: 'brick', health: 150, density: 420 },
  limestone: { surface: 'limestone', health: 210, density: 700 },
  block: { surface: 'concrete', health: 130, density: 260 },
  concrete: { surface: 'concrete', health: 320, density: 480 },
  tiltUp: { surface: 'concrete', health: 240, density: 400 },
  metalSheet: { surface: 'metal', health: 40, density: 18 },
  glass: { surface: 'glass', health: 6, density: 15 },
  curtainWall: { surface: 'glass', health: 14, density: 40 },
  woodDoor: { surface: 'wood', health: 30, density: 20 },
  metalDoor: { surface: 'metal', health: 90, density: 35 },
  rollDoor: { surface: 'metal', health: 45, density: 16 },
  woodFloor: { surface: 'wood', health: 45, density: 60 },
  slab: { surface: 'concrete', health: 260, density: 380 },
  trussShingle: { surface: 'wood', health: 32, density: 55 },
  trussTile: { surface: 'tile', health: 40, density: 95 },
  trussMetal: { surface: 'metal', health: 34, density: 40 },
  steelDeck: { surface: 'concrete', health: 80, density: 90 },
  drywall: { surface: 'drywall', health: 16, density: 28 },
  steelColumn: { surface: 'metal', health: 900, density: 300 },
  woodPost: { surface: 'wood', health: 260, density: 90 },
  railing: { surface: 'metal', health: 30, density: 14 },
};

export function panelArea(p: Pick<Panel, 'kind' | 'half' | 'outline' | 'opening'>): number {
  let area = 4 * p.half[0] * p.half[isFlat(p.kind) ? 2 : 1];
  if (p.outline) {
    area = 0;
    for (let i = 0; i < p.outline.length; i += 2) {
      const j = (i + 2) % p.outline.length;
      area += (p.outline[i] * p.outline[j + 1] - p.outline[j] * p.outline[i + 1]) / 2;
    }
    area = Math.abs(area);
  }
  if (p.opening) area -= (p.opening[2] - p.opening[0]) * (p.opening[3] - p.opening[1]);
  return Math.max(area, 0.05);
}

type Given = Pick<Panel, 'kind' | 'build' | 'center' | 'half'> & Partial<Panel>;
/** Fills in whatever follows from the construction and the size. */
export function makePanel(p: Given): Panel {
  const facts = BUILD_FACTS[p.build];
  const full = { yaw: 0, pitch: 0, storey: 0, supports: [], need: 0.4, outline: null, opening: null, surface: facts.surface, ...p };
  const area = panelArea(full);
  return {
    ...full,
    health: p.health ?? Math.min(Math.max(Math.round(facts.health * area), 4), 65535),
    mass: p.mass ?? Math.min(Math.max(Math.round(facts.density * area), 1), 65535),
  };
}
