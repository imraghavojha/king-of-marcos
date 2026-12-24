import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { test } from 'node:test'; import * as THREE from 'three/webgpu';

// The painted signs need something to paint on.
const brush: unknown = new Proxy(() => brush, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : brush), set: () => true, apply: () => brush });
(globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => brush }), createElementNS: () => ({ style: {} }) };
(globalThis as { Path2D?: unknown }).Path2D ??= class { constructor() { return brush as object; } };

test('going back to a checkpoint makes a house whole without building it again', async () => {
  // @ts-expect-error The building owner's JS companion has no declaration.
  const { installFixtures } = await import('../../tools/city/heroes/alkek/fixtures.mjs');
  for (const slug of ['alkek', 'lbj-center', 'lbj-garage']) {
    const read = (f: string): never => JSON.parse(readFileSync(new URL(`../../tools/city/heroes/${slug}/${f}.json`, import.meta.url), 'utf8')) as never;
    const info = read('hero') as { origin: number[]; slug: string }, fixtures = read('fixtures') as { panes: number[][]; shelves: number[][] };
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(); camera.position.set(info.origin[0], info.origin[1] + 2, info.origin[2]);
    const unit = installFixtures({ scene, camera, tier: 'high' }, { info, fixtures, building: 7, probes: null });
    const look = (): { state: string[]; materials: Set<THREE.Material> } => {
      const state: string[] = [], materials = new Set<THREE.Material>(); unit.update(0.016);
      scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (!m.isMesh) return; materials.add(m.material as THREE.Material); const sum = (a: ArrayLike<number> | undefined, n = a?.length ?? 0): number => { let h = 0; if (a) for (let i = 0; i < n; i++) h = (h * 31 + Math.round(a[i] * 1000)) | 0; return h; }; state.push([m.visible, m.count, sum(m.geometry.index?.array), sum(m.instanceMatrix?.array, (m.count ?? 0) * 16)].join()); }); return { state, materials };
    };
    const before = look(), ids = [...new Set([...fixtures.panes.map((p) => p[0]), ...fixtures.shelves.map((s) => s[0])])].slice(0, 40);
    if (ids.length) { unit.events([{ type: 'collapse', building: 7, panels: ids }]); assert.notDeepEqual(look().state, before.state, `${slug}: nothing broke`); }
    unit.mend(); const after = look(); assert.deepEqual(after.state, before.state, slug); assert.deepEqual([...after.materials], [...before.materials], `${slug}: new materials`); unit.dispose();
  }
});
