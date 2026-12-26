import * as THREE from 'three/webgpu';
import { DECAL_PARTS, DecalBudget, type Decals } from './decals.ts';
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
  private readonly budget = new DecalBudget();
  private last = 0;
  private version = -1; private readonly gpu: Gpu; private readonly decals: Decals; private material: THREE.MeshPhysicalNodeMaterial | null = null; private shown: Screen | null = null;
  private readonly frustum = new THREE.Frustum(); private readonly matrix = new THREE.Matrix4(); private readonly ball = new THREE.Sphere(); private readonly mesh: THREE.Mesh;

  constructor(gpu: Gpu, decals: Decals) {
    this.gpu = gpu; this.decals = decals;
    const box = new THREE.BoxGeometry(2, 2, 2);
    this.geometry.index = box.index; this.geometry.setAttribute('position', box.attributes.position); this.geometry.setAttribute('normal', box.attributes.normal);
    this.ids = new THREE.InstancedBufferAttribute(new Float32Array(decals.capacity * 2), 2); this.ids.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('decalId', this.ids);
    this.sheet = new THREE.DataTexture(decals.data, ACROSS * DECAL_PARTS / 4, ROWS, THREE.RGBAFormat, THREE.FloatType);
    this.mesh = new THREE.Mesh(this.geometry); this.mesh.frustumCulled = false;
    this.scene.add(this.mesh); this.scene.matrixWorldAutoUpdate = false;
  }

  private build(screen: Screen): void {
    this.material?.dispose();
    const material = this.material = new THREE.MeshPhysicalNodeMaterial(), m = material as Node;
    const instance = attribute('decalId', 'vec2');
    const row = (part: number): Node => { const id = int(instance.x); return textureLoad(this.sheet, ivec2(id.mod(ACROSS).mul(DECAL_PARTS / 4).add(part), id.div(ACROSS))); };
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
        // Thrown straight at it: a torn middle a third as wide as the whole, and drops round it that get fewer and smaller.
        const near = surfaceNoise(at.xy.mul(0.17).add(seed)).toConst(), mid = surfaceNoise(at.xy.mul(0.5).add(seed.yx)).toConst(), fine = surfaceNoise(at.xy.mul(1.3).add(seed)).a;
        const middle = near.g.mul(1.5).add(mid.r.mul(0.7)).sub(r.mul(1.5)).sub(0.72).add(amount.mul(0.12)).toConst();
        const drops = mid.a.sub(r.mul(0.3)).sub(0.55).max(fine.sub(r.mul(0.25)).sub(0.6)).add(amount.mul(0.06)).add(near.r.sub(0.5).mul(0.6));
        const a = smoothstep(0, 0.05, middle.max(drops)).mul(smoothstep(1, 0.9, r));
        paint.assign(vec4(mix(vec3(0.085, 0.0045, 0.0036), vec3(0.036, 0.002, 0.002), smoothstep(0, 0.3, middle)), a.mul(0.94))); finish.assign(vec2(mix(0.6, 0.42, a), 0.12));
      }).ElseIf(kind.equal(3), () => {
        // It finds its way: lobes, a bay, an arm. `amount` is how far it has come, so it grows out of a few drops, never as a circle.
        const near = surfaceNoise(at.xy.mul(0.15).add(seed)).toConst(), mid = surfaceNoise(at.xy.mul(0.34).add(seed.yx)).toConst();
        const turned = looks.y.mul(2.4).toConst(), narrow = looks.y.mul(0.618).fract().mul(0.4).add(0.5);
        const wide = vec2(at.x.mul(turned.cos()).add(at.y.mul(turned.sin())), at.y.mul(turned.cos()).sub(at.x.mul(turned.sin())).div(narrow)).length();
        const edge = wide.add(near.r.sub(0.5).mul(1.5)).add(near.g.sub(0.5).mul(1.7)).add(mid.r.sub(0.5).mul(0.6)).add(mid.g.sub(0.5).mul(0.35)).add(r.sub(0.72).max(0).mul(3));
        const deep = amount.mul(0.66).sub(edge).toConst(), drops = smoothstep(0, 0.03, mid.a.sub(0.8).sub(r.mul(0.1))).mul(smoothstep(0.3, 0.6, amount)).mul(smoothstep(0.85, 0.8, r));
        const a = smoothstep(0, 0.035, deep).max(drops.mul(0.9));
        // Thin at the rim, where the ground shows through, nearly black where it stands. Any smoother, and it mirrors the evening sky even where a wall stands behind it: pink paper on wet asphalt.
        paint.assign(vec4(mix(vec3(0.034, 0.002, 0.0016), vec3(0.017, 0.0011, 0.0009), smoothstep(0.02, 0.22, deep)), a.mul(0.97))); finish.assign(vec2(0.42, 0.07));
      }).ElseIf(kind.equal(7), () => {
        // Thrown along it (upwards in the picture): a knot where it came down first, then drops as long as they were fast, in a fan.
        const v = at.y.mul(0.5).add(0.5).toConst(), across = at.x.div(v.mul(0.62).add(0.16)), fan = across.mul(across).oneMinus().clamp().toConst();
        const near = surfaceNoise(vec2(at.x.mul(0.17), at.y.mul(0.1)).add(seed.yx)).toConst(), long = surfaceNoise(vec2(at.x.mul(0.62), at.y.mul(0.24)).add(seed)).toConst(), fine = surfaceNoise(vec2(at.x.mul(1.7), at.y.mul(0.8)).add(seed.yx)).a;
        // Towards its ends there are fewer and smaller drops. Faded out instead, they were cut off in a straight line.
        const many = fan.mul(v.mul(-0.8).add(1)).mul(0.3).mul(amount).add(near.g.sub(0.5).mul(0.55));
        const drops = smoothstep(0, 0.05, long.a.sub(0.72).max(fine.sub(0.74)).add(many).sub(smoothstep(0.55, 0.97, v).mul(0.6)).sub(smoothstep(0.3, 0, fan).mul(0.35)).sub(smoothstep(0.1, 0, v).mul(0.6)));
        const knot = vec2(at.x.div(0.3), at.y.add(0.62).div(0.34)).length().oneMinus().clamp().mul(0.9).add(near.g.sub(0.5).mul(1.3)).add(long.r.sub(0.5).mul(0.7)).sub(0.42).add(amount.mul(0.06)).sub(smoothstep(0.16, 0.02, v)).toConst();
        const a = smoothstep(0, 0.06, knot).max(drops);
        paint.assign(vec4(mix(vec3(0.085, 0.0045, 0.0036), vec3(0.036, 0.002, 0.002), smoothstep(0, 0.3, knot)), a.mul(0.94))); finish.assign(vec2(0.45, 0.12));
      }).ElseIf(kind.equal(8), () => {
        // It runs down from the upper edge, a few lines close together under the stain, each as far as it has blood. `amount` lets them grow.
        const down = at.y.oneMinus().mul(0.5).toConst(), lane = at.x.mul(5.5).toConst(), id = lane.floor().toConst(), dice = (k: number): Node => id.add(looks.y.mul(1.7)).mul(k).sin().mul(437.58).fract();
        const weaves = surfaceNoise(vec2(id.mul(0.17).add(seed.y), down.mul(0.12))).g.sub(0.5).mul(0.5), off = lane.fract().sub(0.5).add(dice(12.9).sub(0.5).mul(0.45)).add(weaves).abs();
        const far = dice(78.2).mul(dice(78.2)).mul(0.85).add(0.1).mul(amount).mul(dice(33.1).greaterThan(0.3).select(1, 0)).mul(id.add(0.5).abs().lessThan(1.6).select(1, 0)).toConst();
        const wide = dice(5.3).mul(0.08).add(0.085).mul(down.mul(-0.45).add(1)).add(smoothstep(0.05, 0, down.sub(far).add(0.03).abs()).mul(0.08));
        const a = smoothstep(1, 0.7, off.div(wide)).mul(down.lessThan(far).select(1, 0)).mul(smoothstep(0, 0.03, down));
        paint.assign(vec4(vec3(0.05, 0.0028, 0.0024), a.mul(0.9))); finish.assign(vec2(0.32, 0.16));
      }).ElseIf(kind.equal(9), () => {
        // Somebody was dragged over it, upwards in the picture: threads that run dry.
        const v = at.y.mul(0.5).add(0.5).toConst(), threads = surfaceNoise(vec2(at.x.mul(0.55), at.y.mul(0.05)).add(seed)).toConst(), near = surfaceNoise(at.xy.mul(0.13).add(seed.yx)).r;
        const side = smoothstep(0, 0.25, smoothstep(0, 0.12, v).mul(0.5).mul(v.mul(-0.35).add(1)).add(near.sub(0.5).mul(0.7)).sub(at.x.abs()));
        const a = smoothstep(0, 0.22, threads.g.mul(0.8).add(threads.b.mul(0.35)).sub(0.12).sub(v.mul(0.62)).add(amount.mul(0.12))).mul(side).mul(smoothstep(1, 0.7, v));
        paint.assign(vec4(mix(vec3(0.075, 0.0042, 0.0034), vec3(0.036, 0.002, 0.002), a), a.mul(0.88))); finish.assign(vec2(0.5, 0.12));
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
      paint.a.mulAssign(instance.y);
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
    const proj = camera.projectionMatrix.elements, lens = proj[0] * proj[5];
    const now = performance.now() * 0.001;
    this.budget.begin();
    let n = 0;
    for (let i = 0; i < decals.count; i++) {
      const o = i * DECAL_PARTS, half = d[o + 3];
      if (!half) continue;
      const x = d[o], y = d[o + 1], z = d[o + 2], far = Math.hypot(x - e[12], y - e[13], z - e[14]);
      if (half / far < 0.0012) continue;
      this.ball.center.set(x, y, z); this.ball.radius = half * 1.75;
      if (!this.frustum.intersectsSphere(this.ball)) continue;
      this.budget.consider(decals, i, half / far, lens);
      out[2 * n++] = i;
    }
    this.budget.finish(decals, Math.min(0.1, now - this.last)); this.last = now;
    // Compact in original draw order so the surviving marks still blend the same way.
    const visible = n; n = 0;
    for (let j = 0; j < visible; j++) {
      const i = out[2 * j], alpha = this.budget.alpha(i);
      if (alpha <= 0) continue;
      out[2 * n] = i; out[2 * n + 1] = alpha; n++;
    }
    if (!n && !warm) return;
    this.geometry.instanceCount = n;
    if (n) { this.ids.clearUpdateRanges(); this.ids.addUpdateRange(0, 2 * n); this.ids.needsUpdate = true; }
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
