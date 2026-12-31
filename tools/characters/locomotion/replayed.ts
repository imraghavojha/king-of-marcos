// The lens in a recorded game in which he falls: his body falls in the game's own hook, the game's own lens looks at it. No graphics chip.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/replayed.ts <recording.json> [--step 4273] [--before 2 --after 6] [--trace [--every 6]]
// Without --step: every time he goes down in it, one line each. --axis: whoever stands before him goes only for what is in his middle, as while walking.
import { readFileSync } from 'node:fs';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import type { Down } from '../../../src/client/core/fallen.ts';
import { Gone, parts, stands as blocks } from '../../../src/client/core/near.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { covered, hides, surface } from '../../../src/client/core/surface.ts';
import { stands } from '../../../src/client/stage/bowl/stands.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { type Recording } from '../../../src/lab/session.ts';
import { Player } from '../../../src/lab/session.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import type { SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { dice, ready } from '../physical/course.ts';

const DEATH = ANIMS.indexOf('death'); const args = process.argv.slice(2), opt = (k: string, or: number) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : Number(args[i + 1]); };
const rec = JSON.parse(readFileSync(args[0], 'utf8')) as Recording, level = await levelFor(rec.recipe.mission), before = opt('before', 2) * 30, after = opt('after', 6) * 30, axis = args.includes('--axis'), steps: number[] = [];
if (args.includes('--step')) steps.push(opt('step', 0)); else { const first = new Player(rec, level()); let was = 0; while (first.session.tick < rec.ticks) { const f = first.next().snapshot.players[0].floored ?? 0; if (f && !was && first.session.tick > (steps.at(-1) ?? -999) + 60) steps.push(first.session.tick); was = f; } }
const player = new Player(rec, level());
settings.fov ||= 60; if (rec.recipe.mission.startsWith('04') && !args.includes('--bare')) hides(stands); const { rig } = await ready('assets/built/characters/players'); dice(); const world = player.session.game.world;
const h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(), cam = new ChaseCamera(), eye = { p: [0, 0, 0] as Vec3, r: [0, 0], fov: 60, near: 0.08, position: { fromArray: (a: number[]) => { eye.p = [a[0], a[1], a[2]]; } }, rotation: { set: (x: number, y: number) => { eye.r = [x, y]; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
const ctx = { params: new URLSearchParams(''), camera: new PerspectiveCamera(), world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, max: number) => world.groundHeight(x, z, max) }, environment: { wetness: 0, snow: 0 }, level: { world }, snapshot: null } as unknown as ClientContext;
let p = structuredClone(player.session.game.s.players[0]), was: Vec3 = [...p.position]; const s: Shown = { state: p, position: [...p.position], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, down: Down = { hips: [0, 1, 0], head: [0, 1.6, 0], falls: false };
for (let i = 0; i < 200 && !h.body; i++) { h.before(ctx, an, s); an.update(1 / 60, s, world as never, null); h.draws(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); }
for (const [i, step] of steps.entries()) {
const from = step - before, to = Math.min(rec.ticks, step + after, (steps[i + 1] ?? 1e9) - before); let hidden = 0, run = 0, longest = 0, n = 0, least = 9, near = 9, short = 0, men = 0, menRun = 0, menMost = 0, fills = 0, fillsRun = 0, fillsMost = 0; const gone = new Gone<number>(), who = new Set<number>();
while (player.session.tick < from) player.next();
p = structuredClone(player.session.game.s.players[0]); was = [...p.position]; let look = player.look();
while (player.session.tick < to) {
  const next = player.look(), { snapshot, events } = player.next(); p = structuredClone(snapshot.players[0]); (ctx as { snapshot: unknown }).snapshot = snapshot; for (const e of events as SimEvent[]) h.event(e); cam.others = snapshot; cam.army = snapshot.soldiers;
  for (const k of [0.5, 1]) {
    s.state = p; for (let i = 0; i < 3; i++) s.position[i] = was[i] + (p.position[i] - was[i]) * k; s.yaw = cam.yaw = opt('turn', 0) + look[0] + Math.atan2(Math.sin(next[0] - look[0]), Math.cos(next[0] - look[0])) * k; s.pitch = cam.pitch = look[1] + (next[1] - look[1]) * k; cam.down = down; cam.update(1 / 60, p, s.position, world, eye as never);
    h.before(ctx, an, s); an.update(1 / 60, s, world as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.draws(1 / 60, ctx, an, s, mount);
    const q = an.pose.p, c = Math.cos(an.yaw), z = Math.sin(an.yaw), at = (b: number): Vec3 => [s.position[0] + q[b * 3] * c + q[b * 3 + 2] * z, s.position[1] + q[b * 3 + 1], s.position[2] + q[b * 3 + 2] * c - q[b * 3] * z], hips = at(B.pelvis), head = at(B.head);
    down.falls = h.falls; for (let i = 0; i < 3; i++) { down.hips[i] = hips[i] - s.position[i]; down.head[i] = head[i] - s.position[i]; }
    const sees = (w: Vec3) => { const d: Vec3 = [w[0] - eye.p[0], w[1] - eye.p[1], w[2] - eye.p[2]], l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l; return Math.min(covered(eye.p, d, l), solidRay(world, [...eye.p], d, l, true)) > l - 0.25; }, much = (cam as unknown as { fallen: { much: number } }).fallen.much, blind = !sees(hips) && !sees(head);
    // Men with their whole width, a shield and a hat: does one who has not gone away for the lens cover his hips and head, and how much of the picture does he fill?
    const seen: Vec3 = [...s.position], q_ = snapshot.soldiers, tan = Math.tan((eye.fov * Math.PI) / 360), cy = Math.cos(eye.r[1]), sy = Math.sin(eye.r[1]), cp = Math.cos(eye.r[0]), sp = Math.sin(eye.r[0]); cam.sights(s.position, seen); let covers = 0, share = 0;
    for (let i = 0; i < q_.count; i++) {
      const at: Vec3 = [q_.x[i], q_.y[i], q_.z[i]]; if (q_.anim[i] === DEATH || q_.engine?.[i] || Math.hypot(at[0] - eye.p[0], at[2] - eye.p[2]) > 7) { gone.forget(q_.id[i]); continue; } const rides = !!(q_.flags[i] & 8);
      const lying = down.falls && !axis, { far, hides } = blocks(eye.p, lying ? parts({ seen, position: s.position, down }) : [seen], at, q_.yaw[i], rides ? 'rider' : 'man', lying); if (gone.ask(q_.id[i], far, 1 / 60) > 0.5 || !much) continue;
      const wide = 0.5, tall = rides ? 2.7 : 2.05, cuts = (w: Vec3) => { const x = w[0] - eye.p[0], z = w[2] - eye.p[2], l = Math.hypot(x, z), dx = at[0] - eye.p[0], dz = at[2] - eye.p[2], ahead = (dx * x + dz * z) / l, y = eye.p[1] + ((w[1] - eye.p[1]) * ahead) / l; return ahead > 0.1 && ahead < l - 0.3 && Math.abs(dx * z - dz * x) / l < wide && y > at[1] && y < at[1] + tall; };
      if (cuts(hips) && cuts(head)) { covers = 1; who.add(q_.id[i]); }
      const X = at[0] - eye.p[0], Z = at[2] - eye.p[2], b = X * sy + Z * cy, flat = -b; if (flat < 0.15) continue; const x = (X * cy - Z * sy) / (flat * tan * 1.78), w = wide / (flat * tan * 1.78), up = (h_: number) => { const Y = h_ - eye.p[1], deep = Math.max(0.05, flat * cp + Y * sp); return (Y * cp - flat * sp) / (deep * tan); };
      share = Math.max(share, (Math.max(0, Math.min(1, x + w) - Math.max(-1, x - w)) * Math.max(0, Math.min(1, up(at[1] + tall)) - Math.max(-1, up(at[1])))) / 4);
    }
    if (much > 0.5) { if (covers) { men += 1 / 60; menRun += 1 / 60; menMost = Math.max(menMost, menRun); } else menRun = 0; if (share > 0.25) { fills += 1 / 60; fillsRun += 1 / 60; fillsMost = Math.max(fillsMost, fillsRun); } else fillsRun = 0; }
    if (much || h.falls) { n++; if (blind) { hidden += 1 / 60; run += 1 / 60; longest = Math.max(longest, run); } else run = 0; if (much > 0.99) { const l = Math.hypot(eye.p[0] - hips[0], eye.p[1] - hips[1], eye.p[2] - hips[2]); near = Math.min(near, l); if (l < 2.5) short += 1 / 60; } least = Math.min(least, eye.p[1] - surface(world, eye.p[0], eye.p[2], eye.p[1] + 0.3)); }
    if (args.includes('--trace') && Math.round((player.session.tick - from) * 2 + k * 2) % opt('every', 6) === 0) console.log(`${((player.session.tick - step) / 30).toFixed(2)} ${p.stance} floored ${p.floored ?? 0} falls ${+h.falls} much ${much.toFixed(2)} feet ${s.position.map((v) => v.toFixed(2)).join(' ')} hips ${hips.map((v) => v.toFixed(2)).join(' ')} lens ${eye.p.map((v) => v.toFixed(2)).join(' ')} ground there ${world.groundHeight(eye.p[0], eye.p[2]).toFixed(2)} ${blind ? 'BLIND' : 'sees'}`);
  }
  was = [...p.position]; look = next;
}
if (n) console.log(`${rec.recipe.mission} step ${step} apart ${player.apart}; ${(n / 60).toFixed(1)} s of falling: hidden behind solid things ${hidden.toFixed(2)} s, longest ${longest.toFixed(2)}, least over the ground ${least.toFixed(2)} m, nearest to him ${near.toFixed(2)} m, nearer than 2.5 m ${short.toFixed(2)} s; behind a man ${men.toFixed(2)} s, longest ${menMost.toFixed(2)}; a man fills over a quarter ${fills.toFixed(2)} s, longest ${fillsMost.toFixed(2)}`);
}
process.exit(0);
