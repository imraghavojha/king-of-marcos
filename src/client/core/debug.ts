import * as THREE from 'three/webgpu';
import { ANIMS, UNITS } from '../../shared/constants.ts';
import type { ClientContext } from './context.ts';

/** `?debug=bodies` draws plain shapes for people, so play can be tested before the real models load. */
export function debugBodies(ctx: ClientContext) {
  const mesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 1.2, 4, 10).translate(0, 0.88, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 3000);
  mesh.frustumCulled = false;
  const me = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.2, 4, 10).translate(0, 0.84, 0), new THREE.MeshStandardMaterial({ color: 0x35507a }));
  ctx.scene.add(mesh, me);
  if (!ctx.draw) {
    const sun = new THREE.DirectionalLight(0xfff1dc, 3);
    sun.position.set(40, 60, 20);
    ctx.scene.add(sun, new THREE.HemisphereLight(0xbcd0e6, 0x5a5348, 2));
    ctx.scene.background = new THREE.Color(0x9fb4c8);
  }
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), lying = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), up = new THREE.Quaternion();
  const at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), death = ANIMS.indexOf('death');
  return () => {
    const s = ctx.snapshot?.soldiers;
    if (s) {
      for (let i = 0; i < s.count; i++) {
        const dead = s.anim[i] === death;
        mesh.setMatrixAt(i, matrix.compose(at.set(s.x[i], s.y[i] + (dead ? 0.25 : 0), s.z[i]), dead ? lying : up, one));
        mesh.setColorAt(i, color.setHSL((s.unit[i] / UNITS.length + 0.02) % 1, dead ? 0.15 : 0.6, dead ? 0.2 : 0.45));
      }
      mesh.count = s.count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (ctx.local) { me.position.fromArray(ctx.local.position); me.scale.y = ctx.local.state.stance === 'crouch' ? 0.7 : 1; }
  };
}
