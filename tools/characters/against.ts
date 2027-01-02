// Somebody with something solid close to him is struck, shot down or thrown. Does the body one sees stay with the body that collides? Each part is asked how deep it is in
// something solid, seen from the line over his feet, and how far his head is from there. The real game plays and the real Body draws; no browser.
// node --experimental-strip-types --no-warnings tools/characters/against.ts [place ...] [--how struck,down,blast] [--who player,friend,soldier] [--face 0,90,180,270] [--trace] [--json file]
// Needs the engine of the physical bodies, so it goes through tools/heavy.sh like the others.
import './contact/asked.ts';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import type { ClientContext } from '../../src/client/core/context.ts';
import { B } from '../../src/client/characters/players/data.ts';
import { readyEngine } from '../../src/client/characters/physical/hook.ts';
import { Session } from '../../src/lab/session.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { explode, hurt, wound } from '../../src/sim/combat.ts';
import type { World } from '../../src/sim/world.ts';
import { levelFor } from '../lab/level.ts';
import { Crew } from './contact/crew.ts';
import { solids, through, type P3 } from './contact/solid.ts';
import { Troop } from './contact/troop.ts';

type V = [number, number, number];
/** A place before something solid: the nearest thing at the height of his chest or his head is the wall; the bench is low. */
export const PLACES: Record<string, { mission: string; act?: string; at: V; on?: boolean }> = {
  lockers: { mission: '06-home-court', act: 'yard', at: [614.2, -36.06, 141.7] }, bench: { mission: '06-home-court', act: 'yard', at: [614.2, -36.06, 141.7] }, weights: { mission: '06-home-court', act: 'yard', at: [607.2, -36.11, 123] }, wall: { mission: '06-home-court', act: 'yard', at: [619.87, -36.11, 144] },
  house: { mission: '01-quiet-hours', at: [3523.7, -25.33, -294.7] }, corridor: { mission: '12-quiet-floor', at: [NaN, 0, 0] },
  // On top of a cabinet in the bedroom, 55 cm high and narrower than he is long: `on` keeps him up there, where he would stand before the nearest wall otherwise.
  perch: { mission: '01-quiet-hours', at: [3524.7, -24.88, -295.7], on: true },
};
/** `far`: a soldier too many for a simulated body, whom army/falls.ts lays down. */
export const HOWS = ['struck', 'down', 'blast'] as const, WHO = ['player', 'friend', 'soldier', 'far'] as const;
export type How = (typeof HOWS)[number]; export type Who = (typeof WHO)[number];
/** Half of a head and of a chest: so far before the joint something solid may begin. */
const HEAD = 0.09, CHEST = 0.1, FAR = 3.5, NAMES = ['forearmL', 'handL', 'forearmR', 'handR', 'calfL', 'footL', 'toeL', 'calfR', 'footR', 'toeR'], LIMBS = [B.forearmL, B.handL, B.forearmR, B.handR, B.calfL, B.footL, B.toeL, B.calfR, B.footR, B.toeR];
export interface Result { /** Metres from the place to the wall, 9 if there is none. */ wall: number; place: string; how: How; who: Who; face: number; /** Metres of the head, the chest, the hips and of an arm or a leg behind a surface, at worst. */ head: number; chest: number; hips: number; limbs: number; /** Seconds the head is more than 3 cm in. */ seconds: number; /** Metres between his head and the line over his feet, at worst while the game has him on his feet. */ off: number; /** Seconds he lies with a foot more than 0.35 m over his head, a second and more after he was shot down. */ upside: number; what: string; rows: string[] }

/** From a place the way to the nearest solid thing, x and z, and how far that is. */
function nearest(world: World, [x, y, z]: P3 & number[], low = false): { x: number; z: number; d: number } {
  const best = { x: 0, z: 1, d: 9 }; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, u = Math.sin(a), w = Math.cos(a); let d = 9; for (const h of low ? [0.5, 1.1, 1.5] : [1.1, 1.5]) if (world.ray(x, y + h, z, u, 0, w, FAR) >= 0) d = Math.min(d, world.distance); if (d < best.d) Object.assign(best, { x: u, z: w, d }); } return best;
}
const levels = new Map<string, Awaited<ReturnType<typeof levelFor>>>();
export async function against(place: string, how: How, who: Who, face = 0, seed = 1): Promise<Result> {
  const army = who === 'soldier' || who === 'far';
  const { mission, act, at, on } = PLACES[place]; let level = levels.get(mission); if (!level) levels.set(mission, (level = await levelFor(mission))); await readyEngine();
  const s = new Session({ mission, act, seed, players: [{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'dhruv', name: '' }], difficulty: 'regular' } as never, level()), g = s.game, { world } = g, n = who === 'friend' ? 1 : 0;
  if (!army) s.do({ do: 'alone', on: true }); const from = Number.isNaN(at[0]) ? ([...g.s.players[0].position] as V) : at, wall = nearest(world, from, place === 'bench'), gap = on ? 0 : wall.d - 0.42, spot: V = [from[0] + wall.x * gap, from[1], from[2] + wall.z * gap]; spot[1] = world.groundHeight(spot[0], spot[2], from[1] + (on ? 0.1 : 0.6));
  const look = Math.atan2(wall.x, wall.z) + (face * Math.PI) / 180, aside: V = [spot[0] - wall.x * 3, spot[1], spot[2] - wall.z * 3];
  const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.05, 900); camera.position.set(spot[0] - wall.x * 2.4, spot[1] + 1.7, spot[2] - wall.z * 2.4); camera.lookAt(spot[0], spot[1] + 1, spot[2]); camera.updateMatrixWorld();
  const local: Record<string, unknown> = { state: null, position: [0, 0, 0], yaw: 0, pitch: 0, aim: [0, 0, 0], zoom: 0, shoulder: 1, depth: -Infinity, seen: [0, 0, 0], shake() {} };
  const ctx = { renderer: { backend: {} }, scene: new THREE.Scene(), camera, tier: 'high', environment: { weather: 'clear', hour: 12, day: 363, wetness: 0, snow: 0, wind: [1.5, 0, 0.6] }, assets: {}, transport: { playerId: 0 }, params: new URLSearchParams(who === 'far' ? 'body=0' : ''), alpha: 1, snapshot: null, previous: null, local, level: { world, mission: g.mission },
    world: { groundHeight: (x: number, z: number) => world.groundHeight(x, z), floorBelow: (x: number, z: number, y: number) => world.groundHeight(x, z, y), raycast: (o: Vec3, d: Vec3, l: number) => (world.ray(...o, ...d, l) >= 0 ? { distance: world.distance, point: [0, 1, 2].map((k) => o[k] + d[k] * world.distance), normal: [0, 1, 0] } : null) } } as unknown as ClientContext;
  const crew = new Crew(), troop = army ? new Troop(ctx) : null, out: Result = { place, how, who, face, head: 0, chest: 0, hips: 0, limbs: 0, seconds: 0, off: 0, upside: 0, what: '', wall: wall.d, rows: [] }, heard = new Set<SimEvent>();
  s.do({ do: 'teleport', player: n, to: army ? aside : spot }); s.do({ do: 'teleport', player: 1 - n, to: aside }); let man = -1; if (troop) { const a = g.s.army; g.runtime.act({ spawn: { unit: 'levy', at: spot, group: 'against' } } as never); man = a.view.count - 1; for (let i = 0; i < a.view.count; i++) if (Math.hypot(a.view.x[i] - spot[0], a.view.z[i] - spot[2]) < 0.9) man = i; a.view.x[man] = spot[0]; a.view.z[man] = spot[2]; a.view.yaw[man] = look; }
  let snap = null as Snapshot | null, seq = 0, began = -1; const id = troop ? g.s.army.view.id[man] : 0, last: V = [...spot];
  for (let t = 0; t < (troop ? 110 : how === 'struck' ? 165 : 150); t++) {
    const backs = t < 22 && !troop && !on, me = g.s.players[n];
    if (t === (troop ? 12 : 45) || (how === 'struck' && t > 45 && t < 130 && (t - 45) % 15 === 0)) {
      if (began < 0) began = t; const by = how === 'struck' ? [0, 0.7, -0.7, 0.3, -1.1, 1.1][((t - 45) / 15) % 6] : 0.25, a = Math.atan2(-wall.x, -wall.z) + by, o: V = [last[0] + Math.sin(a) * 1.3, last[1] + 1.3, last[2] + Math.cos(a) * 1.3], old = g.events.length;
      if (troop) wound(g, man, 999, [-Math.sin(a) * 5, 0.4, -Math.cos(a) * 5], 'bullet' as never); else if (how === 'blast') explode(g, [o[0], last[1] + 0.2, o[2]], 5, 'grenade' as never, 60, true); else { if (how === 'struck') me.health = 100; hurt(g, me, how === 'down' ? 999 : 14, o, false, how === 'struck'); }
      for (const e of g.events.slice(old)) { heard.add(e); crew.event(e); if (troop) troop.army.events([e] as never, ctx as never); }
    }
    if (troop && began < 0) { const v = g.s.army.view; man = [...v.id.subarray(0, v.count)].indexOf(id); if (man < 0) throw new Error('the soldier is gone'); v.x[man] = spot[0]; v.z[man] = spot[2]; v.yaw[man] = look; }
    const old = snap, step = s.step(g.s.players.map((p, i) => ({ seq: ++seq, moveX: 0, moveY: 0, buttons: 0, yaw: i === n && !troop ? look : p.yaw, pitch: 0, weaponSlot: 0, ...(i === n && backs ? { moveX: Math.round(-Math.sin(((face) * Math.PI) / 180)), moveY: -Math.round(Math.cos((face * Math.PI) / 180)) } : {}) })) as never); snap = structuredClone(step.snapshot) as Snapshot;
    const own = snap.players[0]; Object.assign(local, { state: own, position: [...own.position], seen: [...own.position], yaw: own.yaw, aim: [own.position[0] - Math.sin(own.yaw) * 9, own.position[1] + 1.45, own.position[2] - Math.cos(own.yaw) * 9] }); Object.assign(ctx, { snapshot: snap, previous: old ?? snap });
    for (const e of step.events) if (!heard.has(e)) { crew.event(e); troop?.army.events([e] as never, ctx as never); } if (troop) troop.army.update(1 / 30, ctx); crew.update(1 / 30, ctx, snap); if (t < 8) await new Promise((r) => setTimeout(r, 2)); if (began < 0) { const p = troop ? null : snap.players[n]; if (p) { last[0] = p.position[0]; last[1] = p.position[1]; last[2] = p.position[2]; } continue; }
    let feet: P3, parts: { head: V; chest: V; hips: V; limbs: V[] }, stands = false, stance = '';
    if (troop) { const m = [...troop.men(snap.soldiers.count, snap.soldiers.id)].find((k) => k.id === id); if (!m) continue; const r = troop.data.skeletons[0].rest, at_ = (b: number) => troop.at(m.slot, b, [r[b * 3], r[b * 3 + 1], r[b * 3 + 2]]); feet = last; parts = { head: at_(B.head), chest: at_(B.chest), hips: at_(B.pelvis), limbs: LIMBS.map(at_) }; stance = m.alive ? 'alive' : 'dead'; }
    else { const b = crew.bodies.get(n)!, p = snap.players[n]; feet = p.position; parts = { head: Crew.at(b, B.head), chest: Crew.at(b, B.chest), hips: Crew.at(b, B.pelvis), limbs: LIMBS.map((j) => Crew.at(b, j)) }; stands = p.stance === 'stand' && !p.floored; stance = `${p.stance}${p.floored ? ` floored ${p.floored}` : ''}${b.shown.rising ? ' rises' : ''}`; }
    const all = solids(world, feet[0], feet[1], feet[2], 2.6, snap.vehicles), deep = (p: V, r: number) => { const x = p[0] - feet[0], z = p[2] - feet[2], l = Math.hypot(x, z); if (l < 0.02) return { deep: 0 }; const to: V = [p[0] + (x / l) * r, p[1], p[2] + (z / l) * r]; return through(all, [feet[0], p[1], feet[2]], to); };
    const head = deep(parts.head, HEAD), chest = deep(parts.chest, CHEST), hips = deep(parts.hips, CHEST), off = Math.hypot(parts.head[0] - feet[0], parts.head[2] - feet[2]); if (head.deep > out.head) out.what = (head as { solid?: { what: string } }).solid?.what ?? '';
    out.head = Math.max(out.head, head.deep); out.chest = Math.max(out.chest, chest.deep); out.hips = Math.max(out.hips, hips.deep); const each = parts.limbs.map((p) => deep(p, 0.02).deep), limbs = Math.max(...each), limb = limbs > 0 ? each.indexOf(limbs) : -1; out.limbs = Math.max(out.limbs, limbs); if (head.deep > 0.03) out.seconds += 1 / 30; if (stands) out.off = Math.max(out.off, off); const tops = [5, 8].map((k) => parts.limbs[k][1] - feet[1]); if (how === 'down' && t - began > 30 && Math.max(...tops) > parts.head[1] - feet[1] + 0.35) out.upside += 1 / 30;
    out.rows.push(`${((t - began) / 30).toFixed(2)} ${stance.padEnd(18)} feet to wall ${((spot[0] - feet[0]) * wall.x + (spot[2] - feet[2]) * wall.z + 0.42).toFixed(2)}  head ${((parts.head[0] - feet[0]) * wall.x + (parts.head[2] - feet[2]) * wall.z).toFixed(2)} to it, ${off.toFixed(2)} off, ${(parts.head[1] - feet[1]).toFixed(2)} high, hips ${(parts.hips[1] - feet[1]).toFixed(2)}, shoes ${tops.map((h) => h.toFixed(2)).join(' ')}, at ${[feet[0], feet[1], feet[2]].map((v) => v.toFixed(2)).join(' ')}, in ${head.deep.toFixed(2)}  chest in ${chest.deep.toFixed(2)}  hips in ${hips.deep.toFixed(2)}  limbs in ${limbs.toFixed(2)}${limb < 0 ? '' : ` ${NAMES[limb]}, ${((parts.limbs[limb][0] - spot[0]) * wall.x + (parts.limbs[limb][2] - spot[2]) * wall.z - 0.42).toFixed(2)} past the face`}`);
  }
  world.rest(); return out;
}
if (process.argv[1]?.endsWith('characters/against.ts')) {
  const args = process.argv.slice(2), opt = (k: string, all: readonly string[]) => { const i = args.indexOf(`--${k}`); return i < 0 ? [...all] : args.splice(i, 2)[1].split(','); }, hows = opt('how', HOWS) as How[], whos = opt('who', WHO) as Who[], faces = opt('face', ['0', '90', '180', '270']).map(Number), file = opt('json', [])[0], trace = args.includes('--trace'), places = args.filter((a) => !a.startsWith('--')), all: Result[] = [];
  for (const p of places.length ? places : Object.keys(PLACES)) for (const w of whos) for (const h of hows) { if ((w === 'soldier' || w === 'far') && h !== 'down') continue; for (const f of faces) { const r = await against(p, h, w, f); all.push(r); console.log(`${p.padEnd(9)} ${w.padEnd(8)} ${h.padEnd(7)} ${String(f).padStart(3)}  head in ${r.head.toFixed(2)} m for ${r.seconds.toFixed(2)} s  chest ${r.chest.toFixed(2)}  hips ${r.hips.toFixed(2)}  limbs ${r.limbs.toFixed(2)}  head off his feet ${r.off.toFixed(2)}  legs over his head ${r.upside.toFixed(2)} s  ${r.what}`); if (trace) for (const l of r.rows) console.log(`   ${l}`); } }
  if (file) writeFileSync(file, JSON.stringify(all.map(({ rows, ...r }) => r), null, 1)); process.exit(0);
}
