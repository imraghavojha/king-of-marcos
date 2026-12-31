// Bakes the soldiers for the lean renderer: a few outfits per contingent as finished meshes, and every pose as rows of a texture,
// so that the page does nothing per man but say where he stands and what he does.
// node --experimental-strip-types tools/lean/men.mjs --out refs/perf/pass6/data [--built assets/built] [--kinds 4]
//
// men.bin: vertices of 24 bytes, u32 indices, then the poses as half floats (40 bones x 3 texels x 4 per frame).
//   0 i16 x3 position, 1/12000 m    6 u8 bone, 7 second bone    8 i8 x3 normal, 11 u8 occlusion
//   12 u8 share of the first bone, 13 colour slot, 14 surface, 15 wear    16 f16 x2 metres on the cloth    20 u8 mud height, 3 spare
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';

const args = {}; for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].slice(2)] = process.argv[i + 1];
const built = resolve(args.built ?? 'assets/built'), out = resolve(args.out), KINDS = Number(args.kinds ?? 4), dir = `${built}/characters/army`, load = (p) => import(pathToFileURL(resolve(p)).href);
const { lookOf, HOUSES_OF, CONTINGENTS } = await load('src/shared/look.ts'), { dressUp, PartFlag } = await load('src/client/characters/army/outfit.ts'), { UNITS, ANIMS } = await load('src/shared/constants.ts');
await MeshoptSimplifier.ready;
const info = JSON.parse(readFileSync(`${dir}/army.json`)), motion = JSON.parse(readFileSync(`${dir}/motion.json`)), blob = gunzipSync(readFileSync(`${dir}/army.bin.gz`)), raw = blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength);
const words = new Uint32Array(raw, 0, info.vertexWords), indices = new Uint16Array(raw, (info.vertexWords + info.morphWords) * 4, info.indexCount), parts = info.parts.map((p, id) => ({ ...p, id })), data = { part: new Map(parts.map((p) => [p.name, p])) };
const f16 = (h) => { const s = h & 32768 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023; return e ? s * 2 ** (e - 15) * (1 + m / 1024) : s * 2 ** -14 * (m / 1024); };
const half = (v) => { if (!v) return 0; const s = v < 0 ? 32768 : 0; v = Math.min(65504, Math.abs(v)); const e = Math.floor(Math.log2(v)); if (e < -14) return s | Math.round(v / 2 ** -24); const m = Math.round((v / 2 ** e - 1) * 1024); return m === 1024 ? s | ((e + 16) << 10) : s | ((e + 15) << 10) | m; };

// ---- meshes. A bare head needs hair, which is see-through cards. So the outfits chosen here all cover it.
const V = [], I = [], kinds = []; let nv = 0, ni = 0;
function mesh(outfit, level) {
  const first = ni;
  outfit.parts.forEach((p, k) => {
    const flag = outfit.flags[k]; if (flag & PartFlag.cards) return;
    const [at, n] = p.lods[level], map = new Map(), slim = flag & PartFlag.under;
    for (let i = at; i < at + n; i++) {
      const q = indices[i]; let to = map.get(q);
      if (to === undefined) {
        map.set(q, to = nv++); const o = (p.vertexBase + q) * 6, b = Buffer.alloc(24), pos = [words[o] & 65535, words[o] >>> 16, words[o + 1] & 65535].map((v) => ((v / 65535) * 2 - 1) * info.range);
        let x = ((words[o + 1] >>> 16) & 255) / 127.5 - 1, y = (words[o + 1] >>> 24) / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x), (1 - Math.abs(x)) * Math.sign(y)];
        const l = Math.hypot(x, y, z), nrm = [x / l, y / l, z / l];
        // Under a skirt the legs are a little slimmer, so that a stride does not push them through the cloth.
        if (slim) for (let c = 0; c < 3; c += 2) pos[c] -= nrm[c] * 0.012;
        for (let c = 0; c < 3; c++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(pos[c] * 12000))), c * 2); b.writeInt8(Math.round(nrm[c] * 127), 8 + c); }
        const w = words[o + 3], s = words[o + 4], v5 = words[o + 5], w0 = s & 255, w1 = (s >>> 8) & 255;
        b[6] = w & 255; b[7] = (w >>> 8) & 255; b[11] = v5 & 255; b[12] = Math.round(w0 / Math.max(1, w0 + w1) * 255); b[13] = (v5 >>> 21) & 31; b[14] = (v5 >>> 16) & 31; b[15] = (v5 >>> 8) & 255;
        b.writeUInt16LE(words[o + 2] & 65535, 16); b.writeUInt16LE(words[o + 2] >>> 16, 18); b[20] = Math.max(0, Math.min(255, Math.round(pos[1] * 100)));
        V.push(b);
      }
      I.push(to); ni++;
    }
  });
  return [first, ni - first];
}
const covered = (l) => l.helmet !== 'none' && l.helmet !== 'crown' && l.helmet !== 'bandage';
for (const unit of ['levy', 'manAtArms', 'spearman', 'crossbowman', 'longbowman', 'knight', 'sergeant', 'penitent', 'bearer']) for (const contingent of CONTINGENTS) {
  const house = HOUSES_OF[contingent][0]; let made = 0; const seen = new Set();
  for (let seed = 0; seed < 1024 && made < KINDS; seed++) {
    const look = lookOf(unit, (house << 10) | seed); if (!covered(look) || look.mount || look.pack !== 'none' && seed < 500) continue;
    const outfit = dressUp(data, look), key = outfit.parts.map((p) => p.name).filter((n) => !/^head/.test(n)).join(); if (seen.has(key)) continue; seen.add(key); made++;
    kinds.push({ unit: UNITS.indexOf(unit), contingent: CONTINGENTS.indexOf(contingent), stance: outfit.stance, held: look.held, levels: [mesh(outfit, 2), mesh(outfit, 3)] });
  }
}

// ---- poses
const bin = readFileSync(`${dir}/motion.bin`), rot = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), pos = new Float32Array(rot.buffer), clipOf = new Map(motion.clips.map((c) => [c.name, c])), rig = motion.skeletons?.[0] ?? motion, parents = rig.parents, rest = rig.rest;
// The far ones lie and kneel as the near ones do: on the floor.
(await load('src/client/characters/army/firm.ts')).settleClips({ frames: new Uint32Array(rot.buffer), clips: motion.clips, skeletons: [{ parents, rest: Float32Array.from(rest.flat()) }] });
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const norm = (q) => { const l = Math.hypot(...q); return q.map((v) => v / l); }, mix = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return norm(a.map((v, i) => v * (1 - t) + b[i] * s * t)); };
const turn = (q, v) => { const [x, y, z, w] = q, c = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]]; return [v[0] + 2 * (w * c[0] + y * c[2] - z * c[1]), v[1] + 2 * (w * c[1] + z * c[0] - x * c[2]), v[2] + 2 * (w * c[2] + x * c[1] - y * c[0])]; };
const stored = (b) => (b < 28 ? b : b === 30 ? 28 : b === 31 ? 29 : -1), joint = (frame, b) => { const k = stored(b); return k < 0 ? [0, 0, 0, 1] : norm([0, 1, 2, 3].map((c) => rot[frame * 128 + k * 4 + c])); };
const ARMS = new Set([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 30, 31]), rows = [];
/** One frame: 40 bones as the three rows of a matrix that takes a vertex from the rest pose to here. */
function frame(body, arms, i, n) {
  const at = body.start + Math.min(body.count - 1, Math.round(i / n * (body.loop ? body.count : body.count - 1)) % body.count), over = arms && arms.start + i % arms.count, q = [], p = [], hips = [0, 1, 2].map((c) => pos[at * 64 + 60 + c]);
  for (let b = 0; b < 40; b++) {
    const local = joint(over !== undefined && over !== null && arms && ARMS.has(b) ? over : at, b), up = parents[b];
    if (up < 0) { q[b] = local; p[b] = rest[b].map((v, c) => v + hips[c]); continue; }
    q[b] = norm(mul(q[up], local)); const d = turn(q[up], rest[b].map((v, c) => v - rest[up][c])); p[b] = p[up].map((v, c) => v + d[c]);
  }
  // Skirts have no clip of their own. The front follows the leg that is ahead, the back the one behind, the sides their own.
  const ahead = (b) => turn(q[b], [0, -1, 0])[2], [f, r] = ahead(20) < ahead(24) ? [20, 24] : [24, 20];
  for (const [b, leg, k] of [[32, f, 0.8], [33, r, 0.8], [34, 20, 0.6], [35, 24, 0.6]]) q[b] = mix(q[0], q[leg], k);
  const row = new Uint16Array(480);
  for (let b = 0; b < 40; b++) { const X = turn(q[b], [1, 0, 0]), Y = turn(q[b], [0, 1, 0]), Z = turn(q[b], [0, 0, 1]), o = turn(q[b], rest[b]); for (let c = 0; c < 3; c++) row.set([X[c], Y[c], Z[c], p[b][c] - o[c]].map(half), (b * 3 + c) * 4); }
  rows.push(row);
}
const stances = [...new Set(kinds.map((k) => k.stance))], poses = {}, find = (anim, stance) => motion.clips.find((c) => !c.unit && !c.skeleton && c.anim === anim && c.cls === stance) ?? motion.clips.find((c) => !c.unit && !c.skeleton && c.anim === anim && c.cls === 'onehand') ?? motion.clips.find((c) => !c.unit && !c.skeleton && c.anim === anim);
const bake = (key, body, arms, n) => { const first = rows.length; for (let i = 0; i < n; i++) frame(body, arms, i, n); poses[key] = { first, count: n, loop: !!body.loop, seconds: body.seconds, stride: body.stride ?? 0, hit: body.hit ?? null }; };
for (const s of stances) {
  const carry = clipOf.get(`arms_${s}_carry`), ready = clipOf.get(`arms_${s}_ready`);
  bake(`${s}/idle0`, clipOf.get('idle_a'), carry, 32); bake(`${s}/idle1`, clipOf.get('idle_b'), carry, 32); bake(`${s}/guard`, clipOf.get('guard_a'), ready, 32);
  ['walk_a', 'walk_c', 'march'].forEach((c, i) => bake(`${s}/walk${i}`, clipOf.get(c), carry, 32)); ['run_a', 'run_c'].forEach((c, i) => bake(`${s}/run${i}`, clipOf.get(c), ready, 32));
  for (const a of ['attackHigh', 'attackLow', 'thrust', 'shoot', 'reload', 'throw']) { const c = find(a, s); if (c && c.layer === 'full') bake(`${s}/${a}`, c, null, Math.min(32, c.count)); }
}
for (const c of ['hit_front', 'hit_left', 'hit_right', 'kneel', 'cheer', 'operate', 'knockdown', 'get_up', 'death_back', 'death_knees', 'death_side', 'death_spin', 'death_sit', 'flee_a', 'carry']) { const clip = clipOf.get(c); if (clip) bake(`any/${c}`, clip, null, Math.min(40, clip.count)); }

mkdirSync(out, { recursive: true });
const vb = Buffer.concat(V), ib = Buffer.from(Uint32Array.from(I).buffer), pb = Buffer.concat(rows.map((r) => Buffer.from(r.buffer)));
writeFileSync(`${out}/men.bin`, Buffer.concat([vb, ib, pb])); writeFileSync(`${out}/men.json`, JSON.stringify({ vertices: nv, indices: ni, frames: rows.length, stances, kinds, poses, anims: ANIMS }));
const tri = (l) => kinds.map((k) => k.levels[l][1] / 3).sort((a, b) => a - b);
console.log(`${kinds.length} outfits, stances ${stances.join(' ')}, triangles near ${tri(0)[tri(0).length >> 1]} (most ${tri(0).at(-1)}), far ${tri(1)[tri(1).length >> 1]}, ${rows.length} frames, ${((vb.length + ib.length) / 1e6).toFixed(1)} MB meshes, ${(pb.length / 1e6).toFixed(1)} MB poses`);
