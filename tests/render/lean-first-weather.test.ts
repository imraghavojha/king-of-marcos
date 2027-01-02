// Whoever waits for his friends behind the card already draws pictures, and the mission's weather comes with the first snapshot. On Low that was
// taken for a change of weather: guests began mission 2 under a blue sky with dry ground and the host in the rain, and it took minutes to go away.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { create } from '../../src/client/lean/module.ts';
import { Hours } from '../../src/client/lean/light.ts';

const file = new URL('../../assets/built/lean/sky/index.json', import.meta.url);

function page() {
  const lean = create() as unknown as Record<string, any>, list = JSON.parse(readFileSync(file, 'utf8'));
  Object.assign(lean, { hours: new Hours(list, 0), buildings: { update() {} }, posts: { update() {} }, lean: { knobs: {}, forget() {}, readings: 0, hasty: 0, levels: [] } });
  const ctx = { snapshot: null as object | null, level: { mission: { id: '02-toll-road' } }, params: new URLSearchParams(), camera: { position: { x: 0, y: 2, z: 0 } }, environment: { weather: 'clear', hour: 8, day: 363, wetness: 0, snow: 0, wind: [1, 0, 0.3] } };
  const draws = (n: number) => { for (let i = 0; i < n; i++) { lean.update(1 / 30, ctx); lean.frames++; } };
  return { ctx, draws };
}

test('a guest who has waited behind the card begins in the weather of the mission', { skip: !existsSync(file) }, () => {
  const { ctx, draws } = page(); draws(300); assert.equal(ctx.environment.wetness, 0);
  ctx.snapshot = {}; ctx.environment.weather = 'rain'; draws(1);
  assert.ok(ctx.environment.wetness > 0.5, `the ground is wet at once, not ${ctx.environment.wetness}`);
});

test('and weather that changes later still comes slowly', { skip: !existsSync(file) }, () => {
  const { ctx, draws } = page(); ctx.snapshot = {}; draws(300);
  ctx.environment.weather = 'rain'; draws(1);
  assert.ok(ctx.environment.wetness < 0.05, `the ground gets wet by and by, not ${ctx.environment.wetness} at once`);
});
