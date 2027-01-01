// What the picture shows of a fight at arm's length: he himself, and those who strike at him. The real game plays: rules, walls, soldiers. Only the hand on the keys is written down.
//   node --experimental-strip-types --no-warnings tools/characters/locomotion/scuffle.ts [scene ...] [--trace] [--spread] [--with=ours|arm|path/to/camera.ts]
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import { hides } from '../../../src/client/core/near.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { Session } from '../../../src/lab/session.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { Button as K, type UnitId, type Vec3 } from '../../../src/shared/types.ts';
import { Drawn } from './drawn.ts';
import { levelFor } from '../../lab/level.ts';
import { Eye, camera, type Make } from './turns.ts';

/** Stick x and y, buttons, seconds, and degrees the hand turns meanwhile, to the right and up. */
export type Step = readonly [x: number, y: number, keys: number, seconds: number, right?: number, up?: number];
export interface Scene { mission: string; act?: string; at: Vec3; yaw: number; units: UnitId[]; /** Where they stand, x and z from him. */ from: readonly (readonly [number, number])[]; keys: readonly Step[] }
const DEATH = ANIMS.indexOf('death'), AIM = K.aim, FIRE = K.fire;
const three: UnitId[] = ['levy', 'sergeant', 'levy'];
/** The hand of a blind player at the lockers (Dan, order 20), and what anybody does with his back to a wall. */
const LOCKERS: readonly Step[] = [[0, 0, 0, 0.6], [0, 0, 0, 0.2, 40], [0, 1, K.sprint, 2.5], [0, 0, 0, 0.3, 180], [0, 0, AIM, 0.5], [0, 0, AIM | FIRE, 0.1], [0, 0, AIM, 0.4], [0, 0, AIM | FIRE, 0.1], [0, 0, AIM, 0.9], [0, 0, 0, 0.8]];
const CORNERED: readonly Step[] = [[0, 0, 0, 2.5], [0, -1, 0, 1], [0, 0, 0, 1], [1, 0, 0, 0.8], [0, 0, 0, 0.6, 90], [0, 0, 0, 0.8], [-1, 0, 0, 0.8], [0, 0, 0, 0.4, -180], [0, 0, 0, 1.2], [0, 0, AIM, 1], [0, 0, 0, 1]];
export const SCENES: Record<string, Scene> = {
  lockers: { mission: '06-home-court', at: [614.23, -36.06, 141.69], yaw: 1.84 + Math.PI, units: three, from: [[-1.8, 1.4], [-2, -0.8], [2.4, 1.6]], keys: LOCKERS },
  wall: { mission: '06-home-court', at: [619.87, -36.11, 144], yaw: 1.14 + Math.PI, units: three, from: [[-2.4, -1.4], [-2.2, 0.2], [-1, -2.6]], keys: CORNERED },
  /** As filmed on 31 December: he backs into the wall, and the lens rose over them until he was a cap at the lower edge. */
  backed: { mission: '06-home-court', at: [619.87, -36.11, 144], yaw: 4.28, units: ['sergeant', 'levy', 'levy'], from: [[-2.4, -1.4], [-2.2, 0.2], [-1, -2.6]], keys: [[0, 0, 0, 1.5], [0, -1, 0, 1], [0, 0, 0, 0.6], [1, 0, 0, 0.8], [0, 0, 0, 0.5, 90], [-1, 0, 0, 0.8], [0, 0, 0, 0.4, -180], [0, 0, 0, 0.8], [0, 0, AIM, 1], [0, 0, 0, 0.8]] },
  /** Among the weights, as the second review filmed it: he backs in between the racks, they come after him, and the hand turns once round while he is struck and pushed. */
  weights: { mission: '06-home-court', at: [607.2, -36.11, 123], yaw: (135 * Math.PI) / 180, units: three, from: [[-2, -1], [-1.5, 1], [-3, -2.5]], keys: [[0, 0, 0, 0.5], [0, -1, 0, 1.6], [0, 0, 0, 0.6], [0, 0, 0, 3, 360], [0, 0, 0, 0.5], [0, 0, 0, 3, -360], [0, 0, 0, 0.5], [0, 0, 0, 3, 360], [0, 0, 0, 0.4]] },
  gap: { mission: '05-still-water', act: 'coats', at: [856, -39.96, -525], yaw: 1.5, units: three, from: [[-1.6, 1.4], [1.8, 1.4], [0.2, -2.4]], keys: CORNERED },
  corridor: { mission: '12-quiet-floor', at: [NaN, 0, 0], yaw: 0, units: three, from: [[0.3, -2.4], [-0.4, -3.4], [0.2, 2.8]], keys: CORNERED },
  open: { mission: '04-new-year', act: 'The bowl', at: [NaN, 0, 0], yaw: 0, units: [...three, 'levy', 'spearman'] as UnitId[], from: [[2.2, 1.4], [2.6, -0.6], [-1.8, 2.6], [-2.4, -0.4], [0.4, -2.6]], keys: CORNERED },
};

export interface Report { frames: number; /** Shares of the pictures: his head or shoulders out of it; */ lost: number; /** head and shoulders in it, but not his chest: the lens is close; */ bust: number; /** his whole upper body hidden by somebody, who stays whole; */ covered: number; /** or who is faded for that, so that he is seen through him, see VEIL in near.ts; only his cap at the lower edge; */ veiled: number; low: number; /** at least one who stands within 2.2 m of him is in the picture, of those with somebody there; */ foe: number; /** the same, of those in which one stands before or beside him and a lens with nothing in its way would show him: the rest is where the hand looks. Whoever stands behind him stands between him and the lens; */ due: number; /** a wall within a metre fills more than a third. */ wall: number; /** Metres: how far the lens hangs over his eyes at most, and how near it comes. */ high: number; near: number; /** Largest step of the lens against him in a thirtieth of a second. */ step: number; /** Seconds: the longest stretch without him (not drawn, outside or behind a wall), and with an attacker within 2.2 m but none of them in the picture. */ without: number; alone: number; /** What one picture after the other has of him, and what the lens did for it, see turns.ts. */ eye: Eye; rows: string[] }
export async function scuffle(scene: Scene, seed = 1, make: Make = () => new ChaseCamera()): Promise<Report> {
  const { mission, act } = scene, game = new Session({ mission, act, seed, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const view = make(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 500), world = game.game.world, start = game.game.s.players[0], at = Number.isNaN(scene.at[0]) ? ([...start.position] as Vec3) : scene.at;
  view.yaw = Number.isNaN(scene.at[0]) ? start.yaw : scene.yaw; game.do({ do: 'god', on: true }); if (!Number.isNaN(scene.at[0])) game.do({ do: 'teleport', player: 0, to: at });
  for (const [i, unit] of scene.units.entries()) { const [x, z] = scene.from[i], to: Vec3 = [at[0] + x, 0, at[2] + z]; to[1] = world.groundHeight(to[0], to[2], at[1] + 0.6); game.game.runtime.act({ spawn: { unit, at: to, group: 'scuffle' } }); }
  const out: Report = { frames: 0, lost: 0, bust: 0, covered: 0, veiled: 0, low: 0, foe: 0, due: 0, wall: 0, high: 0, near: 9, step: 0, without: 0, alone: 0, eye: new Eye(), rows: [] }; let lone = 0; const him = await Drawn.of(world, start); const free = lens.clone(); let seq = 0, foes = 0, could = 0, was: Vec3 | null = null; const q = new Vector3(), d = new Vector3();
  const spot = (x: number, y: number, z: number, by = lens) => { q.set(x, y, z); d.copy(q).applyMatrix4(by.matrixWorldInverse); q.project(by); return d.z < -0.05 && Math.abs(q.x) < 0.97 && Math.abs(q.y) < 0.97; };
  for (const [x, y, keys, seconds, right = 0, up = 0] of scene.keys) for (let n = Math.round(seconds * 30), i = 0; i < n; i++) {
    view.turn((-right * Math.PI) / 180 / n, (up * Math.PI) / 180 / n);
    const { snapshot: s, events } = game.step([{ seq: ++seq, moveX: x, moveY: y, buttons: keys, yaw: view.yaw + view.glance, pitch: view.pitch - view.tip, weaponSlot: 0 }]), me = s.players[0], [X, Y, Z] = me.position, army = s.soldiers;
    view.others = s as never; view.army = army; view.down = him.down; view.update(1 / 30, me, me.position, world, lens); him.step(1 / 30, me, me.position, s, events, view, lens.position.toArray() as Vec3); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); out.eye.look(1 / 30, view, lens, me, world, seq >= 15, him); if (seq < 15) continue; const undrawn = out.eye.say.startsWith('not drawn');
    const eye = lens.position.toArray() as Vec3, tall = me.stance === 'crouch' ? 0.65 : 1; out.frames++;
    const head = spot(...him.head), headY = q.y, headX = q.x, shoulders = spot(...him.neck), chest = spot(...him.chest), stands = me.stance === 'stand' || me.stance === 'crouch'; if (undrawn || !head || (!shoulders && !me.aiming && !me.swimming)) out.lost++; else if (!chest && !me.aiming && !me.swimming) out.bust++; if (stands && headY < -0.5) out.low++;
    const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw); free.position.set(X + sin * 2.3 + cos * 0.5, Y + 1.7 * tall, Z + cos * 2.3 - sin * 0.5); free.rotation.set(0, view.yaw, 0, 'YXZ'); free.updateMatrixWorld(); free.matrixWorldInverse.copy(free.matrixWorld).invert();
    let who = '', hidden = false, close = 0, seen = 0, might = false, place = ''; for (let k = 0; k < army.count; k++) { if (army.anim[k] === DEATH) continue; const p: Vec3 = [army.x[k], army.y[k], army.z[k]]; if (hides(eye, me.position, p, 1.9)) { hidden = true; who += ` by ${Math.hypot(p[0] - X, p[2] - Z).toFixed(2)} m, ${ANIMS[army.anim[k]]}, unit ${army.unit[k]}, high ${(p[1] - Y).toFixed(2)}`; } if (Math.hypot(p[0] - X, p[2] - Z) < 2.2 && Math.abs(p[1] - Y) < 1.5) { close++; place += ` ${((p[0] - X) * cos - (p[2] - Z) * sin).toFixed(1)}/${(-(p[0] - X) * sin - (p[2] - Z) * cos).toFixed(1)}`; if (spot(p[0], p[1] + 1.35, p[2])) seen++; might ||= (p[0] - X) * -sin + (p[2] - Z) * -cos > 0 && spot(p[0], p[1] + 1.35, p[2], free); } }
    if (hidden) { if (view.atHim) out.veiled++; else out.covered++; } lone = close && !seen ? lone + 1 / 30 : 0; out.alone = Math.max(out.alone, lone); if (close) { foes++; if (seen) out.foe++; if (might) { could++; if (seen) out.due++; } }
    let near = 0; const e = lens.matrixWorld.elements, t = Math.tan((lens.fov * Math.PI) / 360); for (let a = 0; a < 10; a++) for (let b = 0; b < 5; b++) { const u = ((a + 0.5) / 5 - 1) * t * (16 / 9), v = (1 - (b + 0.5) / 2.5) * t, r: Vec3 = [e[0] * u + e[4] * v - e[8], e[1] * u + e[5] * v - e[9], e[2] * u + e[6] * v - e[10]], l = Math.hypot(...r); if (solidRay(world, eye, r.map((c) => c / l) as Vec3, l, true) < l) near++; } if (near > 17) out.wall++;
    const off: Vec3 = [eye[0] - X, eye[1] - Y, eye[2] - Z]; out.high = Math.max(out.high, off[1] - 1.62 * tall); out.near = Math.min(out.near, Math.hypot(off[0], off[1] - 1.5 * tall, off[2])); if (was) out.step = Math.max(out.step, Math.hypot(off[0] - was[0], off[1] - was[1], off[2] - was[2])); was = off;
    out.rows.push(`${(seq / 30).toFixed(2)} ${/jump [\d.]+/.exec(out.eye.say)?.[0] ?? ''}${right ? ` hand ${(right / n).toFixed(0)}` : ''} at ${X.toFixed(2)} ${Y.toFixed(2)} ${Z.toFixed(2)} ${me.stance}${me.aiming ? ' aims' : ''} head ${headX.toFixed(2)} ${headY.toFixed(2)}${undrawn ? ' UNDRAWN' : ''}${head && (shoulders || me.aiming) ? (chest || me.aiming ? '' : ' BUST') : ' OUT'}${hidden ? ' COVERED' + who : ''} head ${(him.head[1] - Y).toFixed(2)} high, ${Math.hypot(...him.head.map((v, i) => v - eye[i])).toFixed(2)} far, gone ${him.gone.toFixed(2)}${view.atHim ? "" : " OTHER LENS"}${him.down.falls ? " falls" : ""} part ${him.part} at ${him.near.toFixed(2)} foes ${seen}/${close}${might && !seen ? ' MISSED' : ''} right/ahead${place} fov ${lens.fov.toFixed(0)} wall ${near} back ${Math.hypot(off[0], off[2]).toFixed(2)} over ${(off[1] - 1.62 * tall).toFixed(2)} look ${lens.rotation.x.toFixed(2)} ${JSON.stringify(Object.fromEntries(['crush', 'over', 'lift', 'tight', 'open', 'round', 'raise', 'cramped', 'nod', 'skirt', 'passing', 'before', 'walled', 'pitch', 'bows', 'nod'].map((k) => [k, typeof (view as never)[k] === 'number' ? +((view as never)[k] as number).toFixed(2) : (view as never)[k]])))}`);
  }
  world.rest(); const n = out.frames; for (const k of ['lost', 'bust', 'covered', 'veiled', 'low', 'wall'] as const) out[k] /= n; out.foe = foes ? out.foe / foes : 1; out.due = could ? out.due / could : 1; out.without = out.eye.longest; return out;
}
/** The same fight begun a little differently: another seed, up to 0.4 m from there, turned by up to 15 degrees, the men half a metre nearer or further. No two runs of the game are alike, and a rule that holds in one only is none. */
export const VARIANTS = 12;
export function varied(scene: Scene, n: number): [Scene, number] {
  if (!n) return [scene, 1]; const a = n * 2.4, far = 0.4 * Math.sqrt(n / VARIANTS), stretch = 1 + 0.25 * Math.sin(n * 1.7);
  return [{ ...scene, at: [scene.at[0] + far * Math.cos(a), scene.at[1], scene.at[2] + far * Math.sin(a)], yaw: scene.yaw + 0.26 * Math.sin(n * 2.9), from: scene.from.map(([x, z]) => [x * stretch, z * stretch] as const) }, 1 + (n % 4)];
}
const SHARES = ['lost', 'bust', 'covered', 'veiled', 'low', 'foe', 'due', 'wall'] as const; type Share = (typeof SHARES)[number];
/** Mean and worst of all variants, for each of the shares. */
export async function spread(scene: Scene, some = VARIANTS, make?: Make) {
  const all: Report[] = []; for (let n = 0; n < some; n++) all.push(await scuffle(...varied(scene, n), make));
  const of = (k: Share) => { const v = all.map((r) => r[k]), worst = k === 'foe' || k === 'due' ? Math.min(...v) : Math.max(...v); return { mean: v.reduce((p, q) => p + q, 0) / v.length, worst, which: v.indexOf(worst) }; };
  const eye = new Eye(); for (const r of all) eye.add(r.eye);
  return { eye, without: Math.max(...all.map((r) => r.without)), alone: Math.max(...all.map((r) => r.alone)), ...(Object.fromEntries(SHARES.map((k) => [k, of(k)])) as Record<Share, ReturnType<typeof of>>), all };
}
if (process.argv[1]?.endsWith('scuffle.ts')) {
  const names = process.argv.slice(2).filter((a) => !a.startsWith('--')), trace = process.argv.includes('--trace'), make = await camera(process.argv.find((a) => a.startsWith('--with='))?.slice(7) ?? 'ours'), only = Number(process.argv.find((a) => a.startsWith('--variant='))?.slice(10) ?? 0); for (const name of names.length ? names : Object.keys(SCENES)) {
    if (process.argv.includes('--spread')) { const r = await spread(SCENES[name], VARIANTS, make); console.log(`${name}, ${VARIANTS} fights, mean / worst (which): ` + SHARES.map((k) => `${k} ${(r[k].mean * 100).toFixed(1)} / ${(r[k].worst * 100).toFixed(1)} (${r[k].which})`).join(' · ') + `\n   ${r.eye} · an attacker near and none in sight for ${r.alone.toFixed(2)} s at most`); continue; }
    const r = await scuffle(...varied(SCENES[name], only), make), pc = (v: number) => `${(v * 100).toFixed(0)} %`; if (trace) for (const [i, row] of r.rows.entries()) if (i % (process.argv.includes("--all") ? 1 : 3) === 0 || row.includes('jump')) console.log(row);
    console.log(`${name}: ${r.frames} pictures · he is out of it ${pc(r.lost)} · head and shoulders only ${pc(r.bust)} · somebody covers him ${pc(r.covered)} · only his cap, low down ${pc(r.low)} · an attacker in sight ${pc(r.foe)}, of those a free lens would show ${pc(r.due)} · wall right before the lens ${pc(r.wall)} · lens ${r.high.toFixed(2)} m over his eyes, ${r.near.toFixed(2)} m near, step ${r.step.toFixed(2)} m\n   ${r.eye} · none in sight ${r.alone.toFixed(2)} s`);
  }
}
