// What the parapet of mission 13 breaks into, on the real roof under the real bridge: nothing of it may lie where Lee kneels, steps back and draws a
// player up. Every piece that is drawn is counted with its whole size, not only the middle of those near the lip.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three/webgpu';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { edge } from '../../content/missions/13-bus-loop/bridge.ts';
import { Debris, HELPED } from '../../src/client/world/buildings/debris.ts';
import { CourseBed } from '../../src/client/world/buildings/carry.ts';
import type { PanelSpec } from '../../src/client/world/buildings/chunks.ts';

const level = await levelFor('13-bus-loop');
/** And as far out, on the end of the bridge: there players run back over it. Metres behind the lip he needs: 0.4, the 1.1 he steps back, and his own knees and feet. */
const NEEDS = 1.9;
function lies(seed: number, reach: [number, number] | null) {
  const g = new Game({ seed, mission: '13-bus-loop', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), c = g.world.course!, w = g.world, scene = new THREE.Scene(), bed = new CourseBed(c);
  g.runtime.act({ director: false }); g.runtime.act({ goto: 'tower' }); g.tick(); g.tick(); g.runtime.act({ director: false });
  c.state.gone = [0]; bed.gone = c.state.gone;
  const look = { layer: 0, tint: [1, 1, 1] }, debris = new Debris(scene, new THREE.MeshStandardMaterial(), 'high', () => ({ groundHeight: w.groundHeight.bind(w), floorBelow: (x: number, z: number, y: number, bare?: boolean) => (w.groundHeight as (...q: unknown[]) => number).call(w, x, z, y, bare), raycast: () => null }) as never, () => false, bed);
  if (reach) debris.keep = [{ edge: c.edge(0), out: reach[0], in: reach[1] }];
  const struck = g.s.time; c.state.starts[1] = struck;
  let broke = false;
  for (let t = 0; t < 300; t++) {
    g.s.players[0].position = [-620, 24.91, -20]; g.s.players[0].health = 100; g.tick();
    if (!broke && g.s.time - struck > 56) {
      broke = true;
      const specs: PanelSpec[] = [];
      for (const a of [15.8, 10.5]) w.boxes.forEach(({ panel, b }, j) => {
        if (panel.kind !== 'wall' || Math.hypot(...panel.center.map((v, k) => v - edge(a, 0, 25.3)[k])) > 1.2) return;
        g.runtime.act({ collapse: b, panels: [j - w.panelBase(b)!], alone: true });
        specs.push({ build: panel.build, kind: 'wall', center: [...panel.center], half: [...panel.half], yaw: panel.yaw, pitch: panel.pitch, mass: 1800, outline: null, opening: null, outer: look, inner: look, slabs: [] } as unknown as PanelSpec);
      });
      assert.equal(specs.length, 2);
      debris.spawn(specs, seed, [0, -1, 0], null);
    }
    for (const f of [0.5, 1]) { bed.clock = c.now = g.s.time - 1 + f; debris.update(1 / 60); }
  }
  assert.ok(broke && !c.state.gone.includes(1), 'the bridge is not there');
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), out = { all: 0, there: 0, deep: 0, high: 0 }, spots: number[][] = [];
  for (const mesh of (debris as unknown as { meshes: THREE.InstancedMesh[] }).meshes) for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m); let high = -99, inner = 99, outer = -99, a0 = 99, a1 = -99;
    for (let k = 0; k < 8; k++) { v.set(k & 1 ? 0.5 : -0.5, k & 2 ? 0.5 : -0.5, k & 4 ? 0.5 : -0.5).applyMatrix4(m); const x = v.x + 600, z = v.z + 36.1, a = -0.704 * x - 0.71 * z, o = 0.71 * x - 0.704 * z; high = Math.max(high, v.y); inner = Math.min(inner, o); outer = Math.max(outer, o); a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
    if (high < 0) continue; out.all++; if (process.env.MAP && high > 24.95 && high < 27) spots.push([Math.round(-(inner + outer) / 2 * 2) / 2, high]);
    // Up here, and high enough to be seen as a block at his shins.
    if (high < 25.02 || high > 27 || outer < -NEEDS || inner > 1.9 || a1 < 8.3 || a0 > 18.3) continue;
    out.there++; out.high = Math.max(out.high, high - 24.91); out.deep = Math.max(out.deep, -outer);
  }
  if (process.env.MAP) { const n: Record<string, number> = {}; for (const [o] of spots) n[o] = (n[o] ?? 0) + 1; console.log('MAP', reach, Object.entries(n).sort((a, b) => +a[0] - +b[0]).map(([k, v]) => k + 'm:' + v).join(' ')); }
  return out;
}
test('nothing of the broken parapet lies where Lee kneels, steps back and draws a player up', () => {
  const sum = (reach: [number, number] | null) => [1, 2, 3, 4].map((s) => lies(s, reach)), say = (rows: ReturnType<typeof sum>) => rows.map((r) => `${r.there} of ${r.all}, up to ${r.high.toFixed(2)} m high`).join('; ');
  const none = sum(null), now = sum([HELPED.out, HELPED.in]);
  console.log('no rule: ' + say(none)); console.log('as it is: ' + say(now));
  assert.ok(none.every((r) => r.there > 20), 'the test does not see them: ' + say(none));
  assert.ok(now.every((r) => r.there === 0), say(now));
});
