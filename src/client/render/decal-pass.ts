import * as THREE from 'three/webgpu';
import { DECAL_PARTS, type Decals } from './decals.ts';
import { octDecode, type Gpu } from './gpu.ts';
import { surfaceNoise } from './noise.ts';
import type { Screen } from './screen.ts';
import { tsl, type Node } from './tsl.ts';
import { frame } from './uniforms.ts';

const { Fn, If, attribute, context, textureLoad, ivec2, int, vec2, vec3, vec4, float, mix, smoothstep, positionGeometry, screenCoordinate, property, cameraViewMatrix } = tsl;

const ACROSS = 32, ROWS = 256;

/** Turns a vector by a quaternion. */
const spin = (q: Node, v: Node): Node => v.add(q.xyz.cross(q.xyz.cross(v).add(v.mul(q.w))).mul(2));

/** Draws all marks as boxes that repaint whatever fixed surface they contain, lit like everything else. */
export class DecalPass {
  private readonly scene = new THREE.Scene(); private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly ids: THREE.InstancedBufferAttribute; private readonly sheet: THREE.DataTexture;
  private version = -1; private readonly gpu: Gpu; private readonly decals: Decals; private material: THREE.MeshPhysicalNodeMaterial | null = null; private shown: Screen | null = null;
  private readonly frustum = new THREE.Frustum(); private readonly matrix = new THREE.Matrix4(); private readonly ball = new THREE.Sphere(); private readonly mesh: THREE.Mesh;

  constructor(gpu: Gpu, decals: Decals) {
    this.gpu = gpu; this.decals = decals;
    const box = new THREE.BoxGeometry(2, 2, 2);
    this.geometry.index = box.index; this.geometry.setAttribute('position', box.attributes.position); this.geometry.setAttribute('normal', box.attributes.normal);
    this.ids = new THREE.InstancedBufferAttribute(new Float32Array(decals.capacity), 1); this.ids.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('decalId', this.ids);
    this.sheet = new THREE.DataTexture(decals.data, ACROSS * DECAL_PARTS / 4, ROWS, THREE.RGBAFormat, THREE.FloatType);
    this.mesh = new THREE.Mesh(this.geometry); this.mesh.frustumCulled = false;
    this.scene.add(this.mesh); this.scene.matrixWorldAutoUpdate = false;
  }

  private build(screen: Screen): void {
    this.material?.dispose();
    const material = this.material = new THREE.MeshPhysicalNodeMaterial(), m = material as Node;
    const row = (part: number): Node => { const id = int(attribute('decalId', 'float')); return textureLoad(this.sheet, ivec2(id.mod(ACROSS).mul(DECAL_PARTS / 4).add(part), id.div(ACROSS))); };
    const place = row(0).toVarying('dPlace'), turn = row(1).toVarying('dTurn'), looks = row(2).toVarying('dLooks');
    m.vertexNode = Fn(() => {
      const p = row(0), size = vec3(p.w, p.w, row(2).w);
      return tsl.cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(p.xyz.add(spin(row(1), positionGeometry.mul(size))), 1));
    })();
    const world = property('vec3', 'dWorld'), normal = property('vec3', 'dNormal'), paint = property('vec4', 'dPaint'), finish = property('vec2', 'dFinish');
    const view = screenCoordinate.xy.div(frame.size);
    // Runs first, because the lighting needs to know which surface it is on.
    const locate = Fn(() => {
      const { position } = screen.worldAt(view), n4 = textureLoad(screen.normal, ivec2(screenCoordinate.xy)).toConst();
      world.assign(position); normal.assign(octDecode(n4.xy));
      const back = vec4(turn.xyz.negate(), turn.w), at = spin(back, position.sub(place.xyz)).div(vec3(place.w, place.w, looks.w)).toConst();
      const facing = spin(turn, vec3(0, 0, 1)).dot(normal);
      at.abs().x.max(at.abs().y).max(at.abs().z).greaterThan(1).or(n4.w.lessThan(0.5)).or(facing.lessThan(0.25)).discard();
      const r = at.xy.length().toConst(), kind = int(looks.x.add(0.5)).toConst(), seed = vec2(looks.y.mul(0.137), looks.y.mul(0.071)).toConst(), amount = looks.z.toConst();
      const big = surfaceNoise(at.xy.mul(0.11).add(seed)).toConst(), small = surfaceNoise(at.xy.mul(0.42).add(seed.yx)).toConst();
      const around = at.y.atan(at.x);
      paint.assign(vec4(0)); finish.assign(vec2(0.8, 0.5));
      If(kind.equal(0), () => {
        const hole = float(1).sub(smoothstep(0.16, 0.24, r.add(small.b.sub(0.5).mul(0.12)))), chip = float(1).sub(smoothstep(0.3, 0.75, r.add(big.g.sub(0.5).mul(0.9))));
        paint.assign(vec4(mix(vec3(0.34, 0.32, 0.29).mul(small.b.mul(0.5).add(0.7)), vec3(0.008), hole), chip.max(hole).mul(0.95))); finish.assign(vec2(0.95, 0.4));
      }).ElseIf(kind.equal(1), () => {
        const line = around.mul(2.2).add(big.r.mul(9)).sin().abs(), ray = float(1).sub(smoothstep(0.0, 0.09, line.mul(r).add(small.b.mul(0.02))));
        paint.assign(vec4(vec3(0.02), ray.mul(smoothstep(1, 0.35, r)).mul(0.85)));
      }).ElseIf(kind.equal(2), () => {
        const splat = big.g.mul(0.75).add(small.r.mul(0.45)).sub(r.mul(0.95)).add(amount.mul(0.32)), drops = small.a.sub(r.mul(0.42)).sub(0.38).add(amount.mul(0.1));
        const a = smoothstep(0.0, 0.05, splat.max(drops));
        paint.assign(vec4(mix(vec3(0.1, 0.005, 0.004), vec3(0.036, 0.002, 0.002), smoothstep(0, 0.3, splat)), a.mul(0.94))); finish.assign(vec2(mix(0.6, 0.42, a), 0.12));
      }).ElseIf(kind.equal(3), () => {
        const edge = r.add(big.r.sub(0.5).mul(1.1)).add(big.g.sub(0.5).mul(0.5)), a = float(1).sub(smoothstep(0.62, 0.68, edge.div(amount.max(0.05))));
        paint.assign(vec4(vec3(0.034, 0.002, 0.0016), a.mul(0.97))); finish.assign(vec2(0.24, 0.2));
      }).ElseIf(kind.equal(4), () => {
        const streak = surfaceNoise(vec2(around.mul(0.159), r.mul(0.05)).add(seed)).g, a = float(1).sub(smoothstep(0.15, 0.95, r.add(streak.sub(0.5).mul(0.75)).add(big.r.sub(0.5).mul(0.35))));
        paint.assign(vec4(mix(vec3(0.05, 0.043, 0.037), vec3(0.008), a), a.mul(0.92))); finish.assign(vec2(0.97, 0.2));
      }).ElseIf(kind.equal(5), () => {
        const a = smoothstep(0.02, 0.16, big.g.add(small.r.mul(0.4)).sub(r.mul(0.95)).add(amount.mul(0.25)));
        paint.assign(vec4(vec3(0.13, 0.092, 0.058).mul(small.b.mul(0.6).add(0.65)), a.mul(0.92))); finish.assign(vec2(0.7, 0.5));
      }).Else(() => {
        const a = float(1).sub(smoothstep(0, 1, r.add(big.r.sub(0.5).mul(0.6))));
        paint.assign(vec4(vec3(0.012), a.mul(a).mul(0.85))); finish.assign(vec2(0.95, 0.2));
      });
      paint.a.lessThan(0.01).discard();
      return paint;
    })();
    m.colorNode = locate; m.roughnessNode = finish.x; m.metalnessNode = float(0);
    // Seen at a flat angle every wet stain would mirror the sky and lose its colour.
    m.specularIntensityNode = finish.y;
    m.normalNode = cameraViewMatrix.transformDirection(normal);
    m.contextNode = context({ worldPosition: world, worldNormal: normal });
    material.transparent = true; material.depthTest = material.depthWrite = false; material.side = THREE.BackSide; material.forceSinglePass = true;
    // The alpha of the picture holds the indirect share, so leave it alone.
    material.blending = THREE.CustomBlending; material.blendSrc = THREE.SrcAlphaFactor; material.blendDst = THREE.OneMinusSrcAlphaFactor; material.blendSrcAlpha = THREE.ZeroFactor; material.blendDstAlpha = THREE.OneFactor;
    material.userData.decal = true;
    this.mesh.material = material;
    this.shown = screen;
  }

  draw(screen: Screen, camera: THREE.PerspectiveCamera): void {
    const { decals, gpu } = this;
    // Compile against the real colour and depth targets behind the title.
    // An empty instance list draws no pixels and avoids a first-hit stall.
    const warm = this.shown !== screen;
    if (!decals.count && !warm) return;
    if (warm) this.build(screen);
    if (this.version !== decals.version) { this.version = decals.version; this.sheet.needsUpdate = true; }
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    const d = decals.data, out = this.ids.array as Float32Array, e = camera.matrixWorld.elements;
    let n = 0;
    for (let i = 0; i < decals.count; i++) {
      const o = i * DECAL_PARTS, half = d[o + 3];
      if (!half) continue;
      const x = d[o], y = d[o + 1], z = d[o + 2], far = Math.hypot(x - e[12], y - e[13], z - e[14]);
      if (half / far < 0.0012) continue;
      this.ball.center.set(x, y, z); this.ball.radius = half * 1.75;
      if (this.frustum.intersectsSphere(this.ball)) out[n++] = i;
    }
    if (!n && !warm) return;
    this.geometry.instanceCount = n;
    if (n) { this.ids.clearUpdateRanges(); this.ids.addUpdateRange(0, n); this.ids.needsUpdate = true; }
    const { renderer } = gpu, auto = renderer.autoClear;
    renderer.autoClear = false;
    screen.opaqueColor.viewport.set(0, 0, frame.size.value.x, frame.size.value.y);
    gpu.begin('Decals');
    renderer.setRenderTarget(screen.opaqueColor);
    renderer.render(this.scene, camera);
    gpu.end();
    renderer.autoClear = auto;
  }
}
