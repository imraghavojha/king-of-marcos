// The host that waits for the bridge of 13 stands where a player still walks while the tower is on its way. It was there from one picture to the next as soon as the
// tower began to roll, with a scaffold around whoever stood beside the brick house. The real game, and the siege as the page draws it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from 'three/webgpu';
import { levelFor } from '../../tools/lab/level.ts';
import { Session } from '../../src/lab/session.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { edge } from '../../content/missions/13-bus-loop/bridge.ts';
import { keys } from '../sim/driving/both.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// What Vite does for the browser, as in hand.test.ts. And the effects of a fight, which need the graphics chip, are left out.
registerHooks({
  load(url, context, next) {
    if (url.endsWith('/client/combat/index.ts')) return { format: 'module', source: 'export const combatFor = () => undefined;', shortCircuit: true };
    if (/\.(png|webp|jpg|glb|bin|gz|wasm|css|ktx2|mp3|ogg)(\?|$)|\?(url|raw|worker)/.test(url)) return { format: 'module', source: 'export default ""', shortCircuit: true };
    const file = next(url, context), text = url.includes('/src/client/') ? String(file.source ?? '') : '';
    return text.includes('import.meta.') ? { ...file, source: text.replaceAll('import.meta.glob', '((..._: unknown[]) => ({}))').replaceAll('import.meta.env', '({} as Record<string, string>)').replaceAll('import.meta.hot', '(undefined as undefined | Record<string, () => void>)') } : file;
  },
});
const { Siege } = await import('../../src/client/stage/siege/index.ts'), { Host } = await import('../../src/client/stage/siege/host.ts');

const STREET: Vec3 = [-597.2, 13.4, -67.4], ROOF: Vec3 = [-623.5, 24.91, -26.5];
async function drawn(act: string) {
  const level = (await levelFor('13-bus-loop'))(), s = new Session({ mission: '13-bus-loop', seed: 1, act, players: [{ id: 0, name: '', character: 'raghav' }] }, level), g = s.game, time = new Timeline();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), ctx = { level: { mission: g.mission, world: g.world }, world: { raycast: () => null }, scene, camera, tier: 'high', alpha: 1, snapshot: null, renderer: { backend: { isWebGPUBackend: true } } } as never as { snapshot: unknown };
  // The soldiers' bodies need the files of the page. Who stands where is settled before they are drawn.
  Host.prototype.init = async () => {};
  const siege = new Siege(); siege.init(ctx as never);
  const host = (siege as unknown as { host: { army: unknown; extra: unknown; men: { job: string }[]; view: { count: number; id: Uint16Array; x: Float32Array; z: Float32Array } } }).host;
  let seq = 0;
  return {
    g,
    step(at: Vec3) {
      const p = g.s.players[0]; p.health = 100; p.position = [...at]; p.velocity = [0, 0, 0];
      g.input(0, keys({ seq: ++seq })); const { snapshot, events } = g.tick() as never as { snapshot: never; events: never[] };
      camera.position.set(at[0], at[1] + 1.9, at[2] + 2.5); ctx.snapshot = snapshot; host.army = { update() {}, reset() {} }; host.extra = {};
      const f = time.read(g.mission, snapshot, events); f.eye = [...at]; siege.update(f, ctx as never, 1 / 30);
      const waits = Array.from({ length: host.view.count }, (_, n) => n).filter((n) => !['push', 'haul', 'crew', 'top', 'back'].includes(host.men[host.view.id[n] - 1].job));
      const near = waits.filter((n) => Math.hypot(host.view.x[n] - at[0], host.view.z[n] - at[2]) < 25).length, comes = host.view.count - waits.length;
      let scaffolds = 0; scene.traverse((o) => { if (o.name.startsWith('siege/scaffold') && o.visible) scaffolds++; });
      return { waits: waits.length, near, comes, scaffolds };
    },
    rolls: () => g.runtime.piece('roller') > 0,
  };
}

test('whoever stands in the street when the tower starts has no host and no scaffold around him, and from the roof both are there', { timeout: 120_000 }, async () => {
  const d = await drawn('queue'); let t = 0;
  for (; !d.rolls() && t < 900; t++) { const o = d.step(STREET); assert.equal(o.waits + o.scaffolds, 0); }
  assert.ok(t < 900, 'the tower never starts');
  for (let i = 0; i < 90; i++) { const o = d.step(STREET); assert.deepEqual([o.near, o.waits, o.scaffolds], [0, 0, 0], `men near him, men who wait, scaffolds, ${i} ticks after the start`); if (i > 2) assert.ok(o.comes > 20, 'those who push and pull the tower come with it'); }
  const up = d.step(ROOF); assert.ok(up.waits > 100, `${up.waits} men wait`); assert.equal(up.scaffolds, 2);
  // And they do not go again when he walks to the wall.
  const wall = d.step(edge(12, -0.8, 24.91)); assert.ok(wall.waits > 100); assert.equal(wall.scaffolds, 2);
});
