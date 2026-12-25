import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { gameName } from '../../../../content/names.ts';
import { g } from './levels.mjs';
import { layout, sources } from './forecourts.mjs';
import { loadCityTile, tilesNear } from '../../../../src/shared/city-load.ts';
import { World } from '../../../../src/sim/world.ts';
import { readMeshes } from '../../../../src/client/world/buildings/mesh-file.ts';

const index = JSON.parse(readFileSync('assets/built/city/buildings/index.json'));
function read(file) {
  const b = readFileSync('assets/built/city/buildings/' + file);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
function model(slug) {
  return JSON.parse(readFileSync(new URL('../strip-' + slug + '/hero.json', import.meta.url)));
}
// The models are made on the Mac and are not in the repository.
const made = Object.keys(sources).every((key) => existsSync(new URL('../strip-' + key + '/model.glb', import.meta.url)));
test('all mapped storefronts use the shared aliases in the compiled GLB', { skip: !made && 'no model.glb here' }, () => {
  for (const [key, real] of Object.entries(sources)) {
    const buf = readFileSync(new URL('../strip-' + key + '/model.glb', import.meta.url));
    const document = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)));
    assert.equal(model(key).name, gameName(real));
    assert(
      document.nodes.some((n) => n.name === gameName(real)),
      key,
    );
  }
});
for (const [key, plan] of Object.entries(layout))
  test(key + ' access from mapped street', () => {
    const {
      origin: [X, Y, Z],
    } = model(key);
    const w = new World(
      tilesNear(index, X, Z, 110).flatMap((n) => loadCityTile(read('tiles/' + n + '.bin')).buildings),
      g,
    );
    const { near } = readMeshes(read('heroes/strip-' + key + '.mesh'));
    const grid = new Map();
    // Check coverage after packing. Reject grids that only share corners but contain no faces.
    for (let i = 0; i < near.index.length; i += 3) {
      const points = [0, 1, 2].map((k) => {
        const j = near.index[i + k] * 3;
        return [near.position[j] + X, near.position[j + 1] + Y, near.position[j + 2] + Z];
      });
      if (!points.every(([x, , z]) => Math.abs(x - Math.round(x)) < 0.002 && Math.abs(z - Math.round(z)) < 0.002))
        continue;
      const x = Math.round(Math.min(...points.map((p) => p[0]))),
        z = Math.round(Math.min(...points.map((p) => p[2])));
      const tag = x + ',' + z;
      const corners = grid.get(tag) ?? { triangles: 0 };
      for (const [a, b, c] of points) corners[Math.round(a - x) + 2 * Math.round(c - z)] = b;
      corners.triangles++;
      grid.set(tag, corners);
    }
    let gaps = [],
      obstacles = [],
      count = 0,
      patches = 0;
    for (const road of plan.roads)
      for (let i = 1; i < road.length; i++) {
        const [x, z] = road[i - 1],
          [u, v] = road[i],
          dx = u - x,
          dz = v - z,
          L = Math.hypot(dx, dz);
        for (let j = 0; j <= Math.ceil(4 * L); j++)
          for (let q = -8; q <= 8; q++) {
            const t = j / Math.ceil(4 * L),
              a = x + t * dx - (q * 0.2 * dz) / L,
              b = z + t * dz + (q * 0.2 * dx) / L;
            count++;
            if (!['asphalt', 'concrete', 'brick', 'tile', 'wood', 'metal'].includes(g.surfaceAt(a, b, 'ground'))) {
              patches++;
              const ix = Math.floor(a),
                iz = Math.floor(b);
              const t = grid.get(ix + ',' + iz),
                s = a - ix,
                r = b - iz;
              if (!t || t.triangles < 2) {
                gaps.push([a, b]);
                continue;
              }
              const y =
                s + r <= 1
                  ? t[0] * (1 - s - r) + t[1] * s + t[2] * r
                  : t[3] * (s + r - 1) + t[1] * (1 - r) + t[2] * (1 - s);
              if (!(y >= g.heightAt(a, b, 'ground') + 0.002)) gaps.push([a, b, y, g.heightAt(a, b, 'ground')]);
            }
            if (q === 0) {
              const y = w.groundHeight(a, b, g.heightAt(a, b, 'ground') + 0.48);
              if (w.blocked(a, y, b, 1.07, 1.83)) obstacles.push([a, b]);
            }
          }
      }
    console.log(key, {
      count,
      patches,
      gaps: gaps.length,
      obstacles: obstacles.length,
      first: obstacles[0],
      last: obstacles.at(-1),
    });
    assert.equal(gaps.length, 0, 'uncovered ' + gaps[0]);
    assert.equal(obstacles.length, 0, 'obstruction ' + obstacles[0]);
  });

// Test the rendered triangles rather than treating a wall's collision opening as visibility.
import * as T from 'three';
for (const key of Object.keys(layout))
  test(key + ' has a clear view beyond the mullions', () => {
    const { origin } = model(key),
      { windows } = JSON.parse(readFileSync(new URL('../strip-' + key + '/site.json', import.meta.url)));
    const packed = readMeshes(read('heroes/strip-' + key + '.mesh'));
    const pieces = [packed.near, packed.inside].map((mesh) => {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(mesh.position, 3));
      geo.setIndex(new T.BufferAttribute(mesh.index, 1));
      return new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    });
    let deepest = 0;
    for (const [owner, where, yaw, width] of windows) {
      const inside = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      for (const offset of [-0.27, 0.18]) {
        const start = new T.Vector3(...where).sub(new T.Vector3(...origin));
        start.x += Math.cos(yaw) * width * offset;
        start.z -= Math.sin(yaw) * width * offset;
        start.y -= 0.175;
        start.addScaledVector(inside, -0.34);
        const ray = new T.Raycaster(start, inside);
        const hit = ray.intersectObjects(pieces, false)[0];
        if (hit) deepest = Math.max(deepest, hit.distance - 0.34);
      }
    }
    console.log(key, 'deepest unoccluded sightline', deepest.toFixed(2), 'm');
    for (const o of pieces) {
      o.geometry.dispose();
      o.material.dispose();
    }
    assert(deepest > 3.5);
  });
