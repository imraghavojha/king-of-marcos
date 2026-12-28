import { fetchFile } from '../../core/fetch-file.ts';
import * as THREE from 'three/webgpu';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import type { ClientContext } from '../../core/context.ts';
import type { WeatherId } from '../../../shared/types.ts';
import type { Cover } from './data.ts';
import { T, type Node } from './materials.ts';

export interface StandIn { follow(): void; set(view: Record<string, string | number>): void }

/** Ground, buildings, sun and sky for working on plants alone. Only used with `?only=vegetation`, never in the game. */
export async function standIn(ctx: ClientContext, cover: Cover): Promise<StandIn> {
  let params = ctx.params; const env = ctx.environment, num = (k: string, d: number) => (params.has(k) ? Number(params.get(k)) : d), geo = '/data/geo/', built = new THREE.Group(); built.name = 'standin'; ctx.scene.add(built);
  const weather = () => {
    env.weather = (params.get('weather') ?? 'clear') as WeatherId; env.hour = num('hour', 15); env.wetness = num('wet', env.weather === 'rain' || env.weather === 'storm' ? 1 : 0); env.snow = num('snow', env.weather === 'lightSnow' ? 0.7 : 0); const w = num('wind', env.weather === 'storm' ? 14 : 3); env.wind = [w * 0.95, 0, w * 0.3];
  };
    const [info, raw, water, buildings] = await Promise.all([fetchFile(`${geo}terrain.json`, r => r.json()), fetchFile(`${geo}terrain.bin`, r => r.arrayBuffer()), fetchFile(`${geo}water.json`, r => r.json()), fetchFile(`${geo}buildings.json`, r => r.json())]);
    const heights = new Int16Array(raw), W: number = info.width, H: number = info.height;
    ctx.world.groundHeight = (x, z) => { const u = Math.min(Math.max((x - info.x) / 2, 0), W - 1.001), v = Math.min(Math.max((z - info.z) / 2, 0), H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i; return ((heights[o] * (1 - a) + heights[o + 1] * a) * (1 - b) + (heights[o + W] * (1 - a) + heights[o + W + 1] * a) * b) * info.scale; };
  const wetness = T.uniform(0), snow = T.uniform(0);
  const build = () => {
    built.clear();
    const px = num('x', 540), pz = num('z', -400), span = 1000, n = span / 2, pos = new Float32Array((n + 1) ** 2 * 3), col = new Float32Array((n + 1) ** 2 * 3), idx: number[] = [], tint = [[0.17, 0.165, 0.155], [0.27, 0.225, 0.125], [0.29, 0.235, 0.135], [0.13, 0.095, 0.062], [0.10, 0.115, 0.05], [0.12, 0.16, 0.06]];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = Math.round(px / 2) * 2 - span / 2 + i * 2, z = Math.round(pz / 2) * 2 - span / 2 + j * 2, o = (j * (n + 1) + i) * 3; pos.set([x, ctx.world.groundHeight(x, z), z], o); const c = cover.cells[Math.floor(z - cover.z) * cover.width + Math.floor(x - cover.x)] ?? 0; col.set(tint[c & 7], o); if (i < n && j < n) { const q = j * (n + 1) + i; idx.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 1 }), mm = m as Node; mm.colorNode = T.mix(T.attribute('color', 'vec3').mul(T.mx_noise_float(T.positionWorld.mul(3)).mul(0.25).add(0.95)).mul(wetness.mul(-0.4).add(1)), T.vec3(0.75, 0.78, 0.83), snow.mul(0.75));
    const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; built.add(ground);
    const flat = (polygon: [number, number][][], y: number, material: THREE.Material, up = 0) => { const shape = new THREE.Shape(polygon[0].map(([x, z]) => new THREE.Vector2(x, -z))); polygon.slice(1).forEach((h) => shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))); const e = up ? new THREE.ExtrudeGeometry(shape, { depth: up, bevelEnabled: false }) : new THREE.ShapeGeometry(shape); e.rotateX(-Math.PI / 2); const q = new THREE.Mesh(e, material); q.position.y = y; q.receiveShadow = q.castShadow = up > 0; built.add(q); };
    const wet = new THREE.MeshStandardNodeMaterial({ color: 0x1c2a26, roughness: 0.12 }), wall = new THREE.MeshStandardNodeMaterial({ color: 0xb09c80, roughness: 0.9 });
    for (const w of water.polygons) flat(w.polygon, w.level ?? ctx.world.groundHeight(px, pz) - 1.2, wet); for (const b of buildings) if (!b.underground && Math.hypot(b.footprint[0][0][0] - px, b.footprint[0][0][1] - pz) < 260) flat(b.footprint, b.groundMin - 0.2, wall, b.eave + b.groundY - b.groundMin + 0.2);
  }
  const cam = ctx.camera, r = 70, sun = new THREE.DirectionalLight(), sky = new THREE.HemisphereLight(), to = new THREE.Vector3(), top = T.uniform(new THREE.Color()), low = T.uniform(new THREE.Color()), fog = T.uniform(0.0003);
  sun.castShadow = !params.has('noshadow'); sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0004; ctx.scene.add(sun, sun.target, sky); ctx.renderer.shadowMap.enabled = true; ctx.renderer.shadowMap.type = THREE.PCFShadowMap; ctx.renderer.toneMapping = THREE.AgXToneMapping;
  (ctx.scene as Node).backgroundNode = T.mix(low, top, T.smoothstep(-0.05, 0.55, T.positionWorldDirection.y)); (ctx.scene as Node).fogNode = T.fog(low, T.densityFogFactor(fog));
  // Temporal anti-aliasing, as the real renderer has, so fine twigs can be judged fairly.
  if (!params.has('raw')) { const pipeline = new (THREE as Node).RenderPipeline(ctx.renderer), scene = T.pass(ctx.scene, cam); scene.setMRT(T.mrt({ output: T.output, velocity: T.velocity })); const aa = traa(scene.getTextureNode('output'), scene.getTextureNode('depth'), scene.getTextureNode('velocity'), cam); pipeline.outputNode = aa; ctx.draw = () => pipeline.render(); }
  let at = '';
  const apply = () => {
    weather(); wetness.value = env.wetness; snow.value = env.snow; const x = num('x', 540), z = num('z', -400), here = `${Math.round(x / 250)},${Math.round(z / 250)}`; if (here !== at) { at = here; build(); }
    cam.position.set(x, ctx.world.groundHeight(x, z) + num('up', 1.7), z); cam.rotation.order = 'YXZ'; cam.rotation.set(num('pitch', 0.06), num('yaw', 0), 0); cam.fov = num('fov', 60); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const day = Math.max(0, Math.sin(((env.hour - 7.4) / 10.2) * Math.PI)), night = env.hour < 7 || env.hour > 18, grey = env.weather !== 'clear', azimuth = ((env.hour - 12.5) / 24) * Math.PI * 2, el = night ? 0.7 : Math.max(0.09, day * 0.64); to.set(Math.sin(-azimuth) * Math.cos(el), Math.sin(el), Math.cos(azimuth) * Math.cos(el));
    sun.color.set(night ? 0x9db4ff : el < 0.25 ? 0xffc48a : 0xfff0dc); sun.intensity = night ? 0.10 : grey ? 0.35 : 4.2; sky.color.set(night ? 0x26324c : grey ? 0xc3cad2 : 0x9fc0ee); sky.groundColor.set(night ? 0x0a0a0c : 0x6b5c48); sky.intensity = night ? 0.14 : grey ? 2.4 : 1.7; ctx.renderer.toneMappingExposure = night ? 2.4 : 1.7;
    top.value.set(night ? 0x05080f : grey ? 0x9aa3ac : 0x3f78c4); low.value.set(night ? 0x101722 : grey ? 0xc2c8cc : 0xb9d2ea); fog.value = env.weather === 'fog' ? 0.02 : grey ? 0.0011 : 0.00035;
  };
  apply();
  return {
    follow() { const p = cam.position, f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const c = p.clone().addScaledVector(f, r * 0.62), s = (2 * r) / 2048; c.x = Math.round(c.x / s) * s; c.z = Math.round(c.z / s) * s; sun.target.position.copy(c); sun.position.copy(c).addScaledVector(to, 200); sun.target.updateMatrixWorld(); },
    set(view) { params = new URLSearchParams(Object.entries(view).map(([k, v]) => [k, String(v)])); apply(); },
  };
}
