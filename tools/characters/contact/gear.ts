// What a soldier carries on his back against his own arms: people play a mission, and of every living soldier near the first lens the points of his pack are held against his upper arms and forearms.
// No browser, no graphics chip.   node --experimental-strip-types --no-warnings tools/characters/contact/gear.ts 03-dine-in [--seconds 40] [--act id] [--seed 1]
import './asked.ts';
import * as THREE from 'three/webgpu';
import { ChaseCamera } from '../../../src/client/core/camera.ts';
import type { ClientContext } from '../../../src/client/core/context.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import type { Part } from '../../../src/client/characters/army/data.ts';
import { readyEngine } from '../../../src/client/characters/physical/hook.ts';
import { led } from '../../../src/lab/adapter.ts';
import { Session } from '../../../src/lab/session.ts';
import { CHARACTERS } from '../../../src/shared/constants.ts';
import type { Snapshot } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { person } from '../../lab/person.ts';
import { Troop } from './troop.ts';

/** One kind of pack: pictures looked at, how many of them have it more than 3 cm in an arm, the deepest, centimetres, and of whom, when and with which move of the game. */
export interface In { seen: number; bad: number; most: number; who: number; tick: number; anim: number; arm: string }
/** Joints from and to, and how thick that arm is under its sleeve, metres. */
const ARMS = [['left upper arm', 7, 8, 0.045], ['left forearm', 8, 9, 0.035], ['right upper arm', 14, 15, 0.045], ['right forearm', 15, 16, 0.035]] as const;
/** `every`: ticks between two looks. */
export async function gear(mission: string, { seconds = 40, act, seed = 1, every = 3 }: { seconds?: number; act?: string; seed?: number; every?: number } = {}): Promise<Map<string, In>> {
  await readyEngine(); const list = CHARACTERS.slice(0, 2).map((character, id) => ({ id, character, name: '' })), session = new Session({ mission, seed, players: list, difficulty: 'regular', ...(act ? { act } : {}) } as never, (await levelFor(mission))()), { game } = session, { world } = game, people = list.map((_, i) => person(game, seed + i * 31, i)), out = new Map<string, In>();
  const copy = (s: Snapshot): Snapshot => ({ ...s, players: structuredClone(s.players), vehicles: structuredClone(s.vehicles), soldiers: Object.fromEntries(Object.entries(s.soldiers).map(([k, a]) => [k, ArrayBuffer.isView(a) ? (a as Uint8Array).slice(0, s.soldiers.count) : a])) }) as Snapshot;
  let snap = { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: game.s.pickups } as unknown as Snapshot;
  const chase = new ChaseCamera(), camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900), local = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} };
  const ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera, tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [1.5, 0, 0.6] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(''), alpha: 1, snapshot: null, previous: null, local, level: { world, mission: game.mission },
    world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: () => null } } as unknown as ClientContext, troop = new Troop(ctx);
  const until = session.tick + seconds * 30; while (session.tick < until && game.s.objective) {
    const old = copy(snap), step = session.step(people.map((p) => p.play(led(game, snap))), ...people.map((p) => p.look)); snap = step.snapshot; const me = snap.players[0], t = session.tick;
    for (const p of game.s.players) if (p.health > 0 && p.stance !== 'downed') p.health = 100; // it is about those who fall to them
    [chase.yaw, chase.pitch] = people[0].look; chase.update(1 / 30, me, me.position, world, camera, null); camera.updateMatrixWorld(); Object.assign(local, { state: me, position: [...me.position], yaw: chase.yaw, pitch: chase.pitch, seen: [...me.position] }); Object.assign(ctx, { snapshot: snap, previous: old });
    for (const e of step.events) (troop.army as unknown as { event?: (e: unknown, c: ClientContext) => void }).event?.(e, ctx);
    troop.army.update(1 / 30, ctx);
    if (t % every) continue;
    for (const m of troop.men(snap.soldiers.count, snap.soldiers.id)) { if (!m.alive || m.distance > 14 || m.beast) continue; for (const p of m.outfit.parts) if (p.name.startsWith('pack_')) look(troop, m, p, t, out); }
  }
  return out;
}
function look(troop: Troop, m: Man, p: Part, tick: number, out: Map<string, In>) {
  const row = out.get(p.name) ?? { seen: 0, bad: 0, most: 0, who: -1, tick: 0, anim: 0, arm: '' }; out.set(p.name, row); row.seen++; let most = 0, arm = ''; const each = Math.max(1, Math.floor(p.vertexCount / 160)), ends = ARMS.map(([, a, b]) => [troop.at(m.slot, a), troop.at(m.slot, b)]);
  for (let v = 0; v < p.vertexCount; v += each) { const q = troop.skin(m.slot, p, v); if (!Number.isFinite(q[0])) continue; ARMS.forEach(([name, , , thick], i) => {
    const [a, b] = ends[i], d = [0, 1, 2].map((k) => b[k] - a[k]), u = Math.max(0.12, Math.min(1, [0, 1, 2].reduce((s, k) => s + (q[k] - a[k]) * d[k], 0) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))), deep = (thick - Math.hypot(...[0, 1, 2].map((k) => q[k] - a[k] - d[k] * u))) * 100; if (deep > most) { most = deep; arm = name; } }); }
  if (most > 3) row.bad++; if (most > row.most) Object.assign(row, { most: +most.toFixed(1), who: m.id, tick, anim: m.anim, arm });
}
type Game = import('../../../src/sim/index.ts').Game;
if (import.meta.main) {
  const arg = process.argv.slice(2), opt = (k: string) => { const i = arg.indexOf(`--${k}`); return i < 0 ? undefined : arg[i + 1]; }, all = await gear(arg[0], { seconds: +(opt('seconds') ?? 40), act: opt('act'), seed: +(opt('seed') ?? 1) });
  for (const [name, r] of all) console.log(name.padEnd(18), `${r.seen} pictures, ${(r.bad / r.seen * 100).toFixed(0)} % over 3 cm, deepest ${r.most} cm: soldier ${r.who} at ${r.tick}, anim ${r.anim}, ${r.arm}`); process.exit();
}
