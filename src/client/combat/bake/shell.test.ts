import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Vector3 } from 'three/webgpu';

registerHooks({ load(url, context, next) {
  if (url.endsWith('/client/characters/index.ts')) return { format: 'module', source: 'export const soldierPose = () => undefined;', shortCircuit: true };
  if (/\.(png|webp|jpg|bin|gz)(\?.*)?$/.test(url)) return { format: 'module', source: 'export default "";', shortCircuit: true };
  return next(url, context);
} });
const { Effects } = await import('../effects.ts');
const { Random } = await import('../particles.ts');
const { frame } = await import('../../render/uniforms.ts');

test('a shell lights the ground under it but leaves the next lane dark, even at night', () => {
  const old = frame.exposure.value;
  try {
    for (const exposure of [0.01, 0.3, 2.8]) {
      frame.exposure.value = exposure;
      const flash = { candela: 0, radius: 0, wide: 0 };
      const shared = { set() { return this; } };
      const fx = Object.assign(Object.create(Effects.prototype), {
        flash, lamps: [{ shared, power: 0 }], api: { render: { lights: { all: [] } } }, glare: 1,
        seats: { burst() {} }, particles: { random: new Random(), emit: () => ({ vel: new Vector3() }) },
      });
      fx.explosion({ kind: 'firework', seed: 19, position: [0, 2, 0], radius: 7 });
      // Direct light on a horizontal surface, with the renderer's finite radius and angle to the normal.
      const ground = (x: number) => {
        const r = Math.hypot(x, 2);
        return flash.candela * exposure * Math.max(0, 1 - (r / flash.radius) ** 4) ** 2 * (2 / r) / (r * r + flash.wide ** 2);
      };
      assert.ok(ground(0) > 8 && ground(0) < 55, 'neither dim nor blown out under the burst');
      assert.ok(ground(4) > 1 && ground(4) < 6, 'the nearest ring of feet still catches colour');
      assert.ok(ground(10) < 0.1 && ground(15) === 0, 'no wash across the bowl');
    }
  } finally { frame.exposure.value = old; }
});
