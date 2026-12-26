// When his hands are there for the fall. For every fall: seconds from the moment he is lost until a hand is a hand's breadth over the ground and out beside his chest, how low his chest and his hips are then, and how much that elbow gives.   node --experimental-strip-types tools/characters/physical/hands.ts [cause,..] [degrees,..] [folder for sheets]
import { gait } from '../../../src/shared/gait.ts';
import { Body } from '../../../src/client/characters/physical/body.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { rotate } from '../../../src/client/characters/players/maths.ts';
import { real } from './real.ts';

export interface Hands { what: string; from: number; /** Seconds from the fall until a hand is on the ground, until a hand goes there, until his chest is as low as it stays. */ hand: number; goes: number; chest: number; /** Height of his chest when the first hand is there, metres. */ high: number; /** Bend of that elbow when it touches, and the most in the half second after, degrees. */ elbow: number; gives: number; /** How far his hips are tilted when they come down, degrees: 0 is on his seat or his belly, 90 on his hip; and how far they have turned about the upright since he was hit. */ hip: number; turned: number }
export type Fall = 'horse' | 'car' | 'blast' | 'last';
const bend = (p: ArrayLike<number>, a: number, b: number, c: number) => { const v = [0, 1, 2].map((k) => p[a * 3 + k] - p[b * 3 + k]), w = [0, 1, 2].map((k) => p[c * 3 + k] - p[b * 3 + k]); return 180 - Math.acos(Math.max(-1, Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / Math.hypot(...v) / Math.hypot(...w)))) * 180 / Math.PI; };
export async function hands(what: Fall, from: number, o: { sheets?: string; rhythm?: readonly number[] } = {}): Promise<Hands> {
  const was = gait.on, show = Body.prototype.show, out: Hands = { what, from, hand: 9, goes: 9, chest: 9, high: 0, elbow: 0, gives: 0, hip: -1, turned: 0 }; let t = -1, at = -1, low = 9; const c = J.chest * 3; gait.on = true;
  let last = 0; const axis = new Float32Array(3); let yaw = 0, on = false;
  Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down' || out.hand < 9 && t > out.hand + 0.5) return; if (t < 0) { t = 0; last = this.time; } t += Math.max(0, this.time - last); last = this.time; const p = this.out.p; if (t > 2) return;
    if (out.hip < 0) { rotate(axis, 0, this.out.q, 0, 1, 0, 0); const now = Math.atan2(-axis[2], axis[0]); if (on) out.turned += Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw)) * 180 / Math.PI; on = true; yaw = now; if (p[1] < 0.24) { out.hip = Math.round(Math.asin(Math.min(1, Math.abs(axis[1]))) * 180 / Math.PI); out.turned = Math.round(out.turned); } }
    if (p[c + 1] < low - 0.01) { low = p[c + 1]; out.chest = +t.toFixed(2); }
    if (out.goes === 9 && this.hands.some((h) => h.job === 'catch')) out.goes = +t.toFixed(2);
    for (const [h, e, s] of [[J.handL, J.foreL, J.armL], [J.handR, J.foreR, J.armR]]) { const b = bend(p, s, e, h); if (at === h) out.gives = Math.max(out.gives, Math.round(b)); if (at < 0 && p[h * 3 + 1] < 0.2 && Math.hypot(p[h * 3] - p[c], p[h * 3 + 2] - p[c + 2]) > 0.2) { at = h; out.hand = +t.toFixed(2); out.high = +p[c + 1].toFixed(2); out.elbow = Math.round(b); } } };
  try { await real(what === 'last' ? 'blast' : what, from, 1, { ...(what === 'last' && { last: true, dist: 2.4 }), ...(what === 'car' && { speed: 25 / 3.6 }), rhythm: o.rhythm, sheets: o.sheets, close: true }); } finally { Body.prototype.show = show; gait.on = was; }
  return out;
}
if (import.meta.main) { const rows = []; for (const w of (process.argv[2] ?? 'horse,car,blast,last').split(',')) for (const f of (process.argv[3] ?? '0,90,180,270').split(',')) rows.push(await hands(w as Fall, +f, { sheets: process.argv[4] })); console.table(rows); process.stdout.write('', () => process.exit(0)); }
