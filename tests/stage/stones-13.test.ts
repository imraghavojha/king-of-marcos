// The part of the parapet of mission 13 that the bridge itself strikes is no loose rubble: its stones are cut beforehand and fly by themselves (stone.ts).
// They made the heap Lee knelt in, while rubble-13.test.ts, which counts only loose pieces, saw none. Every corner of every stone is asked here.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three/webgpu';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { edge, RUIN } from '../../content/missions/13-bus-loop/bridge.ts';
import { HELPED } from '../../src/client/world/buildings/debris.ts';
import { StoneWall } from '../../src/client/world/buildings/stone.ts';
import { fracture } from '../../src/client/world/buildings/fracture.ts';
import { contact, expected } from '../../src/client/world/buildings/strike.ts';
import { box, Frame, layerOf, MeshSink } from '../../src/client/world/buildings/mesh.ts';
import type { ClientContext } from '../../src/client/core/context.ts';

const level = await levelFor('13-bus-loop'), KEEP = 1, NEEDS = 1.9;
function flies(tier: 'low' | 'high', at: [number, number] | null, rule: boolean) {
  const g = new Game({ seed: 1, mission: '13-bus-loop', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), w = g.world, c = w.course!;
  g.runtime.act({ director: false }); g.runtime.act({ goto: 'tower' }); g.tick(); g.tick();
  c.state.gone = [0]; c.state.starts[KEEP] = 1;
  const j = w.boxes.findIndex(({ panel }) => panel.kind === 'wall' && expected('lbj-garage')!(panel)), p = w.boxes[j].panel, sink = new MeshSink();
  sink.panel(0); box(sink, new Frame(p.center, p.yaw), [-p.half[0], -p.half[1], -p.half[2]], p.half, { tint: [0.6, 0.6, 0.6], layer: layerOf('concrete') });
  const wall = new StoneWall(1, fracture(sink.finish(), [0, 0, 0], p, 0, tier)!, p, new THREE.MeshStandardMaterial()), clock = 1 + 1.87 * 30;
  // As `strikes` does it, where the block that meets the wall is not found either.
  const hit = contact(c, clock, [p]) ?? { at: p.center, tick: clock, seam: p.yaw, direction: [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)] as [number, number, number] };
  if (process.env.HIT) console.log(hit, p.yaw);
  for (const a of [15.8, 10.5]) w.boxes.forEach(({ panel, b }, k) => { if (panel.kind === 'wall' && Math.hypot(...panel.center.map((v, n) => v - edge(a, 0, 25.3)[n])) < 1.2) g.runtime.act({ collapse: b, panels: [k - w.panelBase(b)!], alone: true }); });
  const ctx = { level: { world: w }, snapshot: { players: at ? [{ id: 0, position: edge(...at) }] : [] }, world: { groundHeight: w.groundHeight.bind(w), floorBelow: (x: number, z: number, y: number, bare?: boolean) => (w.groundHeight as (...q: unknown[]) => number).call(w, x, z, y, bare) } } as unknown as ClientContext;
  wall.start(hit, () => {}, ctx, rule ? [{ edge: c.edge(0), ...HELPED }] : []);
  for (let t = -4; t < 150; t++) wall.update(hit.tick + t / 2, ctx, () => {});
  const pos = wall.mesh.geometry.attributes.position.array, out = { all: 0, lip: 0, stands: 0, high: 0, far: 0 };
  for (const s of (wall as unknown as { cut: { stones: { first: number; end: number }[] } }).cut.stones) {
    let high = -99, inner = 99, outer = -99, a0 = 99, a1 = -99;
    for (let n = s.first; n < s.end; n++) { const x = pos[n * 3] + 600, z = pos[n * 3 + 2] + 36.1, a = -0.704 * x - 0.71 * z, o = 0.71 * x - 0.704 * z; high = Math.max(high, pos[n * 3 + 1]); inner = Math.min(inner, o); outer = Math.max(outer, o); a0 = Math.min(a0, a); a1 = Math.max(a1, a); }
    out.all++; if (high < 25.02) continue;
    // What the ruin at the right end holds up is as solid as it looks.
    if ((a0 + a1) / 2 > RUIN[0] - 0.05 && inner > -0.3 && outer < 0.3) { out.stands++; continue; }
    if (process.env.MAP && rule) console.log([a0, a1, inner, outer, high - 24.91].map((v) => v.toFixed(2)).join(' ')); out.far = Math.max(out.far, -inner);
    if (outer > -NEEDS && inner < 1.9 && a1 > 8.3 && a0 < 18.4) { out.lip++; if (0) console.log([a0, a1, inner, outer, high - 24.91].map((v) => v.toFixed(2)).join(' ')); out.high = Math.max(out.high, high - 24.91); }
  }
  return out;
}
const say = (r: ReturnType<typeof flies>) => `${r.lip} of ${r.all} at the lip, up to ${r.high.toFixed(2)} m high, ${r.stands} stand, furthest ${r.far.toFixed(1)} m in`;
test('no stone the bridge strikes out of the parapet lies where Lee kneels, steps back and draws a player up', () => {
  for (const tier of ['high', 'low'] as const) for (const at of [null, [10, -1.2], [14, -2], [17.5, -2]] as const) {
    const none = flies(tier, at as [number, number] | null, false), now = flies(tier, at as [number, number] | null, true);
    console.log(tier, at, 'no rule: ' + say(none), '| as it is: ' + say(now));
    assert.ok(none.lip > 4, 'the test does not see them: ' + say(none)); assert.equal(now.lip, 0, say(now)); assert.ok(now.far < (at ? 8 : 5) && now.stands > 0, say(now));
  }
});
