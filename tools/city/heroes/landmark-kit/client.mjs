import { mirrors } from '../dorm-kit/reflections.mjs';
import tower from '../dorm-kit/tower.jpg?inline';
import suite from '../dorm-kit/san-jacinto.jpg?inline';
// An optional city companion. Only occupied showcase windows near the eye use point lights.
// The base .mesh also includes emissive fixtures and detailed storefront interiors.
import { render } from '../../../../src/client/render/api.ts';
import lamps from './lights.json';
export function install(ctx) {
  let lastX,
    lastZ,
    enabled = true;
  const lit = new Map();
  const vanities = mirrors(ctx, { tower, 'san-jacinto': suite });
  function update() {
    vanities.update();
    const { x, z } = ctx.camera.position,
      cx = Math.round(x / 5),
      cz = Math.round(z / 5);
    if (cx === lastX && cz === lastZ) return;
    lastX = cx;
    lastZ = cz;
    const ranked = enabled
      ? lamps
          .map((p, i) => [i, (p[0] - x) ** 2 + (p[2] - z) ** 2])
          .filter((v) => v[1] < 33 ** 2)
          .sort((a, b) => a[1] - b[1])
          .slice(0, 12)
      : [];
    const keep = new Set(ranked.map(([i]) => i));
    for (const [i, l] of lit)
      if (!keep.has(i)) {
        l.remove();
        lit.delete(i);
      }
    for (const [i] of ranked)
      if (!lit.has(i)) {
        const [x, y, z, candela, radius, color] = lamps[i];
        lit.set(i, render.lights.add({ position: [x, y, z], color, candela, radius }));
      }
  }
  function power(on) {
    enabled = on;
    vanities.power(on);
    lastX = undefined;
    update();
  }
  update();
  return {
    name: 'landmark-windows',
    init() {},
    update,
    power,
    dispose() {
      power(false);
      vanities.dispose();
    },
  };
}
