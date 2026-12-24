// Bakes a player for the lean renderer: the third level of the model in the soldiers' vertex format, and his poses, legs and arms already
// put together, for 76 bones. node tools/lean/player.mjs --who raghav --out refs/perf/pass6/data [--built assets/built]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';

const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
const dir = `${resolve(args.built ?? 'assets/built')}/characters/players`, out = resolve(args.out), who = args.who ?? 'raghav', BONES = 76, STORED = 28, FRAME = 116;
const info = JSON.parse(readFileSync(`${dir}/${who}.json`)), motion = JSON.parse(readFileSync(`${dir}/motion.json`)), zip = gunzipSync(readFileSync(`${dir}/${who}.bin.gz`)), blob = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength);
const mb = readFileSync(`${dir}/motion.bin`), frames = new Int16Array(mb.buffer.slice(mb.byteOffset, mb.byteOffset + mb.byteLength)), clip = Object.fromEntries(motion.clips.map((c) => [c.name, c])), { parents, rest } = motion;
const half = (v) => { if (!v) return 0; const s = v < 0 ? 32768 : 0; v = Math.min(65504, Math.abs(v)); const e = Math.floor(Math.log2(v)); if (e < -14) return s | Math.round(v / 2 ** -24); const m = Math.round((v / 2 ** e - 1) * 1024); return m === 1024 ? s | ((e + 16) << 10) : s | ((e + 15) << 10) | m; };

const V = [], I = []; let n = 0;
for (const k of info.kinds) {
  if (k.name === 'glass') continue;
  const at = { p: new Float32Array(blob, k.position, k.vertices * 3), n: new Int8Array(blob, k.normal, k.vertices * 4), i: new Uint8Array(blob, k.skinIndex, k.vertices * 4), w: new Uint8Array(blob, k.skinWeight, k.vertices * 4), c: new Uint8Array(blob, k.color, k.vertices * 4), e: new Uint8Array(blob, k.extra, k.vertices * 4) };
  const map = new Map();
  k.levels.forEach((group, g) => {
    const name = info.groups[g]; if (name === 'hairfar' && k.name !== 'hair') return;
    // Hair as cards needs a second look at every pixel behind it. The far version is a solid cap.
    if (k.name === 'hair' && name !== 'hairfar') return;
    const [from, count] = group[2]; if (!count) return;
    for (const q of new Uint32Array(blob, from, count)) {
      let to = map.get(q);
      if (to === undefined) {
        map.set(q, to = n++); const b = Buffer.alloc(24), order = [0, 1, 2, 3].sort((x, y) => at.w[q * 4 + y] - at.w[q * 4 + x]), w0 = at.w[q * 4 + order[0]], w1 = at.w[q * 4 + order[1]];
        for (let c = 0; c < 3; c++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(at.p[q * 3 + c] * 12000))), c * 2); b.writeInt8(at.n[q * 4 + c], 8 + c); }
        b[6] = at.i[q * 4 + order[0]]; b[7] = at.i[q * 4 + order[1]]; b[11] = 255; b[12] = Math.round(w0 / Math.max(1, w0 + w1) * 255); b[13] = 255; b[14] = k.name === 'skin' ? 0 : k.name === 'hair' ? 9 : 5; b[15] = 0;
        for (let c = 0; c < 3; c++) b[16 + c] = at.c[q * 4 + c]; b[19] = at.c[q * 4 + 3]; b[20] = Math.max(0, Math.min(255, Math.round(at.p[q * 3 + 1] * 100))); V.push(b);
      }
      I.push(to);
    }
  });
}

const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const norm = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); }, turn = (q, v) => { const [x, y, z, w] = q, c = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]]; return [v[0] + 2 * (w * c[0] + y * c[2] - z * c[1]), v[1] + 2 * (w * c[1] + z * c[0] - x * c[2]), v[2] + 2 * (w * c[2] + x * c[1] - y * c[0])]; };
/** The turn that takes direction a to direction b. */
const between = (a, b) => { const la = Math.hypot(...a), lb = Math.hypot(...b), d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb; return norm([(a[1] * b[2] - a[2] * b[1]) / la / lb, (a[2] * b[0] - a[0] * b[2]) / la / lb, (a[0] * b[1] - a[1] * b[0]) / la / lb, 1 + d]); };
const rows = [], poses = {};
/** `reach` puts both hands at places in front of the chest, as if they held a rifle: metres from the neck, right hand and left hand. */
function frame(c, i, count, reach) {
  const at = c.start + (Math.round(i / count * (c.loop ? c.count : c.count - 1)) % c.count), f = at * FRAME, q = [], p = [];
  for (let b = 0; b < BONES; b++) {
    const local = b < STORED ? norm([0, 1, 2, 3].map((k) => frames[f + b * 4 + k] / 32767)) : [0, 0, 0, 1], up = parents[b];
    if (up < 0) { q[b] = local; p[b] = rest[b].map((v, k) => v + frames[f + 112 + k] / 8192); continue; }
    q[b] = norm(mul(q[up], local)); const d = turn(q[up], rest[b].map((v, k) => v - rest[up][k])); p[b] = p[up].map((v, k) => v + d[k]);
    if (!reach) continue;
    // Two bones and a target: the elbow drops to the side.
    for (const [upper, fore, hand, goal, out] of [[14, 15, 16, reach[0], 1], [7, 8, 9, reach[1], -1]]) if (b === upper) {
      const to = goal.map((v, k) => v + p[4][k] - p[b][k]), len = (x, y) => Math.hypot(...rest[x].map((v, k) => v - rest[y][k])), a = len(fore, upper), e = len(hand, fore), D = Math.min(Math.hypot(...to), (a + e) * 0.995), u = to.map((v) => v / Math.hypot(...to)), cosA = (a * a + D * D - e * e) / (2 * a * D), h = a * Math.sqrt(Math.max(0, 1 - cosA * cosA));
      let pole = [out * 0.55, -1, 0.1]; const s = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2]; pole = pole.map((v, k) => v - u[k] * s); const L = Math.hypot(...pole), elbow = u.map((v, k) => v * a * cosA + pole[k] / L * h);
      q[b] = between(rest[fore].map((v, k) => v - rest[upper][k]), elbow); frame.fore = { ...(frame.fore ?? {}), [fore]: between(rest[hand].map((v, k) => v - rest[fore][k]), to.map((v, k) => v / Math.hypot(...to) * D - elbow[k])) };
    }
    if (frame.fore?.[b] && reach) q[b] = frame.fore[b];
  }
  const row = new Uint16Array(BONES * 12);
  for (let b = 0; b < BONES; b++) { const X = turn(q[b], [1, 0, 0]), Y = turn(q[b], [0, 1, 0]), Z = turn(q[b], [0, 0, 1]), o = turn(q[b], rest[b]); for (let k = 0; k < 3; k++) row.set([X[k], Y[k], Z[k], p[b][k] - o[k]].map(half), (b * 3 + k) * 4); }
  rows.push(row); return p;
}
// Neck to hands, model space, facing -z: at the hip and at the eye.
const LOW = [[0.17, -0.34, -0.26], [0.02, -0.26, -0.5]], HIGH = [[0.13, -0.06, -0.3], [0.0, -0.02, -0.56]]; let hands;
for (const [name, c] of Object.entries(clip)) {
  if (c.layer === 'legs') for (const [tag, reach] of [['low', LOW], ['high', HIGH]]) { const first = rows.length, count = Math.min(32, c.count); for (let i = 0; i < count; i++) { const p = frame(c, i, count, reach); if (name === 'stand' && !i && tag === 'low') hands = [p[16], p[9]]; } poses[`${name}/${tag}`] = { first, count, loop: !!c.loop, seconds: c.seconds, stride: c.stride ?? 0 }; }
  else { const first = rows.length, count = Math.min(32, c.count); for (let i = 0; i < count; i++) frame(c, i, count, null); poses[name] = { first, count, loop: !!c.loop, seconds: c.seconds, stride: c.stride ?? 0 }; }
}
mkdirSync(out, { recursive: true }); const vb = Buffer.concat(V), ib = Buffer.from(Uint32Array.from(I).buffer), pb = Buffer.concat(rows.map((r) => Buffer.from(r.buffer)));
writeFileSync(`${out}/player.bin`, Buffer.concat([vb, ib, pb])); writeFileSync(`${out}/player.json`, JSON.stringify({ vertices: n, indices: I.length, bones: BONES, frames: rows.length, poses, hands }));
console.log(who, `${I.length / 3} triangles, ${rows.length} frames, ${((vb.length + ib.length + pb.length) / 1e6).toFixed(1)} MB, hands at`, JSON.stringify(hands?.map((h) => h.map((v) => +v.toFixed(2)))));
