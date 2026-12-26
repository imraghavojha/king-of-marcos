import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({ load(url, context, next) { return url.endsWith('/client/characters/index.ts') ? { format: 'module', source: 'export const soldierPose = () => undefined;', shortCircuit: true } : /\.(png|webp|jpg|bin|gz)(\?.*)?$/.test(url) ? { format: 'module', source: `export default ${JSON.stringify(url)}`, shortCircuit: true } : next(url, context); } });
const { behindHim } = await import('../hazards.ts');

test('an archer behind the own back of the player counts as hidden, one beside him or above his cap does not', () => {
  // The lens stands 2.6 m behind him, half a metre to his right, at the height of his head.
  const lens: [number, number, number] = [0.5, 1.75, 2.6], feet: [number, number, number] = [0, 0, 0], at = (x: number, y = 1.6): [number, number, number] => [x, y, -38];
  // The line from the lens through him ends 7.3 m to the left at that distance.
  assert.equal(behindHim(lens, feet, at(-7.3)), true); assert.equal(behindHim(lens, feet, at(0)), false); assert.equal(behindHim(lens, feet, at(-14)), false);
  assert.equal(behindHim(lens, feet, at(-7.3, 14)), false, 'on a roof'); assert.equal(behindHim(lens, feet, at(-7.3), 1.25), false, 'he crouches');
  assert.equal(behindHim(lens, feet, [0.5, 1.6, 1]), false, 'nearer than he is'); assert.equal(behindHim(lens, feet, [0.5, 1.6, 9]), false, 'behind the lens');
});
