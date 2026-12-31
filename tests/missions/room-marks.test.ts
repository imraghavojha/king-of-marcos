import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { marks } from '../../tools/furniture/marks.ts';
import { INDEX_PATH, readCityTile, loadCityTile, tilePath, panelCovers } from '../../src/shared/city-load.ts';
import { missionTiles } from '../../src/shared/mission-tiles.ts';
import { World } from '../../src/sim/world.ts';
import { appendStructures } from '../../src/sim/structures.ts';
import type { CityIndex, CompiledBuilding } from '../../src/shared/city.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { STEP } from '../../src/shared/over.ts';

function indoors(b: CompiledBuilding, [x, y, z]: Vec3) {
  return b.panels.some((p) => {
    if (p.kind !== 'floor' || Math.abs(p.center[1] + p.half[1] - y) > STEP) return false;
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      dx = x - p.center[0],
      dz = z - p.center[2];
    return panelCovers(p, dx * c - dz * s, dx * s + dz * c);
  });
}

// A mark that was open must still be accessible from outside a person's own
// footprint. Test both ways on the same floor, with the actual radius and step.
function accessible(w: World, [x, y, z]: Vec3, r: number) {
  const todo = [[0, 0]],
    seen = new Set<number>();
  while (todo.length) {
    const [i, j] = todo.pop()!,
      key = i * 100 + j;
    if (seen.has(key)) continue;
    seen.add(key);
    const X = x + i * 0.15,
      Z = z + j * 0.15;
    if (w.blocked(X, y, Z, r, 1.72) || Math.abs(w.groundHeight(X, Z, y + STEP) - y) > STEP) continue;
    if (i * i + j * j >= 100) return true;
    todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return false;
}

test(
  'campaign starts, checkpoints, people, patrols and spawn marks still have an approach past the furniture',
  { skip: !existsSync('assets/built/' + INDEX_PATH) },
  async () => {
    const index: CityIndex = JSON.parse(readFileSync('assets/built/' + INDEX_PATH, 'utf8'));
    let tested = 0,
      reserved = 0;
    const wrong: string[] = [];
    for (const id of CAMPAIGN) {
      const m = await loadMission(id),
        points = marks(m);
      for (const name of missionTiles(index, m)) {
        if (
          !index.buildings.some(
            (b) => b.tile === name && points.some(({ at }) => at.every((v, k) => v >= b.min[k] - 0.4 && v <= b.max[k] + 0.4)),
          )
        )
          continue;
        const data = Uint8Array.from(readFileSync('assets/built/' + tilePath(name))).buffer;
        const { buildings } = loadCityTile(data);
        appendStructures(buildings, m);
        for (const b of buildings) {
          if (!index.buildings[b.id] || !b.panels.some((p) => p.furnishing || p.furniture?.some((f) => !f.rail))) continue;
          const local = points.filter(({ at }) => at.every((v, k) => v >= b.min[k] - 0.4 && v <= b.max[k] + 0.4) && indoors(b, at));
          if (!local.length) continue;
          const w = new World([b]),
            raw = readCityTile(data).buildings.find((o) => o.id === b.id)!;
          const before = new World([raw]);
          for (const { at, who, radius, settled, area } of local) {
            if (settled) {
              reserved++;
              continue;
            }
            tested++;
            if (area) {
              let open = false;
              for (let i = -area; !open && i <= area; i += 0.5)
                for (let j = -area; !open && j <= area; j += 0.5) {
                  const point: Vec3 = [at[0] + i, at[1], at[2] + j];
                  open = Math.hypot(i, j) <= area && indoors(b, point) && accessible(w, point, radius);
                }
              if (!open) wrong.push(who + ' no accessible point in area');
              continue;
            }
            const blocked = w.blocked(...at, radius, 1.72),
              hit = blocked ? w.boxes[w.stopped] : null;
            if (hit?.panel.furnishing && hit.panel.kind !== 'rail') wrong.push(who + ' in ' + b.name + '/' + hit.id);
            else if (!accessible(w, at, radius) && accessible(before, at, radius)) wrong.push(who + ' cut off in ' + b.name);
          }
        }
      }
    }
    console.log({ tested, reserved });
    assert.ok(tested > 0);
    assert.deepEqual(wrong, []);
  },
);
