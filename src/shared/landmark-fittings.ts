import type { CompiledBuilding } from './city.ts';
import { landmarkSizes } from './landmark-sizes.ts';

const byHouse = new Map<number, number[][]>();
for (const row of landmarkSizes) {
  if (!byHouse.has(row[0])) byHouse.set(row[0], []);
  byHouse.get(row[0])!.push(row);
}

// A pair of pump cabinets shares a canopy post. A menu shares its
// pedestal. Each leaves with its owner, just like a chair back.
export function addFittings(building: CompiledBuilding) {
  const items = byHouse.get(building.id);
  if (!items) return;
  for (const [, id, u, v, w, a, b, d] of items) {
    const owner = building.panels[id];
    if (!owner) continue;
    const { center: [x, y, z], yaw } = owner;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    (owner.furniture ??= []).push({
      center: [x + u*c + w*s, y + v, z + w*c - u*s],
      half: [a, b, d], yaw, surface: building.id === 1965 && id !== 143 ? 'wood' : 'metal',
    });
  }
}
