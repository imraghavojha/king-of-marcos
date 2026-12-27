// Nobody gets up inside a car. A car hits him, brakes and stops; how deep is any joint of his, or his pack, inside its body from the moment he lies until he stands?
//   node --experimental-strip-types tools/characters/physical/clear.ts [25,40,55] [0,90,180,270] [0,0.7]
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { handling, vehicleHeight } from '../../../src/shared/vehicle.ts';
import { real } from './real.ts';

export interface Clear { kmh: number; from: number; off: number; /** Metres a joint or the pack is inside the car: while he lies and while he gets up, at the worst; and seconds of more than 6 cm. */ lies: number; rises: number; what: string; long: number; /** Metres from his hips to the car's side when he has got up; negative: inside. */ stands: number }
export async function clear(kmh: number, from: number, off = 0, rhythm?: readonly number[], sheets?: string): Promise<Clear> {
  const update = Hook.prototype.update, out: Clear = { kmh, from, off, lies: 0, rises: 0, what: '', long: 0, stands: 9 }, t = new Float32Array(3);
  Hook.prototype.update = function (dt, ctx, a, s, mount) {
    update.call(this, dt, ctx, a, s, mount); const me = this.body, v = ctx.snapshot?.vehicles[0]; if (!me || !v) return; const down = me.body.state === 'down' && me.body.grounded > 0.3, up = me.rising >= 0; if (!down && !up) return;
    const c = Math.cos(a.yaw), n = Math.sin(a.yaw), p = a.pose.p, V = handling[v.kind], cy = 1 - 2 * v.rotation[1] ** 2, sy = 2 * v.rotation[1] * v.rotation[3]; rotate(t, 0, a.pose.q, J.chest * 4, 0, 0, 0.26);
    const inside = (x: number, y: number, z: number) => { const X = s.position[0] + x * c + z * n - v.position[0], Z = s.position[2] - x * n + z * c - v.position[2]; return y < 0.3 || y > vehicleHeight[v.kind] ? -9 : Math.min(V.width - Math.abs(X * cy - Z * sy), V.length - Math.abs(X * sy + Z * cy)); };
    let deep = -9, what = ''; for (const [name, j] of Object.entries(J) as [string, number][]) { const d = inside(p[j * 3], p[j * 3 + 1], p[j * 3 + 2]); if (d > deep) { deep = d; what = name; } } { const o = J.chest * 3, d = inside(p[o] + t[0], p[o + 1] + t[1], p[o + 2] + t[2]); if (d > deep) { deep = d; what = 'pack'; } }
    if (deep > 0.06) out.long += dt; if (up) { if (deep > out.rises) { out.rises = deep; out.what = `${what} at ${me.rising.toFixed(1)}`; } out.stands = -inside(p[0], 1, p[2]); } else out.lies = Math.max(out.lies, deep);
  };
  try { await real('car', from, 1, { speed: kmh / 3.6, off, rhythm, sheets }); } finally { Hook.prototype.update = update; }
  for (const k of ['lies', 'rises', 'long', 'stands'] as const) out[k] = +out[k].toFixed(2); return out;
}
if (import.meta.main) { const list = (i: number, or: string) => (process.argv[i] ?? or).split(',').map(Number); for (const kmh of list(2, '25,40,55')) for (const off of list(4, '0,0.7,-0.7')) { const r: Clear[] = []; for (const from of list(3, '0,90,180,270')) r.push(await clear(kmh, from, off)); console.log(process.env.NAME ?? '', kmh, off, r.map((x) => `${x.from}: lies ${x.lies} rises ${x.rises} ${x.what} ${x.long} s, stands ${x.stands}`).join(' | ')); } }
