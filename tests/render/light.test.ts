import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moon, sunDirection, transmittance } from '../../src/client/render/astronomy.ts';
import { bakeProbes, conditions } from '../../src/client/render/bake.ts';

const height = (day: number, hour: number): number => Math.asin(sunDirection(day, hour)[1]) * 180 / Math.PI;

test('the sun stands where it does in San Marcos in winter', () => {
  assert.ok(Math.abs(height(363, 12) - 36.8) < 0.5, `noon height ${height(363, 12)}`);
  const noon = sunDirection(363, 12);
  assert.ok(noon[2] > 0.7 && Math.abs(noon[0]) < 0.01, 'due south at noon');
  assert.ok(sunDirection(363, 8)[0] > 0.7, 'east in the morning');
  assert.ok(height(363, 6.8) < 0 && height(363, 7.2) > 0, 'rises close to 7 solar time');
});

test('low sun is weaker and redder', () => {
  const high = transmittance(0.6, 1.5), low = transmittance(0.05, 1.5);
  assert.ok(low[0] < high[0] && low[2] / low[0] < high[2] / high[0] * 0.5);
  assert.deepEqual(transmittance(-0.3, 1.5), [0, 0, 0]);
});

test('the moon is full on 24 December 2026 and new on 7 January 2027', () => {
  assert.ok(moon(358, 0).lit > 0.97, `full ${moon(358, 0).lit}`);
  assert.ok(moon(7, 14).lit < 0.03, `new ${moon(7, 14).lit}`);
});

/** A closed box seen from inside. */
function room(size: number): Float32Array {
  const c = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x * size, y * size, z * size])));
  const quads = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  return new Float32Array(quads.flatMap(([a, b, d, e]) => [a, d, b, a, e, d].flatMap((i) => c[i])));
}

test('a lamp in a closed white room bounces about as much light as theory says', async () => {
  const size = 4, albedo = 0.5, candela = 100;
  const bytes = await bakeProbes({ triangles: room(size), albedo: [albedo, albedo, albedo], bounds: { min: [0.5, 0.5, 0.5], max: [3.5, 3.5, 3.5] }, spacing: 1, lights: [{ position: [2, 2, 2], candela }], rays: 256, bounces: 8 });
  const { DataUtils } = await import('three'), data = new Uint16Array(bytes, 44);
  // Integrating sphere: reflected light on the walls is flux / area * albedo / (1 - albedo).
  const expected = 4 * Math.PI * candela / (6 * size * size) * albedo / (1 - albedo), found = DataUtils.fromHalfFloat(data[3]);
  assert.ok(Math.abs(found / expected - 1) < 0.25, `expected ${expected.toFixed(2)} lux, found ${found.toFixed(2)}`);
});

test('bake conditions follow the weather', () => {
  const clear = conditions(1, 12, 'clear'), storm = conditions(1, 12, 'storm');
  assert.ok(clear.sun!.lux[1] > 50_000 && storm.sun!.lux[1] < 2_000);
  assert.equal(conditions(1, 22, 'clear').sun, null);
});
