// Body, hands and gun without a browser or a graphics chip: the game's own animator, gun rig and camera, drawn by the processor.
// Flat colours, no textures. Good for motion and grip, not for light.
// node --experimental-strip-types --no-warnings src/client/combat/bake/hands.ts OUT --gun carbine --do "fire@.3-.6 reload@1" [--aim] [--low] [--walk 1.8] [--dark] [--cam game|side|front|close] [--seconds 4] [--w 640] [--crop w,h,x,y as shares, strip only] [--data] [--patch FILE]
// --do: fire@from-to  reload@t  swap:pistol@t  floor@from-to (nothing in the hands: interrupts)   --ammo rounds in the gun at the start
// Writes OUT.mp4 and OUT.jpg, a strip of --cells pictures between --from and --until.
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { PlayerState, Vec3, WeaponId } from '../../../shared/types.ts';

const args = process.argv.slice(2), out = args[0], opt = (k: string, d = '') => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] ?? ''; }, has = (k: string) => args.includes('--' + k);
const root = fileURLToPath(new URL('../../../../', import.meta.url)), assets = `${root}assets/built/`;
// --patch FILE: [from, to] pairs put into the player's animator in memory only, to try a change before its owner takes it.
const patch = opt('patch');
registerHooks({
  resolve: (url, context, next) => /\.(png|bin|wasm|webp|glb)$|\?(url|raw)$/.test(url) || url.endsWith('basis_transcoder.js?url') ? { url: 'data:text/javascript,export default ""', shortCircuit: true }
    // The army needs the bundler. The gun rig only asks it where a man's head is.
    : url.endsWith('/characters/index.ts') ? { url: 'data:text/javascript,export const soldierPose=()=>undefined,characters=undefined', shortCircuit: true } : next(url, context),
});
if (patch) {
  const { edits } = await import(pathToFileURL(patch).href) as { edits: Record<string, [string, string][]> };
  registerHooks({ load(url, context, next) {
    const file = Object.keys(edits).find((f) => url.endsWith(f)), r = next(url, context); if (!file) return r;
    let text = readFileSync(fileURLToPath(url), 'utf8'); for (const [from, to] of edits[file]) { if (text.split(from).length !== 2) throw Error(`${file}: ${text.split(from).length - 1} places for ${from.slice(0, 90)}`); text = text.replace(from, () => to); }
    const { stripTypeScriptTypes } = process.getBuiltinModule('node:module') as unknown as { stripTypeScriptTypes(s: string): string };
    return { format: 'module', source: stripTypeScriptTypes(text), shortCircuit: true };
  } });
}
// `--gait`: the recorded takes of ?gait=2, and the gun hanging beside the leg after three quiet seconds.
if (has('gait')) (globalThis as any).location = { search: '?gait=2', href: 'http://localhost/?gait=2' };
Object.assign(globalThis, { self: globalThis }); (globalThis as any).localStorage ??= { getItem: () => null, setItem() {} };
const T = await import('three/webgpu'), { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
const { Animator } = await import('../../characters/players/animator.ts'), skeleton = await import('../../characters/players/skeleton.ts'), { grips, B: BONE, BONES } = await import('../../characters/players/data.ts');
const { Rig } = await import('../rig.ts'), { Drops } = await import('../drops.ts'), { SOCKETS } = await import('../sockets.ts'), { WEAPONS } = await import('../../../shared/constants.ts'), { WEAPON_STATS } = await import('../../../shared/weapons.ts');
const { ChaseCamera } = await import('../../core/camera.ts'), { frame } = await import('../../render/uniforms.ts'), { newMotion } = await import('../../../shared/movement.ts') as any;

// ---- who and what
const P = `${assets}characters/players/`, read = (n: string) => readFileSync(P + n), info = JSON.parse(read('motion.json').toString()), bin = read('motion.bin');
const taken = has('gait') ? { info: JSON.parse(read('moves.json').toString()), bin: ((b) => new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)))(read('moves.bin')) } : undefined;
const bones = new skeleton.Rig({ moves: taken, frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips }, grips(JSON.parse(read('grips.json').toString())));
const animator = new Animator(bones), who = opt('who', 'raghav'), person = JSON.parse(read(`${who}.json`).toString()), blob = gunzipSync(read(`${who}.bin.gz`)), store = blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength) as ArrayBuffer;
const PAINT: Record<string, number[]> = { body: [86, 116, 150], hat: [38, 44, 74], face: [196, 150, 122], hair: [44, 34, 28], shoes: [70, 60, 52], pack: [104, 106, 72], holster: [60, 48, 38], rig: [92, 88, 60], extras: [120, 110, 90] };
type Skin = { n: number; pos: Float32Array; nor: Int8Array; idx: Uint8Array; wgt: Uint8Array; parts: { tri: Uint32Array; paint: number[] }[] };
const skins: Skin[] = person.kinds.filter((k: any) => k.name !== 'glass').map((k: any) => ({ n: k.vertices, pos: new Float32Array(store, k.position, k.vertices * 3), nor: new Int8Array(store, k.normal, k.vertices * 4), idx: new Uint8Array(store, k.skinIndex, k.vertices * 4), wgt: new Uint8Array(store, k.skinWeight, k.vertices * 4),
  parts: k.levels.map((l: [number, number][], g: number) => ({ tri: new Uint32Array(store, ...l[Math.min(1, l.length - 1)]), paint: k.name === 'skin' || k.name === 'limb' ? PAINT.face : k.name === 'hair' || k.name === 'brow' ? PAINT.hair : PAINT[person.groups[g]] ?? [130, 130, 130] })).filter((p: any) => p.tri.length) }));

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as never).setKTX2Loader({ load: (_: string, ok: (t: unknown) => void) => ok(new T.Texture()) } as never);
const script = opt('do', 'fire@.3-.5 reload@1').split(/\s+/).filter(Boolean).map((s) => { const [what, when] = s.split('@'), [a, b] = when.split('-').map(Number), [name, arg] = what.split(':'); return { name, arg, a, b: b ?? a + 0.07 }; });
const first = opt('gun', 'carbine') as WeaponId, used = new Set<string>([first, ...script.map((s) => s.arg).filter(Boolean)]), armory: Record<string, InstanceType<typeof T.Group>> = {};
for (const id of WEAPONS) {
  const g = (armory[id] = new T.Group()); g.name = id;
  for (const [key, pos] of Object.entries(SOCKETS[id])) if (pos) { const s = new T.Object3D(); s.name = key; s.position.fromArray(pos as Vec3); g.add(s); }
  if (!used.has(id)) continue;
  const file = readFileSync(`${assets}weapons/high/${id}.glb`), { scene } = await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
  for (const from of [...scene.children]) { if (!('part' in from.userData)) continue; const part = new T.Group(); part.name = from.name; const mesh = from.children[0]; if (mesh) part.add(mesh); g.add(part); }
  for (const [part, socket] of [['pump', 'left'], ['break', 'left'], ['break', 'muzzle'], ['magazinePart', 'magazine'], ['slide', 'sight']]) { const node = g.getObjectByName(socket); if (node) g.getObjectByName(part)?.add(node); }
}

// ---- the world around him: a floor, the game's camera and the gun rig
const scene = new T.Scene(), group = new T.Group(), mount = new T.Object3D(); mount.name = 'weaponMount:0'; group.add(mount); scene.add(group);
const ctx: any = { scene, tier: 'high', world: { groundHeight: () => 0, floorBelow: () => 0 }, params: new URLSearchParams(), camera: new T.PerspectiveCamera(70, 16 / 9, 0.05, 200), local: null, transport: { playerId: 0 } }, gun = new Rig(0, ctx, armory as never), told: string[] = [];
let now = 0, flash = 0; const at: Vec3 = [0, 0, 0], drops = new Drops(ctx);
const fx: any = { report() {}, blaze() { flash = 3; }, wisp() {}, debris: { casing() {} }, drops, tell: (m: string) => told.push(`${now.toFixed(2)} ${m}`) };
frame.exposure.value = has('dark') ? 1.5 : 1e-4;
const view = new ChaseCamera(), dt = 1 / 60, walk = Number(opt('walk', '0'));
const p = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, -walk], yaw: 0, pitch: Number(opt('pitch', '0')), stance: has('low') ? 'crouch' : 'stand', health: 100, weapon: first, ammo: Number(opt('ammo', String(WEAPON_STATS[first].magazine))), reserve: 90, reloading: false, aiming: has('aim'), vehicle: null, ackSeq: 0, motion: { ...(newMotion?.() ?? {}), buttons: 0 } } as unknown as PlayerState;
const shown: any = { state: p, position: p.position, yaw: 0, pitch: p.pitch, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: has('gait'), cold: false, friend: null, watched: false };
ctx.local = { state: p, position: p.position, yaw: 0, pitch: p.pitch, aim: [0, 1.5, -40], zoom: 0, shoulder: 1 };

/** The simulation's own way through a reload, in ticks. See `weapons` in src/sim/players.ts. */
const clips: Record<string, number> = {}, halfway: Record<string, number> = {}; let stage = 0, left = 0, cool = 0, tickAt = 0, seed = 1, pressed = 0;
const on = (name: string) => script.some((s) => s.name === name && now >= s.a && now < s.b);
function halt() { if (p.reloading && (stage === 2 || (stage === 1 && !p.ammo))) halfway[p.weapon] = stage; p.reloading = false; }
function tick() {
  const w = WEAPON_STATS[p.weapon], swap = script.find((s) => s.name === 'swap' && now >= s.a && now < s.b); cool = cool > 0 ? cool - 1 : 0;
  if (swap && p.weapon !== swap.arg) { halt(); clips[p.weapon] = p.ammo; p.weapon = swap.arg as WeaponId; p.ammo = clips[p.weapon] ?? WEAPON_STATS[p.weapon].magazine; return; }
  if (on('floor')) { halt(); return; }
  const b = (on('fire') ? 1 : 0) | (on('reload') ? 32 : 0), fresh = b & ~pressed; pressed = b; (p as any).motion.buttons = b;
  if (p.reloading && w.perShell && p.ammo && b & 1) p.reloading = false;
  if (p.reloading) {
    if (--left > 0) return; const step = w.reload[stage];
    if (step.action === 'insert') { const n = Math.min(p.reserve, w.perShell ? 1 : w.magazine - p.ammo); p.reserve -= n; p.ammo += n; if (w.perShell && p.ammo < w.magazine) { left = step.ticks; return; } }
    if (++stage < w.reload.length) { left = w.reload[stage].ticks; return; } p.reloading = false;
  }
  const back = halfway[p.weapon] ?? 0;
  if (w.reload.length && p.reserve > 0 && (back || (p.ammo < w.magazine && (fresh & 32 || !p.ammo)))) { p.reloading = true; stage = back; left = w.reload[stage].ticks; delete halfway[p.weapon]; return; }
  if (b & 1 && cool <= 0 && p.ammo > 0) { p.ammo--; cool += 1800 / w.rpm; const e: any = { type: 'shot', shooter: 0, weapon: p.weapon, seed: seed++, origin: [0, 1.5, 0], direction: [0, 0, -1] }; animator.shot(w.recoil[0][1]); view.shot(p.weapon, p.aiming); gun.shot(e, fx); told.push(`${now.toFixed(2)} shot`); }
}

// ---- the picture
const W = Number(opt('w', '640')) & ~1, H = Math.round(W * 9 / 16) & ~1, colour = Buffer.alloc(W * H * 3), depth = new Float32Array(W * H), sun = new T.Vector3(0.55, 0.62, 0.56).normalize(), vp = new T.Matrix4(), eye = new T.Vector3();
const cam = opt('cam', 'game'), lens = new T.PerspectiveCamera(cam === 'close' ? 34 : 40, W / H, 0.03, 200);
function floor(c: InstanceType<typeof T.PerspectiveCamera>) {
  const m = c.matrixWorld.elements, ty = Math.tan(c.fov * Math.PI / 360), tx = ty * c.aspect;
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 3) {
    const u = ((x + 0.5) / W * 2 - 1) * tx, v = (1 - (y + 0.5) / H * 2) * ty, dx = m[0] * u + m[4] * v - m[8], dy = m[1] * u + m[5] * v - m[9], dz = m[2] * u + m[6] * v - m[10]; depth[o / 3] = 1e9; let g = 150 + dy * 60, r = g - 14, b = g + 18;
    if (dy < -0.004) { const t = -m[13] / dy, wx = m[12] + dx * t, wz = m[14] + dz * t; if (t < 60) { g = r = b = ((Math.floor(wx) + Math.floor(wz)) & 1 ? 104 : 116) + Math.min(34, t * 0.8); depth[o / 3] = t; } }
    colour[o] = r; colour[o + 1] = g; colour[o + 2] = b;
  }
}
/** Triangles with world positions and normals, a colour, and light from the upper left behind him. */
function draw(pos: Float32Array, nor: Float32Array, tri: ArrayLike<number>, paint: number[]) {
  const e = vp.elements, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], L = [0, 0, 0];
  const put = (i: number, to: number[]) => { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], w = e[3] * x + e[7] * y + e[11] * z + e[15]; to[0] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * 0.5 + 0.5) * W; to[1] = (0.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * 0.5) * H; to[2] = w; const n = nor[i * 3] * sun.x + nor[i * 3 + 1] * sun.y + nor[i * 3 + 2] * sun.z; return 0.42 + 0.14 * nor[i * 3 + 1] + 0.62 * Math.max(0, n); };
  for (let i = 0; i < tri.length; i += 3) {
    L[0] = put(tri[i], a); L[1] = put(tri[i + 1], b); L[2] = put(tri[i + 2], c); if (a[2] < 0.04 || b[2] < 0.04 || c[2] < 0.04) continue;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (!area) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(a[0], b[0], c[0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area, v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const d = 1 / (u / a[2] + v / b[2] + w / c[2]), o = y * W + x; if (d >= depth[o]) continue; depth[o] = d; const l = u * L[0] + v * L[1] + w * L[2]; for (let k = 0; k < 3; k++) colour[o * 3 + k] = Math.min(255, paint[k] * l * 1.15);
    }
  }
}
const matrices = new Float32Array(BONES * 16), cache = new Map<unknown, { pos: Float32Array; nor: Float32Array; tri: ArrayLike<number> }>();
function people() {
  bones.write(animator.pose, matrices); const c = Math.cos(animator.yaw), s = Math.sin(animator.yaw), [X, Y, Z] = p.position;
  for (const k of skins) {
    const pos = new Float32Array(k.n * 3), nor = new Float32Array(k.n * 3);
    for (let i = 0; i < k.n; i++) { const x = k.pos[i * 3], y = k.pos[i * 3 + 1], z = k.pos[i * 3 + 2], a = k.nor[i * 4] / 127, b = k.nor[i * 4 + 1] / 127, d = k.nor[i * 4 + 2] / 127; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let j = 0; j < 4; j++) { const w = k.wgt[i * 4 + j] / 255; if (!w) continue; const o = k.idx[i * 4 + j] * 16, m = matrices; px += w * (m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]); py += w * (m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]); pz += w * (m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]); nx += w * (m[o] * a + m[o + 4] * b + m[o + 8] * d); ny += w * (m[o + 1] * a + m[o + 5] * b + m[o + 9] * d); nz += w * (m[o + 2] * a + m[o + 6] * b + m[o + 10] * d); }
      pos[i * 3] = X + px * c + pz * s; pos[i * 3 + 1] = Y + py; pos[i * 3 + 2] = Z - px * s + pz * c; nor[i * 3] = nx * c + nz * s; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = -nx * s + nz * c; }
    for (const part of k.parts) draw(pos, nor, part.tri, part.paint);
  }
}
function things() {
  const v = new T.Vector3(), n3 = new T.Matrix3();
  scene.traverseVisible((o: any) => { if (!o.isMesh) return; for (let q = o; q; q = q.parent) if (!q.visible) return; let g = cache.get(o.geometry); const A = o.geometry.attributes, n = A.position.count;
    if (!g) cache.set(o.geometry, g = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), tri: o.geometry.index?.array ?? Uint32Array.from({ length: n }, (_, i) => i) }), [...Array(n).keys()].forEach((i) => { g!.pos.set([A.position.getX(i), A.position.getY(i), A.position.getZ(i)], i * 3); if (A.normal) g!.nor.set([A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)], i * 3); });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); n3.setFromMatrix4(o.matrixWorld);
    for (let i = 0; i < n; i++) { v.fromArray(g.pos, i * 3).applyMatrix4(o.matrixWorld).toArray(pos, i * 3); v.fromArray(g.nor, i * 3).applyMatrix3(n3).normalize().toArray(nor, i * 3); }
    let name = ''; for (let q = o; q && !name; q = q.parent) name = q.name.replace(/_\d+$/, ''); const paint = /magazine|shell|belt/.test(o.name + name) || o.parent?.parent === scene ? [196, 150, 60] : /bolt|slide|pump|cylinder|break|lever/.test(o.name + name) ? [120, 92, 74] : [66, 68, 74]; draw(pos, nor, g.tri, paint); });
}

const seconds = Number(opt('seconds', '4')), frames = Math.round(seconds * 60), from = Math.round(Number(opt('from', '0')) * 60), until = Math.round(Number(opt('until', String(seconds))) * 60), cells = Number(opt('cells', '16')), every = Math.max(1, Math.floor((until - from) / cells)), cols = Number(opt('cols', '4'));
const film = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(60 / Number(opt('skip', '2'))), '-i', '-', '-pix_fmt', 'yuv420p', '-crf', '20', `${out}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
const strip = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-vf', `${opt('crop') ? `crop=${opt('crop').split(',').map((v, i) => `${i % 2 ? 'ih' : 'iw'}*${v}`).join(':')},` : ''}tile=${cols}x${Math.ceil(cells / cols)}`, '-frames:v', '1', '-q:v', '3', `${out}.jpg`], { stdio: ['pipe', 'inherit', 'inherit'] });
const motion: any = { position: new Float32Array(3), quaternion: Float32Array.of(0, 0, 0, 1) }, rows: unknown[] = [], far: Record<string, number[]> = {}, leaps: string[] = []; let put = 0, last: Record<string, number[]> | null = null;
for (let i = -60; i < frames; i++) {
  now = i / 60; if (script.some((s) => s.name === 'aim')) p.aiming = on('aim'); if ((tickAt += 0.5) >= 1) { tickAt = 0; if (i >= 0) tick(); }
  (p.position as Vec3)[2] -= walk * dt;
  view.update(dt, p, p.position as Vec3, null, ctx.camera); shown.zoom = ctx.local.zoom = view.zoom; ctx.local.aim = [p.position[0], 1.5, p.position[2] - 40];
  gun.root.position.toArray(motion.position); gun.root.quaternion.toArray(motion.quaternion); motion.body = gun.root.userData.body; motion.load = has('old') ? undefined : gun.root.userData.load;
  animator.update(dt, shown, null, motion); mount.position.fromArray(animator.mountPosition as never); mount.quaternion.fromArray(animator.mountQuaternion as never); group.position.fromArray(p.position); group.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), animator.yaw); scene.updateMatrixWorld(true);
  gun.hide(); gun.pose(p, dt, ctx, fx); drops.update(dt); scene.updateMatrixWorld(true);
  if (i < 0) continue;
  if (has('jumps')) {
    // How far hands, elbows and gun go from one picture to the next, seen from his own feet. 0.1 m is 6 m/s: a fast hand. More is a jump.
    const o = animator.pose.p, spot = (b: number) => [o[b * 3], o[b * 3 + 1], o[b * 3 + 2]], names = BONE as Record<string, number>, g = new T.Vector3().setFromMatrixPosition(gun.root.matrixWorld).sub(new T.Vector3().fromArray(p.position)), here: Record<string, number[]> = { handL: spot(names.handL), handR: spot(names.handR), elbowL: spot(names.forearmL), elbowR: spot(names.forearmR), head: spot(names.head), gun: g.toArray() };
    if (last) for (const k in here) { const d = Math.hypot(...here[k].map((v, n) => v - last![k][n])); if (d > (far[k]?.[0] ?? 0)) far[k] = [d, now]; if (d > 0.13) leaps.push(`${now.toFixed(2)} ${k} ${d.toFixed(2)}`); }
    last = here;
  }
  if (has('data')) { const o = animator.pose.p, r = (n: number) => +n.toFixed(4); rows.push({ t: r(now), pelvis: [...o.slice(0, 3)].map(r), chest: [...o.slice(9, 12)].map(r), head: [...o.slice(15, 18)].map(r), handL: [...o.slice(27, 30)].map(r), handR: [...o.slice(48, 51)].map(r), gun: gun.root.position.toArray().map(r) }); }
  const wants = i % Number(opt('skip', '2')) === 0, cell = i >= from && i < until && (i - from) % every === 0 && put < cells; if (!wants && !cell) continue;
  let c = ctx.camera; if (cam !== 'game') { const [x, , z] = p.position, y = has('low') ? 0.85 : 1.35; c = lens; if (cam === 'side') c.position.set(x + 2.4, y, z - 0.3); else if (cam === 'left') c.position.set(x - 2.4, y, z - 0.3); else if (cam === 'front') c.position.set(x - 0.7, y + 0.1, z - 2.2); else c.position.set(x + 0.75, y + 0.55, z + 0.95); c.lookAt(x + (cam === 'close' ? 0.1 : 0), cam === 'close' ? y - 0.05 : y - 0.35, z - (cam === 'close' ? 0.35 : 0.15)); }
  c.updateMatrixWorld(); vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); eye.setFromMatrixPosition(c.matrixWorld);
  floor(c); people(); things();
  if (flash > 0) { flash--; const m = gun.models[p.weapon].getObjectByName('muzzle')!, v = m.getWorldPosition(new T.Vector3()).applyMatrix4(vp), X = (v.x * 0.5 + 0.5) * W, Y = (0.5 - v.y * 0.5) * H, R = W * 0.022; for (let y = Math.max(0, Y - R | 0); y < Math.min(H, Y + R); y++) for (let x = Math.max(0, X - R | 0); x < Math.min(W, X + R); x++) if (Math.hypot(x - X, y - Y) < R) colour.set([255, 226, 150], (y * W + x) * 3); }
  const copy = Buffer.from(colour); if (wants && !film.stdin.write(copy)) await new Promise((r) => film.stdin.once('drain', r)); if (cell) { put++; if (!strip.stdin.write(copy)) await new Promise((r) => strip.stdin.once('drain', r)); }
}
for (; put < cells; put++) strip.stdin.write(Buffer.alloc(W * H * 3));
film.stdin.end(); strip.stdin.end(); await Promise.all([film, strip].map((c) => new Promise((r) => c.on('close', r))));
if (has('data')) (await import('node:fs')).writeFileSync(`${out}.json`, JSON.stringify(rows));
console.log(out.split('/').at(-1), `a cell every ${(every / 60).toFixed(2)} s from ${(from / 60).toFixed(2)};`, told.join(', '));
if (has('jumps')) console.log('most in one picture: ' + Object.entries(far).map(([k, [d, t]]) => `${k} ${d.toFixed(3)} m at ${t.toFixed(2)}`).join(', ') + `\nover 0.13 m: ${leaps.join('; ') || 'none'}`);
