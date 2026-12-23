import { load, standing } from './rig.ts';
import { Actor } from '../../../src/client/stage/film/actor.ts';
import { star, place } from '../../../src/client/stage/film/scenes/wake-acting.ts';
const { rig, animator: a } = load(), actor = new Actor(), at = [3517.84, -25.36, -294.47], s = standing(at, 0.7984), out = new Float32Array(76 * 16);
const bad = (label) => { rig.write(a.pose, out); const n = new Set(); for (let i = 0; i < 76; i++) for (let k = 0; k < 16; k++) if (!Number.isFinite(out[i * 16 + k])) n.add(i); console.log(label, 'bad bones', [...n].join(' ') || 'none', 'face', [...a.face].map((v) => v.toFixed(2)).join(), 'folds', [...a.folds].map((v) => v.toFixed(2)).join(), 'bends', [...a.bends].map((v) => v.toFixed(2)).join()); };
for (let i = 0; i < 30; i++) a.update(1 / 30, s, null, null); bad('standing');
for (let t = 0; t < 13; t += 1 / 30) { a.update(1 / 30, s, null, null); actor.play(star, t, place, a, rig, at); if (Math.abs((t * 2) % 1) < 0.03) bad(t.toFixed(2)); }
