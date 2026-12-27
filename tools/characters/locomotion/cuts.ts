// Does the picture begin inside him? A recorded game with the game's own lens, and his own body with pack and clothes in it, posed as the game poses it. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/cuts.ts <recording.json> [--from 0 --to 60] [--rows] [--without]
// --without: the lens is not told how he is drawn, only the fixed distance from his middle counts.
// The camera beside this file is measured, so the same file in another tree gives the numbers from before.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { solidRay } from '../../../src/client/core/aim.ts';
import { ChaseCamera, NEAR } from '../../../src/client/core/camera.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { Animator } from '../../../src/client/characters/players/animator.ts';
import { BONES, grips } from '../../../src/client/characters/players/data.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import { outline } from '../../../src/client/characters/players/outline.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { gait } from '../../../src/shared/gait.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { loadBody, loadRig, skin } from '../wear/fit.ts';

const FOLDER = 'assets/built/characters/players', args = process.argv.slice(2), opt = (k: string, or: number) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : Number(args[i + 1]); };
const rec = JSON.parse(readFileSync(args[0], 'utf8')) as Recording, play = new Player(rec, (await levelFor(rec.recipe.mission))()), game = play.session.game, world = game.world; gait.on = true; settings.fov ||= 60;
// With the recorded movement, as the game has it: loadRig() alone leaves it out, and then an older walk is measured.
const json = (n: string) => JSON.parse(readFileSync(`${FOLDER}/${n}`, 'utf8')), raw = readFileSync(`${FOLDER}/moves.bin`), moves = { info: json('moves.json'), bin: new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)) };
const rig = new Rig({ ...loadRig(FOLDER).motion, moves: args.includes('--no-moves') ? undefined : moves }, grips(json('grips.json'))), person = loadBody(FOLDER, 'raghav'), a = new Animator(rig), cam = new ChaseCamera(), eye = { p: [0, 0, 0] as Vec3, r: [0, 0], fov: 60, near: NEAR, position: { fromArray: (v: number[]) => { eye.p = [v[0], v[1], v[2]]; } }, rotation: { set: (x: number, y: number) => { eye.r = [x, y]; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
// What sits on his trunk and arms, a few thousand points of it. The gun is not in it.
const cloth = person.kinds.find((k) => k.name === 'cloth')!, g = cloth.geometry.attributes, groups = ['body', 'hat', 'pack', 'holster', 'rig', 'extras'], ids: number[] = [], part: string[] = [];
for (const name of groups) for (const i of new Set(cloth.levels[person.groups.indexOf(name)][3])) { ids.push(i); part.push(name); }
const pick = (v: ArrayLike<number>, n: number) => ids.flatMap((i) => Array.from({ length: n }, (_, k) => v[i * n + k])), P = Float32Array.from(pick(g.position.array, 3)), J = pick(g.skinIndex.array, 4), S = pick(g.skinWeight.array, 4), bones = new Float32Array(BONES * 16);
const shown: any = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, body: any = Object.assign(Object.create(Body.prototype), { animator: a, shown, heads: 0, bed: -1, place: new THREE.Vector3(), frame: new THREE.Matrix4(), seat: new THREE.Matrix4() });
const down = { hips: [0, 1, 0] as Vec3, head: [0, 1.6, 0] as Vec3, falls: false, floor: NaN }, M = new THREE.Matrix4(), v = new THREE.Vector3(), from = opt('from', 0), to = opt('to', 1e9);
let was = structuredClone(game.s.players[0]), look = play.look(), n = 0, cut = 0, run = 0, longest = 0, deepest = 0, by = '', begins = 0, hidden = 0, hides = 0, hiddenMost = 0; const kinds = { free: 0, thin: 0 }, least: number[] = [];
while (play.session.tick < rec.ticks) {
  const next = play.look(), { snapshot, events } = play.next(), p = structuredClone(snapshot.players[0]), t = play.session.tick / 30; if (t > to) break; cam.others = snapshot; cam.army = snapshot.soldiers; for (const e of events) if (e.type === 'shot' && e.shooter === p.id) cam.shot(e.weapon, p.aiming);
  if (p.vehicle === null) for (const k of [0.5, 1]) {
    shown.state = p; const jumped = Math.hypot(p.position[0] - was.position[0], p.position[2] - was.position[2]) > 4; for (let i = 0; i < 3; i++) shown.position[i] = jumped ? p.position[i] : was.position[i] + (p.position[i] - was.position[i]) * k;
    cam.yaw = look[0] + Math.atan2(Math.sin(next[0] - look[0]), Math.cos(next[0] - look[0])) * k; cam.pitch = look[1] + (next[1] - look[1]) * k; shown.yaw = cam.yaw; shown.pitch = cam.pitch; shown.zoom = p.aiming ? 1 : 0;
    const on = body.stands(1 / 60, { level: { world }, local: { state: p }, alpha: k, snapshot, previous: null }); if (on) body.onDeck(() => a.update(1 / 60, shown, null, null)); else a.update(1 / 60, shown, world as never, null);
    down.floor = (a as unknown as { floor?: number }).floor ?? NaN; (cam as { down: unknown }).down = down; (cam as { strikes?: ChaseCamera['strikes'] }).strikes?.(world.course ?? null, snapshot.tick - 1 + k, shown.position, 1 / 60); cam.update(1 / 60, p, shown.position, world, eye as never); 
    M.makeRotationY(a.yaw - (on ? body.heads : 0)); if (on) M.setPosition(body.place).premultiply(body.frame); else M.setPosition(shown.position[0], shown.position[1], shown.position[2]);
    // The lens knows him as he was drawn the picture before.
    if (!args.includes('--without')) outline(a.pose, M, shown.position, ((down as { outer?: number[] }).outer ??= []));
    if (t < from || p.floored || p.stance === 'dead' || p.stance === 'downed') { run = 0; continue; } n++;
    { // Something solid behind where the picture begins and before his head and his chest: he is hidden. Bodies nobody sees count as well.
      const f = [-Math.sin(eye.r[1]) * Math.cos(eye.r[0]), Math.sin(eye.r[0]), -Math.cos(eye.r[1]) * Math.cos(eye.r[0])], low = p.stance === 'crouch' ? 0.65 : 1; let all = p.stance === 'stand' || p.stance === 'crouch';
      for (const up of [1.62, 1.2]) { const d: Vec3 = [shown.position[0] - eye.p[0], shown.position[1] + up * low - eye.p[1], shown.position[2] - eye.p[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; const skip = eye.near / Math.max(0.1, d[0] * f[0] + d[1] * f[1] + d[2] * f[2]); if (skip >= l || solidRay(world, eye.p.map((q, i) => q + d[i] * skip) as Vec3, d, l - skip, true) >= l - skip - 0.12) all = false; }
      if (all) { hidden += 1 / 60; hides += 1 / 60; hiddenMost = Math.max(hiddenMost, hides); } else hides = 0; }
    if (eye.near <= NEAR + 0.01) { run = 0; continue; } begins++;
    rig.write(a.pose, bones); const w = skin(P, J, S, bones); 
    const cp = Math.cos(eye.r[0]), sp = Math.sin(eye.r[0]), cy = Math.cos(eye.r[1]), sy = Math.sin(eye.r[1]), tan = Math.tan((eye.fov * Math.PI) / 360); let near = 9, what = '', lost = 0;
    for (let i = 0; i < ids.length; i++) { v.set(w[i * 3], w[i * 3 + 1], w[i * 3 + 2]).applyMatrix4(M); const x = v.x - eye.p[0], y = v.y - eye.p[1], z = v.z - eye.p[2], flat = -x * sy - z * cy, deep = flat * cp + y * sp; if (deep < 0.05 || Math.abs(x * cy - z * sy) > deep * tan * 1.78 || Math.abs(y * cp - flat * sp) > deep * tan) continue; if (deep < eye.near) lost++; if (deep < near) { near = deep; what = part[i]; } }
    const inner = cam as unknown as { free: number; near: number }, over = eye.near - near; if (near < 9) { const f = (cam as unknown as { fore?: (...n: unknown[]) => number | null }).fore?.(shown.position, [-sy * cp, sp, -cy * cp], cy, -sy, tan); if (f) least.push(near - f); } if (over > 0.005 && lost > 3) { cut += 1 / 60; run += 1 / 60; longest = Math.max(longest, run); if (over > deepest) { deepest = over; by = `${what} at ${t.toFixed(2)} s`; } if (inner.free > inner.near) kinds.free += 1 / 60; else kinds.thin += 1 / 60; } else run = 0;
    if (args.includes('--rows') && (over > 0.005 || t > opt('all', 1e9))) console.log(`${(t - 1 / 30 + k / 30).toFixed(3)} begins ${eye.near.toFixed(2)} (open ${inner.free.toFixed(2)}, wall ${inner.near.toFixed(2)}), he from ${near.toFixed(2)} ${what}, ${lost} points lost, lens ${(cam as unknown as { back: number }).back.toFixed(2)} from him${p.aiming ? ', aims' : ''}${on ? ', on what drives' : ''} ${p.stance}`);
  }
  was = p; look = next;
}
console.log(`${rec.recipe.mission}: ${(n / 60).toFixed(0)} s on his feet, the picture begins further out ${(begins / 60).toFixed(1)} s; cuts into him ${cut.toFixed(2)} s, longest ${longest.toFixed(2)}, deepest ${(deepest * 100).toFixed(0)} cm${by && ` (${by})`}; because of room ${kinds.free.toFixed(2)}, of a wall ${kinds.thin.toFixed(2)}; hidden behind something solid ${hidden.toFixed(2)} s, longest ${hiddenMost.toFixed(2)}`);
least.sort((x, y) => x - y); if (least.length) console.log(`  his nearest part against the balls: ${[0, 0.01, 0.5, 0.99, 1].map((q) => (least[Math.floor((least.length - 1) * q)] * 100).toFixed(0)).join(' ')} cm (least, 1 %, half, 99 %, most; below -3 he is cut)`);
process.exit(0);
