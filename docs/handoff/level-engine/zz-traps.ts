// MODE AND SETTING DOWN: in the trial "inside" he is in mode `follow` (player = the only player, 6 m outside) and was NOT put down by the game: his position is written straight to the middle of the patch, on the ground (h.position = [x, groundHeight, z]). The game's own `drop` leaves him in `wait`, without a player, and in `wait` nobody walks, on open ground either (src/sim/roles.ts, peopleTick).
// node --experimental-strip-types --no-warnings traps.ts <folder of a checkout with its packs> A|B|C      (the three patches exist on 352bcf3e, mission 12)
// He is a copy of the mission's first person and the only one in the game. He is lifted by runtime.act({ mode: 'carry' }), not by the use key.
const [repo, which] = process.argv.slice(2);
const { levelFor } = await import(repo + '/tools/lab/level.ts'), { Game } = await import(repo + '/src/sim/index.ts'), { Button: B } = await import(repo + '/src/shared/types.ts');
const mission = '12-quiet-floor', C = ({ A: [-473, 58.6], B: [-462.4, 66.8], C: [-476.5, 73.5] } as Record<string, number[]>)[which], level = await levelFor(mission);
let g: any, w: any, p: any, h: any;
const step = (yaw: number, moveY: number, buttons = 0) => g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY, yaw, pitch: 0, weaponSlot: 0, buttons });
const idle = (n: number) => { for (let k = 0; k < n; k++) { step(0, 0); g.tick(); } };
const renew = () => { g = new Game({ seed: 1, mission, players: [{ id: 0, name: '', character: 'raghav' }] }, level()); w = g.world; p = g.s.players[0]; idle(8); };
renew();

// The patch: everything that hangs together with its middle and is not more than 0.25 m above the lowest ground, in steps of 0.1 m.
const st = 0.1, low = (x: number, z: number) => w.groundHeight(x, z, -2), rise = (x: number, z: number) => w.groundHeight(x, z, 60) - low(x, z);
const key = (x: number, z: number) => Math.round((x - C[0]) / st) + ',' + Math.round((z - C[1]) / st), flood = new Set([key(C[0], C[1])]), todo = [[0, 0]];
while (todo.length && flood.size < 20000) { const [i, j] = todo.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = C[0] + (i + a) * st, z = C[1] + (j + b) * st, k = key(x, z); if (flood.has(k) || rise(x, z) > 0.25) continue; flood.add(k); todo.push([i + a, j + b]); } }
const within = (x: number, z: number) => flood.has(key(x, z)), inside = (q: any) => within(q.position[0], q.position[2]) && q.position[1] - low(q.position[0], q.position[2]) < 0.25;
/** How far from the middle the outer side of the border lies in this direction. */
const border = (dx: number, dz: number) => { let r = 0; while (within(C[0] + dx * r, C[1] + dz * r)) r += 0.05; while (rise(C[0] + dx * r, C[1] + dz * r) > 0.25) r += 0.05; return r; };
const free: number[][] = []; for (let x = C[0] - 4; x <= C[0] + 4; x += 0.4) for (let z = C[1] - 4; z <= C[1] + 4; z += 0.4) if (within(x, z) && !w.blocked(x, low(x, z) + 0.02, z, 0.35, 1.75)) free.push([x, z]);
const mid = free.sort((a, b) => Math.hypot(a[0] - C[0], a[1] - C[1]) - Math.hypot(b[0] - C[0], b[1] - C[1]))[0];
const yawTo = (dx: number, dz: number) => Math.atan2(-dx, -dz);
const put = (x: number, z: number) => { p.position = [x, low(x, z), z]; p.velocity = [0, 0, 0]; p.stance = 'stand'; p.health = 100; p.vehicle = null; delete p.floored; };

const base = structuredClone(g.s.people[0] ?? { id: 'x', health: 100, yaw: 0 }), T: Record<string, number[]> = {}, count = (m: string, ok: boolean) => { (T[m] ??= [0, 0])[1]++; if (ok) T[m][0]++; };
/** A new game with this one neighbour in it. */
const probe = () => { renew(); g.s.people.length = 0; h = { ...structuredClone(base), id: 'probe', mode: 'follow', player: p.id, health: 100, position: [0, 0, 0] }; delete h.hideAt; delete h.hang; g.s.people.push(h); };
console.log(which, (flood.size * st * st).toFixed(1), 'm2, the neighbour is a copy of', JSON.stringify({ id: base.id, kind: base.kind, mode: base.mode }));
for (let n = 0; n < 12; n++) {
  const dx = Math.cos((n * Math.PI) / 6), dz = Math.sin((n * Math.PI) / 6), out = border(dx, dz);
  // 1. Inside, set there by hand, `follow`. The player stands 6 m outside for 15 s.
  probe(); put(C[0] + dx * (out + 6), C[1] + dz * (out + 6)); h.position = [mid[0], low(mid[0], mid[1]), mid[1]]; g.s.climbs.delete(h.id); idle(450);
  count('inside (follow, position written), the player 6 m outside: comes out in 15 s', !within(h.position[0], h.position[2]));
  // 2. The other way round, `follow` too.
  put(mid[0], mid[1]); h.position = [C[0] + dx * (out + 5), 0, C[1] + dz * (out + 5)]; h.position[1] = low(h.position[0], h.position[2]); idle(400);
  count('outside (follow, position written), the player inside: goes in', within(h.position[0], h.position[2]));
  // 3. Control: the same neighbour, set down in the same way 7 m from the player on open ground.
  if (n % 3 === 0) { probe(); const X = C[0] - 11, Z = C[1] + 2 + n; put(X, Z); h.position = [X + 7, low(X + 7, Z), Z]; idle(200); count('CONTROL on open ground (follow, position written), 7 m away: comes', Math.hypot(h.position[0] - p.position[0], h.position[2] - p.position[2]) < 3); }
  // 4. Carried over the border and out again. He stays on the shoulders all the time.
  probe(); const x = C[0] + dx * (out + 3.5), z = C[1] + dz * (out + 3.5); put(x, z); idle(20); put(x, z); idle(1); h.mode = 'wait'; delete h.player; h.position = [x + 0.5, low(x, z), z];
  g.runtime.act({ person: 'probe', mode: 'carry', player: p.id }); const has = p.carrying === 'probe'; let done = false;
  for (let k = 0; k < 200 && !done; k++) { const gap = Math.hypot(p.position[0] - C[0], p.position[2] - C[1]) - out; step(yawTo(-dx, -dz), 1, gap < 0.9 && k % 8 < 2 ? B.jump : 0); g.tick(); done = inside(p); }
  count('the player gets in with him on his shoulders', done && has);
  if (done && has) { let o = false; for (let k = 0; k < 90 && !o; k++) { step(yawTo(dx, dz), 1, k === 45 || k === 46 ? B.jump : 0); g.tick(); o = !within(p.position[0], p.position[2]); } count('  and out again with him, one jump', o && p.carrying === 'probe'); }
}
for (const [m, [a, b]] of Object.entries(T)) console.log(`${which}  ${m}: ${a}/${b}`);
