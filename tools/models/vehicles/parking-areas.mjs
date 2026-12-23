// Read computed positions too (e.g. the stadium and restaurant use local coordinates).
import { CAMPAIGN, loadMission } from '../../../content/missions/index.ts';

const zones = [];
for (const id of CAMPAIGN) {
  const { start, areas } = await loadMission(id);
  for (const { center: [x, , z], radius } of [{ center: start, radius: 40 }, ...Object.values(areas)]) {
    zones.push([x, z, 120 + radius]);
  }
}
console.log(JSON.stringify(zones));
