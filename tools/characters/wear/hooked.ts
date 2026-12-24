// Do garments go on and off in the real players module? Needs hooks/wear-players.patch in the code. No graphics chip, no picture.
// node --experimental-strip-types --no-warnings tools/characters/wear/hooked.ts [mission folder...]
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { newMotion } from '../../../src/shared/movement.ts';
import { WARDROBE } from '../../../src/client/characters/players/wear.ts';

// Pictures are not looked at here, so any will do.
const root = new URL('../../../assets/built/', import.meta.url).pathname, world = globalThis as Record<string, unknown>;
world.createImageBitmap = async () => ({ width: 4, height: 16, close() {} });
world.OffscreenCanvas = class { getContext() { return { drawImage() {}, canvas: { width: 0, height: 0 }, getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) }; } };
const { create } = await import('../../../src/client/characters/players/index.ts');
const assets = { ensure: async () => {}, json: async (p: string) => JSON.parse(readFileSync(root + p, 'utf8')), buffer: async (p: string) => { const b = readFileSync(root + p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); } };
const four = ['raghav', 'aadin', 'dhruv', 'mohit']; let wrong = 0;
for (const mission of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WARDROBE)) {
  const players = four.map((character, id) => ({ id, character, position: [id * 2, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() }));
  const snapshot = { tick: 1, told: [] as { id: string; at: number }[], props: [] as { id: string; position: number[]; active: boolean }[], players, soldiers: { count: 0, anim: [], x: [], z: [], id: [] }, vehicles: [] }, camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 500); camera.position.set(3, 1.6, 6); camera.updateMatrixWorld();
  const ctx = { renderer: {}, scene: new THREE.Scene(), camera, tier: 'high', environment: { hour: 12, snow: 0, wetness: 0 }, assets, transport: { playerId: 9 }, snapshot, previous: null, alpha: 1, params: new URLSearchParams(), local: null, level: { mission: { id: mission }, world: null } } as never;
  const players_ = create(); players_.bodies.clear(); await players_.init!(ctx);
  const step = async (n: number) => { for (let i = 0; i < n; i++) { snapshot.tick++; players_.update!(1 / 60, ctx); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 4)); } };
  const on = () => four.map((_, id) => { const c = (players_.bodies.get(id)?.group.children ?? []) as THREE.Mesh[], of = (x: THREE.Mesh) => (x.geometry.index?.count ?? 0) / 3; return { what: c.find((x) => x.name.startsWith('player wears'))?.name.slice(13) ?? 'nothing', garment: c.filter((x) => x.name.startsWith('player wears')).reduce((n, x) => n + of(x), 0), cloth: c.filter((x) => x.name === 'player cloth').reduce((n, x) => n + of(x), 0) }; });
  // On a busy machine loading takes longer than any number of frames, so it is waited for, 40 s at most.
  const until = async (ready: () => boolean) => { const end = performance.now() + 40000; while (!ready() && performance.now() < end) { await step(10); await new Promise((r) => setTimeout(r, 20)); } };
  await step(500); await until(() => on().every((x) => x.cloth > 0)); const before = on(), tick = snapshot.tick;
  const expected = mission.startsWith('05') ? ['brother', 'nothing', 'brother', 'nothing'] : mission.startsWith('07') ? ['nothing', 'vest', 'nothing', 'nothing'] : ['king', 'sergeant', 'tree', 'coats'];
  if (mission.startsWith('05')) snapshot.told = [{ id: 'coat/taken/0', at: tick }, { id: 'coat/taken/2', at: tick }];
  if (mission.startsWith('07')) snapshot.told = [{ id: 'life/vest', at: tick }, { id: 'life/vest/on/1', at: tick }];
  if (mission.startsWith('08')) { snapshot.told = [{ id: 'part/coats', at: tick }]; snapshot.props = ['king', 'sergeant', 'tree'].map((k, i) => ({ id: `worn/${k}`, position: [i * 2, 1, 0], active: true })); }
  const began = performance.now(); await step(1); const change = performance.now() - began; await step(20); await until(() => on().every((x, id) => x.what === expected[id])); const after = on(), t0 = performance.now(); for (let i = 0; i < 300; i++) { snapshot.tick++; players_.update!(1 / 60, ctx); } const frame = (performance.now() - t0) / 300;
  after.forEach((x, id) => { const ok = x.what === expected[id]; wrong += ok ? 0 : 1; console.log(`${mission}  player ${id}: ${x.what}${ok ? '' : ` INSTEAD OF ${expected[id]}`}, triangles ${before[id].cloth} before, ${x.cloth} + ${x.garment} now`); });
  if (mission.startsWith('05')) { snapshot.told.push({ id: 'coat/off/0', at: snapshot.tick + 1 }); await step(5); const off = on()[0].what; if (off !== 'nothing') wrong++; console.log(`${mission}  coat off again: ${off}`); }
  console.log(`${mission}  putting on ${change.toFixed(0)} ms for all together, a frame of four ${frame.toFixed(2)} ms`);
}
if (wrong) { console.error(`${wrong} wrong. Is hooks/wear-players.patch in the code, and is every garment built?`); process.exit(1); } process.exit(0);
