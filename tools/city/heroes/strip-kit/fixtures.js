import * as T from 'three/webgpu';
import { attribute, instanceIndex, positionLocal, vec3, float } from 'three/tsl';
import { finishes } from './finishes.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { environment, moving, render } from '../../../../src/client/render/api.ts';

// A single articulated mesh, repeated with different plumage and head timing.
export function flockGeometry() {
  const parts = [];
  function shape(x, y, z, w, h, d, color, angle = 0, head = false) {
    const s = new T.SphereGeometry(1, w > 0.09 ? 10 : 7, w > 0.09 ? 7 : 4);
    s.scale(w, h, d);
    s.rotateZ(angle);
    s.translate(x, y, z);
    const n = s.attributes.position.count,
      c = new T.Color(color),
      tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(tint, 3 * i);
    s.setAttribute('color', new T.BufferAttribute(tint, 3));
    s.setAttribute('peck', new T.BufferAttribute(new Float32Array(n).fill(+head), 1));
    parts.push(s);
  }
  for (const q of [-1, 1]) {
    shape(-0.02, 0.097, q * 0.052, 0.011, 0.094, 0.011, 0xe2a045);
    shape(0.015, 0.015, q * 0.052, 0.067, 0.012, 0.019, 0xd69949);
    shape(-0.235, 0.325, q * 0.045, 0.154, 0.044, 0.035, 0x453733, -0.79);
  }
  shape(0, 0.245, 0, 0.201, 0.147, 0.138, 0xdcb07b);
  for (const q of [-1, 1]) {
    shape(-0.05, 0.25, q * 0.1, 0.152, 0.079, 0.054, 0xa66535, 0.24);
    for (let i = 0; i < 4; i++)
      shape(-0.135 + 0.03 * i, 0.28 - 0.02 * i, q * 0.141, 0.087, 0.017, 0.014, 0xf0ca84, 0.33);
  }
  shape(0.114, 0.33, 0, 0.103, 0.143, 0.091, 0xe0bb83, -0.38);
  shape(0.162, 0.421, 0, 0.071, 0.097, 0.066, 0xead6b1, -0.21, true);
  shape(0.192, 0.482, 0, 0.072, 0.069, 0.067, 0xeec99b, 0, true);
  for (let i = 0; i < 4; i++)
    shape(0.143 + 0.026 * i, 0.543, 0, 0.02, 0.026 + 0.014 * Math.sin(i), 0.017, 0xcd3428, 0, true);
  shape(0.254, 0.476, 0, 0.05, 0.017, 0.025, 0xffae40, -0.2, true);
  for (const q of [-1, 1]) {
    shape(0.218, 0.493, q * 0.059, 0.011, 0.012, 0.009, 0x20170f, 0, true);
    shape(0.232, 0.436, q * 0.018, 0.016, 0.036, 0.013, 0xbe291a, 0, true);
  }
  const geo = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 });
  const bend = (t) => {
    const a = t.mul(2.1).add(float(instanceIndex).mul(4.1));
    const b = a.sin().add(a.mul(2.63).sin().mul(0.32)).smoothstep(0.4, 1.22).mul(attribute('peck', 'float'));
    return positionLocal.add(vec3(b.mul(0.063), b.mul(-0.113), b.mul(0.018)));
  };
  material.positionNode = moving(bend(environment.time), bend(environment.timePrevious));
  return { geo, material };
}

export function fixtures(ctx) {
  const frame = new T.Object3D(),
    flat = new T.PlaneGeometry(1, 1);
  const materials = finishes(ctx.tier);
  let hens;
  const meshes = [],
    batches = [];
  const off = render.addPass({
    name: 'Shop fronts',
    stage: 'beforeOpaque',
    render({ camera }) {
      for (const group of batches) {
        const { panes, flock, steel } = group;
        if (steel) steel.visible = steel.count > 0 && steel.boundingSphere.distanceToPoint(camera.position) < 23;
        if (flock) flock.visible = group.present && camera.position.distanceToSquared(flock.position) < 42 ** 2;
        if (panes)
          panes.visible =
            panes.count > 0 &&
            panes.boundingSphere.distanceToPoint(camera.position) < (ctx.tier === 'low' ? 75 : 128);
      }
    },
  });
  function add(site) {
    const windows = site.windows ?? [],
      actors = site.actors ?? [];
    let panes, flock;
    if (windows.length) {
      // Damage compacts the matrix buffer. Keep the impact pattern tied
      // to the original owner's slot, independent of other broken panes.
      const geo = flat.clone();
      geo.setAttribute('impact', new T.InstancedBufferAttribute(new Float32Array(windows.length), 1));
      panes = new T.InstancedMesh(geo, materials.glass, windows.length);
      panes.renderOrder = 10;
      ctx.scene.add(panes);
      meshes.push(panes);
    }
    if (actors.length) {
      hens ??= flockGeometry();
      flock = new T.InstancedMesh(hens.geo, hens.material, 3);
      const [, , pos, yaw] = actors[0];
      flock.position.fromArray(pos);
      flock.rotation.y = yaw;
      for (let i = 0; i < 3; i++) {
        frame.position.set(0, 0, (i - 1) * 0.79);
        frame.rotation.set(0, [1.23, -0.86, 1.65][i], 0);
        frame.scale.setScalar([1.12, 0.99, 1.1][i]);
        frame.updateMatrix();
        flock.setMatrixAt(i, frame.matrix);
        flock.setColorAt(i, new T.Color([0xfff4df, 0x936a53, 0xfdd5a8][i]));
      }
      ctx.scene.add(flock);
      meshes.push(flock);
    }
    const steel = site.metal?.length ? new T.InstancedMesh(flat, materials.metal, site.metal.length) : null;
    if (steel) {
      ctx.scene.add(steel);
      meshes.push(steel);
    }
    const batch = { panes, flock, steel, present: true };
    if (panes || flock || steel) batches.push(batch);
    return (broken) => {
      if (flock) batch.present = !broken.has(actors[0][0]);
      if (steel) {
        steel.count = 0;
        for (const [owner, pos, yaw, w, h] of site.metal) {
          if (broken.has(owner)) continue;
          frame.position.fromArray(pos);
          frame.rotation.set(0, yaw, 0);
          frame.scale.set(w, h, 1);
          frame.updateMatrix();
          steel.setMatrixAt(steel.count++, frame.matrix);
        }
        steel.instanceMatrix.needsUpdate = true;
        steel.computeBoundingSphere();
      }
      if (!panes) return;
      frame.rotation.set(0, 0, 0);
      panes.count = 0;
      let order = 0;
      for (const [owner, pos, yaw, w, h] of windows) {
        const damaged = order++ % 13 === 3;
        if (broken.has(owner)) continue;
        frame.position.fromArray(pos);
        frame.rotation.y = yaw;
        frame.scale.set(w, h, 1);
        frame.updateMatrix();
        panes.geometry.attributes.impact.setX(panes.count, +damaged);
        panes.setMatrixAt(panes.count++, frame.matrix);
      }
      panes.geometry.attributes.impact.needsUpdate = true;
      panes.instanceMatrix.needsUpdate = true;
      panes.computeBoundingSphere();
    };
  }
  return {
    add,
    dispose() {
      off();
      for (const o of meshes) {
        if (o.geometry.attributes.impact) o.geometry.dispose();
        o.removeFromParent();
        o.dispose();
      }
      flat.dispose();
      materials.dispose();
      hens?.geo.dispose();
      hens?.material.dispose();
    },
  };
}
