import * as T from 'three/webgpu';
import { render, surface } from '../../../../src/client/render/api.ts';

// In each healthy storey the slab and ceiling hide all but adjacent levels. Keep
// original ranges for the city worker, including holes made while unloaded.
export function floorVisibility(ctx, id, site, broken) {
  const cache = new Map(),
    live = new Set(),
    fixed = new Set(site.protected);
  let previous = -1,
    revision = -1,
    age = 0;
  const level = (y) => {
    let i = 0;
    while (i + 1 < site.levels.length && y >= site.levels[i + 1] - 0.25) i++;
    return i;
  };
  function restore(g, source) {
    const { index, ranges } = source;
    for (const p of broken) index.fill(0, ranges[p * 2], ranges[p * 2] + ranges[p * 2 + 1]);
    g.index.array.set(index);
    g.index.needsUpdate = true;
    g.setDrawRange(0, index.length);
    g.userData.ranges = ranges;
  }
  return {
    update(dt) {
      age += dt;
      const n = level(ctx.camera.position.y);
      if (previous === n && revision === broken.size && age < 0.22) return;
      age = 0;
      previous = n;
      revision = broken.size;
      live.clear();
      ctx.scene.traverse((obj) => {
        const g = obj.geometry,
          r = g?.userData.ranges;
        if (
          !r ||
          r.length !== 2 * site.floors.length ||
          g.getAttribute('slot')?.array[0] !== id ||
          obj.castShadow ||
          (!cache.has(g) && !r[site.protected[0] * 2 + 1])
        )
          return;
        live.add(g);
        let saved = cache.get(g);
        if (!saved) {
          saved = { index: g.index.array.slice(), ranges: r, level: -1 };
          cache.set(g, saved);
        }
        if (saved.level === n && saved.count === broken.size) return;
        saved.level = n;
        saved.count = broken.size;
        const ranges = new Uint32Array(r.length),
          all = saved.index;
        let size = 0;
        for (let j = 0; j < site.floors.length; j++) {
          ranges[j * 2] = size;
          // Include two adjacent plates in stairwells and the exposed spine after collapse.
          if (!broken.has(j) && (Math.abs(site.floors[j] - n) <= 2 || (broken.size > 0 && fixed.has(j)))) {
            ranges[2 * j + 1] = saved.ranges[j * 2 + 1];
            size += ranges[j * 2 + 1];
          }
        }
        const part = g.index.array;
        for (let i = 0; i < ranges.length; i += 2)
          if (ranges[i + 1]) part.set(all.subarray(saved.ranges[i], saved.ranges[i] + ranges[i + 1]), ranges[i]);
        g.index.clearUpdateRanges();
        g.index.addUpdateRange(0, size);
        g.index.needsUpdate = true;
        g.setDrawRange(0, size);
        g.userData.ranges = ranges;
      });
      for (const g of cache.keys()) if (!live.has(g)) cache.delete(g);
    },
    dispose() {
      for (const [g, s] of cache) restore(g, s);
      cache.clear();
    },
  };
}

// Reusable particles, one geometry and material for all bursts. The stage calls
// warn(stage) in advance. Open elevations emit paper, wallboard, water and sparks.
export function failureEffects(parent, site, world, id, camera) {
  const capacity = 310,
    particles = [],
    matrix = new T.Object3D(),
    color = new T.Color();
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), surface(new T.MeshStandardNodeMaterial({ roughness: 0.95 })), capacity);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  // A soft particulate veil hangs in the air after the first chips have fallen.
  const rgba = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    const x = ((i % 64) - 31.5) / 32,
      y = ((i >> 6) - 31.5) / 32;
    rgba.set(
      [255, 255, 255, Math.round(255 * Math.max(0, 1 - x * x - y * y) ** 2 * (0.85 + 0.13 * Math.sin(i * 0.53)))],
      i * 4,
    );
  }
  const feather = new T.DataTexture(rgba, 64, 64);
  feather.needsUpdate = true;
  feather.magFilter = T.LinearFilter;
  const haze = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicNodeMaterial({ map: feather, color: 0xb8a387, transparent: true, opacity: 0.073, depthWrite: false }),
    capacity,
  );
  haze.count = 0;
  haze.frustumCulled = false;
  haze.renderOrder = 31;
  const sparks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardNodeMaterial({ emissive: 0xff9739, emissiveIntensity: 2600 }),
    capacity,
  );
  sparks.count = 0;
  sparks.frustumCulled = false;
  parent.add(mesh, haze, sparks);
  const origin = world?.boxes.findIndex((box) => box.b === id) ?? -1;
  let seed = 913,
    sequence = 0;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function burst(position, kind, count, angle = 0) {
    const [x, y, z] = position;
    for (let j = 0; j < count; j++) {
      const v = rand() * 3 + 1,
        az = angle + rand() - 0.5;
      const [w, h, d, rgb, life] = [
        [0.218, 0.006, 0.293, j % 4 ? 0xe4e0cc : 0xaac5c0, 5],
        [0.58, 0.038, 0.6, 0xb6aea0, 3],
        [0.018, 0.086, 0.018, 0x82cbe3, 1.18],
        [0.018, 0.12, 0.018, 0xff9c35, 0.58],
        [0.018, 0.012, 0.02, 0x968474, 2.55],
      ][kind];
      const p = {
        x: x + (rand() - 0.5) * (kind === 4 ? 2.4 : 0.7),
        y: y + rand() * 0.58,
        z: z + (rand() - 0.5) * 0.54,
        vx: Math.cos(az) * v,
        vy: rand() * 3,
        vz: Math.sin(az) * v,
        age: -rand() * (kind === 2 ? 3 : 0.62),
        life,
        w,
        h,
        d,
        rgb,
        kind,
      };
      if (kind === 4) {
        p.vx *= 0.08;
        p.vz *= 0.08;
        p.vy = -0.7;
      }
      particles[sequence++ % capacity] = p;
    }
  }
  function warn(step) {
    const floor = [10, 9, 10, 8, 6, 5, 1][step];
    if (floor === undefined) return;
    for (let c of ['A', 'B']) {
      const [x, y, z] = site.places['Core ' + c + ' landing ' + floor];
      burst([x, y + 2.56, z], 4, 63);
    }
  }
  function breach(panels) {
    let picked = 0;
    for (const index of panels) {
      const panel =
        origin >= 0
          ? world.boxes[origin + index]?.panel
          : site.breachPoints?.[index]
            ? { center: site.breachPoints[index], kind: 'wall', storey: site.floors[index] }
            : null;
      if (!panel || !['wall', 'window'].includes(panel.kind) || panel.storey < 2) continue;
      const [x, y, z] = panel.center,
        a = Math.atan2(z - site.pivot[2], x - site.pivot[0]);
      burst(panel.center, 0, 16, a);
      burst(panel.center, 1, 3, a);
      burst(panel.center, 2, 36, a);
      burst(panel.center, 3, 14, a);
      render.lights.flash({ position: panel.center, color: 0xff943e, candela: 740, radius: 5, seconds: 0.38 });
      if (++picked === 3) break;
    }
  }
  function update(dt) {
    let i = 0,
      dust = 0,
      flash = 0;
    for (const p of particles) {
      p.age += dt;
      const t = p.age;
      if (t < 0 || t > p.life) continue;
      const flutter = p.kind === 0;
      matrix.position.set(
        p.x + p.vx * t + (flutter ? Math.sin(5 * t) : 0),
        p.y + p.vy * t - (flutter ? 0.95 : p.kind === 4 ? 0.49 : 4.905) * t * t,
        p.z + p.vz * t + (flutter ? Math.cos(4 * t) : 0),
      );
      if (p.kind === 4 && dust < 48) {
        const r = (0.23 + 0.62 * t) * Math.min(1, (p.life - t) * 1.7);
        matrix.scale.set(r, r, 1);
        matrix.quaternion.copy(camera.quaternion);
        matrix.updateMatrix();
        haze.setMatrixAt(dust++, matrix.matrix);
      }
      matrix.rotation.set(p.kind === 2 ? 0.15 : 4 * t, t * 2.11, p.kind === 3 ? t * 6 : t);
      matrix.scale.set(p.w, p.h, p.d).multiplyScalar(Math.min(1, (p.life - t) * 4));
      matrix.updateMatrix();
      if (p.kind === 3) {
        sparks.setMatrixAt(flash++, matrix.matrix);
        continue;
      }
      mesh.setMatrixAt(i, matrix.matrix);
      mesh.setColorAt(i++, color.setHex(p.rgb).multiplyScalar(p.kind === 3 ? 6 : 1));
    }
    sparks.count = flash;
    haze.count = dust;
    if (dust) haze.instanceMatrix.needsUpdate = true;
    if (flash) sparks.instanceMatrix.needsUpdate = true;
    mesh.count = i;
    if (i) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }
  return {
    update,
    breach,
    warn,
    reset() {
      particles.length = sequence = mesh.count = haze.count = sparks.count = 0;
    },
    dispose() {
      feather.dispose();
      haze.material.dispose();
      haze.dispose();
      sparks.material.dispose();
      sparks.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}

// The city pane is front-facing. Its clear reverse used to expose unattenuated
// daylight to a camera metering for the banquet floor. Apply a blue-grey solar
// transmission filter inside, following the nine real glazing panels.
export function banquetGlazing(root, site, broken) {
  const material = new T.MeshBasicNodeMaterial({
    // Calibrated at 11.3 overcast from the banquet camera, before tone mapping.
    color: 0x0e2845,
    opacity: 0.988,
    depthTest: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const panes = new T.InstancedMesh(new T.PlaneGeometry(2.884, 2.42), material, site.glazing.length);
  panes.renderOrder = 33;
  panes.frustumCulled = false;
  panes.visible = false;
  panes.name = 'Kellam interior solar glass';
  root.add(panes);
  const temp = new T.Object3D(),
    origin = new T.Vector3().fromArray(site.places.Banquet);
  return {
    update(eye, lean) {
      panes.visible = Math.abs(eye.y - origin.y) < 4.8 && eye.distanceToSquared(origin) < 32 * 32;
      if (!panes.visible) return;
      panes.count = 0;
      for (const { panel, center, yaw } of site.glazing) {
        if (broken.has(panel)) continue;
        temp.position.fromArray(center);
        temp.position.x += lean * (center[1] - site.pivot[1]);
        temp.rotation.y = yaw;
        temp.updateMatrix();
        panes.setMatrixAt(panes.count++, temp.matrix);
      }
      panes.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      panes.removeFromParent();
      panes.dispose();
      panes.geometry.dispose();
      material.dispose();
    },
  };
}
