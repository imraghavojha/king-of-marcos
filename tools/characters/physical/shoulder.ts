// Soldiers somebody runs past: how far the shoulder he meets goes back, how far they step, and whether anybody falls. As sim/jostle.ts tells it.
//   node --experimental-strip-types tools/characters/physical/shoulder.ts
import type { BodyEvent, Vec3 } from '../../../src/shared/types.ts';
import { KINDS, many } from './soldiers.ts';

export interface Turned { who: string; from: number; turn: number; lean: number; fell: boolean }
/** `from`: where the runner comes from, in degrees from straight before him. `right`: the shoulder he meets, seen from the runner. */
export async function shoulders(from: number, right: 1 | -1, rate = 60, speed = 2.4, old = false): Promise<Turned[]> {
  const n = 9, w = (from * Math.PI) / 180, gx = Math.sin(w), gz = -Math.cos(w), ax = -right * gz, az = right * gx, first: number[] = [], out: Turned[] = [];
  const yaw = (q: ArrayLike<number>) => Math.atan2(2 * (q[12] * q[14] + q[15] * q[13]), 1 - 2 * (q[12] ** 2 + q[13] ** 2)), up = (q: ArrayLike<number>) => Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (q[12] ** 2 + q[14] ** 2))));
  await many(n, 1e6, 2.2, (f, men, bodies, _crowd, _ctx, time) => {
    for (let i = 1; i < n; i++) {
      const m = men[i], [x, y, z] = m.position, go: Vec3 = old ? [(gx * 0.45 + ax * 0.9) * speed, 0, (gz * 0.45 + az * 0.9) * speed] : [(gx * 0.8 + ax * 0.6) * speed, 0, (gz * 0.8 + az * 0.6) * speed];
      const e: BodyEvent = { type: 'body', who: m.id, what: 'shove', part: 'torso', cause: 'body', push: go, ticks: 7, metres: 0.3 }; if (!old) e.at = [x - ax * 0.2, y + 1.35, z - az * 0.2];
      if (f === rate) bodies.event(e, m, time, f);
      const s = bodies.bodies.find((b) => b.man === m); if (!s) continue; const q = s.body.out.q; if (first[i] === undefined) { first[i] = yaw(q); out[i] = { who: KINDS[i % 4], from, turn: 0, lean: 0, fell: false }; }
      // Counted positive when the shoulder he meets goes away from the runner.
      const d = ((((yaw(q) - first[i]) * 180) / Math.PI + 540) % 360) - 180, o = out[i], signed = -d * right; if (Math.abs(signed) > Math.abs(o.turn)) o.turn = Math.round(signed); o.lean = Math.max(o.lean, Math.round((up(q) * 180) / Math.PI)); o.fell ||= s.body.state === 'down';
    }
  }, 'idle', rate);
  return out.filter(Boolean);
}
if (process.argv[1]?.endsWith('shoulder.ts')) for (const old of [true, false]) for (const from of [0, 40]) for (const right of [1, -1] as const) for (const speed of [2, 2.8]) { const r = await shoulders(from, right, 60, speed, old); console.log(old ? 'old' : 'new', from, right, speed, r.map((o) => `${o.turn}/${o.lean}${o.fell ? '!' : ''}`).join(' ')); }
