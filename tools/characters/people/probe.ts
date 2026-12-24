// Shows one quantity of the people's material instead of its light, to find out which is wrong. look.mjs --probe 1 --views row=normal,row=tint
import * as THREE from 'three/webgpu';
import { tsl, type Node } from '../../../src/client/render/tsl.ts';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function probe(game: any) {
  const { ctx } = game, meshes: THREE.Mesh[] = []; ctx.scene.traverse((o: THREE.Mesh) => { if (o.isMesh && /^People( hair)?$/.test(o.name) && o.receiveShadow) meshes.push(o); });
  const real = new Map(meshes.map((m) => [m, m.material as THREE.MeshStandardNodeMaterial]));
  const show: Record<string, (m: THREE.MeshStandardNodeMaterial) => Node> = {
    normal: () => tsl.normalWorldGeometry.mul(0.5).add(0.5), tint: () => tsl.attribute('tint', 'vec4').rgb, open: () => tsl.vec3(tsl.attribute('tint', 'vec4').a), extra: () => tsl.attribute('extra', 'vec4').rgb,
    colour: (m) => tsl.vec3((m.colorNode as Node).rgb ?? m.colorNode), rough: (m) => tsl.vec3(m.roughnessNode as Node), relief: (m) => (m.normalNode as Node ?? tsl.normalView).mul(0.5).add(0.5), glow: (m) => tsl.vec3(m.emissiveNode as Node ?? 0),
  };
  const parts: Record<string, (m: THREE.MeshStandardNodeMaterial) => void> = { white: (m) => { m.colorNode = tsl.vec3(0.5); }, noglow: (m) => { m.emissiveNode = null; }, norelief: (m) => { m.normalNode = null; }, noao: (m) => { m.aoNode = null; }, norough: (m) => { m.roughnessNode = tsl.float(0.8); }, still: (m) => { const p = m.positionNode as Node; m.positionNode = tsl.Fn(() => p, 'vec3')(); } };
  return (what: string) => {
    for (const mesh of meshes) {
      const m = real.get(mesh)!; if (what === 'real') { mesh.material = m; continue; }
      if (show[what]) { const b = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); b.positionNode = m.positionNode; b.colorNode = show[what](m); mesh.material = b; }
      else { const c = m.clone() as THREE.MeshStandardNodeMaterial; for (const k of what.split('+')) parts[k]?.(c); mesh.material = c; }
    }
  };
}
/** The shader three.js wrote for one mesh, and what it left in the buffers under the middle of the picture. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function dump(game: any) {
  const { ctx } = game, renderer = ctx.renderer as THREE.WebGPURenderer & Node; let mesh: THREE.Mesh | null = null; ctx.scene.traverse((o: THREE.Mesh) => { if (o.isMesh && o.name === 'People' && o.visible && o.receiveShadow) mesh ??= o; });
  const seen: Record<string, number[][]> = {}, targets = new Set<THREE.RenderTarget>(), set = renderer.setRenderTarget.bind(renderer); renderer.setRenderTarget = (t: THREE.RenderTarget | null, ...r: unknown[]) => { if (t?.textures?.length && t.textures.length > 2) targets.add(t); return set(t, ...r); };
  let code: { vertexShader: string; fragmentShader: string } | null = null; const over = renderer.getRenderObjectFunction();
  void over; await new Promise((r) => setTimeout(r, 400)); renderer.setRenderTarget = set;
  for (const t of targets) for (const [k, tex] of t.textures.entries()) { const w = t.width, h = t.height, rows: number[][] = []; for (const [x, y] of [[0.42, 0.5], [0.42, 0.62], [0.13, 0.5], [0.42, 0.4], [0.85, 0.5]]) { const a = await renderer.readRenderTargetPixelsAsync(t, Math.floor(w * x), Math.floor(h * y), 1, 1, k); rows.push(Array.from(a as Float32Array).slice(0, 4).map((v) => (tex.type === THREE.HalfFloatType && !(a instanceof Float32Array) ? THREE.DataUtils.fromHalfFloat(v) : v))); } seen[`${tex.name || k} ${w}x${h}`] = rows; }
  try { code = await (renderer.debug as Node).getShaderAsync(ctx.scene, ctx.camera, mesh); } catch (e) { code = { vertexShader: String(e), fragmentShader: '' }; }
  return { seen, vertex: code!.vertexShader, fragment: code!.fragmentShader };
}
