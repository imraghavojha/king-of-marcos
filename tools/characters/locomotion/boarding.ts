// Getting in: how far the view turns by itself from the key until he sits, against the shortest way to the view he drives with, the largest jump of the lens, and how long he is not in the picture. From four sides, for every kind of vehicle of an act.
//   node --experimental-strip-types --no-warnings tools/characters/locomotion/boarding.ts <mission> <act> [--kind glassBoat] [--with ours,arm] [--trace]
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { ChaseCamera } from '../../../src/client/core/camera.ts';
import { Session } from '../../../src/lab/session.ts';
import { Button, type Vec3 } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { camera } from './turns.ts';

const DEG = 180 / Math.PI, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export interface Row { kind: string; from: number; sat: boolean; /** Degrees: turned in all, the shortest way there, the fastest in a second. */ turned: number; short: number; fast: number; /** Metres, seconds. */ jump: number; without: number; }
export async function boarding(mission: string, act: string, way: string, only = '', trace = false): Promise<Row[]> {
  const level = await levelFor(mission), make = await camera(way), out: Row[] = [], start = () => new Session({ mission, act, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
  const first = start(), kinds = [...new Set(first.step([{ seq: 1, moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0, weaponSlot: 0 }]).snapshot.vehicles.map((v) => v.kind as string))].filter((k) => !only || k === only); first.game.world.rest();
  for (const kind of kinds) for (const from of [0, 90, 180, 270]) {
    const game = start(), world = game.game.world; let seq = 0, s = game.step([{ seq: ++seq, moveX: 0, moveY: 0, buttons: 0, yaw: 0, pitch: 0, weaponSlot: 0 }]).snapshot; game.do({ do: 'god', on: true });
    const v = s.vehicles.find((o) => o.kind === kind)!, head = () => { const q = s.vehicles.find((o) => o.id === v.id)!.rotation; return 2 * Math.atan2(q[1], q[3]); }, h = head(), [X, Y, Z] = v.position, x = Math.cos(h), z = -Math.sin(h);
    // At its left door, or its right one if there is no floor; on board of a boat. He looks at it, away from it, along it and back.
    const floor = (k: number) => world.groundHeight(X + k * x * 2.4, Z + k * z * 2.4, Y + 0.6), side = [-1, 1].find((k) => Math.abs(floor(k) - Y) < 0.8), aboard = side === undefined || kind === 'glassBoat';
    const to: Vec3 = aboard ? [X + Math.sin(h) * 1.2, Y + 0.5, Z + Math.cos(h) * 1.2] : [X + side * x * 2.4, Y + 0.1, Z + side * z * 2.4]; game.do({ do: 'teleport', player: 0, to });
    const view: ChaseCamera = make(), lens = new PerspectiveCamera(56, 16 / 9, 0.08, 500), row: Row = { kind, from, sat: false, turned: 0, short: 0, fast: 0, jump: 0, without: 0 }; view.yaw = h + from / DEG;
    let was: Vector3 | null = null, sits = 0, /** Where he is drawn: at the door until he has gone in, though the game has him in his seat already. */ at: Vec3 = to; const q = new Vector3();
    for (let n = 0; n < 210; n++) {
      const before = view.yaw; s = game.step([{ seq: ++seq, moveX: 0, moveY: 0, buttons: n > 45 && n < 48 ? Button.use : 0, yaw: view.yaw, pitch: view.pitch, weaponSlot: 0 }]).snapshot; const me = s.players[0], car = me.vehicle === null ? null : s.vehicles.find((o) => o.id === me.vehicle)!;
      view.others = s as never; view.army = s.soldiers; view.update(1 / 30, me, me.position, world, lens, (car?.kind ?? null) as never, false, car); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); if (n < 45) { if (n === 44) row.short = Math.abs(wrap(head() - view.yaw)) * DEG; continue; }
      const by = Math.abs(wrap(view.yaw - before)) * DEG; row.turned += by; row.fast = Math.max(row.fast, by * 30); const off = lens.position.clone().sub(q.set(...me.position)), jump = was ? off.distanceTo(was) : 0; if (!car || sits > 3) row.jump = Math.max(row.jump, jump); was = off; if (car) sits++;
      if (!car || (car.settles ?? 0) <= 13) at = [...me.position]; q.set(at[0], at[1] + (car ? 1 : 1.5), at[2]); const d = q.distanceTo(lens.position); q.project(lens); const lost = d < 0.27 || q.z > 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1; if (lost) row.without += 1 / 30;
      if (trace) console.log(`${kind} ${from} ${n} ${car ? 'sits' : me.stance}${me.boards ? ' boards' : ''} yaw ${(wrap(view.yaw - head()) * DEG).toFixed(0)} far ${d.toFixed(2)} jump ${jump.toFixed(2)}${lost ? ' LOST' : ''}`);
      if (sits > 75) break;
    }
    row.sat = sits > 0; out.push(row); world.rest();
  }
  return out;
}
if (import.meta.main) {
  const [mission, act] = process.argv.slice(2), text = (k: string) => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1]; };
  for (const way of (text('--with') ?? 'ours,arm').split(',')) for (const r of await boarding(mission, act, way, text('--kind'), process.argv.includes('--trace')))
    console.log(`${way.padEnd(5)} ${r.kind.padEnd(10)} looking ${String(r.from).padStart(3)}° from its way: ${r.sat ? '' : 'NOT SEATED '}turned ${r.turned.toFixed(0)}° (shortest ${r.short.toFixed(0)}°), at most ${r.fast.toFixed(0)}°/s · largest jump ${r.jump.toFixed(2)} m · not in the picture ${r.without.toFixed(2)} s`);
}
