import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Away, coming, fading, FADES, lineLost } from '../../src/client/core/absent.ts';
import { hurt } from '../../src/sim/combat.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import type { CourseDef } from '../../src/shared/course.ts';
import { startPiece } from '../../src/sim/heave.ts';
import { arena } from '../sim/arenas.ts';
import { Evening, LINES, type Friend } from './friends.ts';

// Somebody without a line is away: three seconds after the last word from his machine he is out of the game, and when it speaks again he stands beside a friend.
const id = (f: Friend) => f.net.playerId;
const unplug = (f: Friend) => { const net = f.net as unknown as { open(): void; socket: { close(): void } }, { open } = net; net.open = () => {}; net.socket.close(); return () => { net.open = open; net.open.call(f.net); }; };
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const ids = (e: Evening) => e.game.s.players.map((p) => p.id).sort();
const of = (e: Evening, f: Friend) => e.game.s.players.find((p) => p.id === id(f))!;
const kill = (e: Evening, f: Friend) => { const p = of(e, f); hurt(e.game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]); };
async function room(n: number, run: (e: Evening) => Promise<void>, more: Partial<Mission> = {}) {
  const e = new Evening(LINES[80], 1, { mission: arena({ objectives: [{ id: 'fight', kind: 'script' }], ...more }) });
  try {
    await e.arrive('arena'); for (let i = 1; i < n; i++) await e.arrive();
    for (const f of e.friends) f.hand = () => ({});
    await e.run(1);
    await run(e);
  } finally { e.end(); }
}

test('three seconds without a line change nothing, after that he is out of the game, and the others count one fewer', () => room(3, async (e) => {
  const f = e.friends[1]; unplug(f);
  await e.run(2.6);
  assert.equal(ids(e).length, 3);
  await e.run(0.8);
  assert.deepEqual(ids(e), [id(e.friends[0]), id(e.friends[2])].sort(), 'nobody can aim at him, hurt him, help him or wait for him');
  await e.run(0.5);
  for (const o of [e.friends[0], e.friends[2]]) {
    assert.ok(!o.snapshot!.players.some((p) => p.id === id(f)), 'his friends see no body');
    assert.ok(lineLost(id(f), o.snapshot!, o.net.roster), 'and know that he has lost his line');
  }
}));
test('a line that is open and says nothing is the same', () => room(2, async (e) => {
  const f = e.friends[1]; e.stall(f, 6000);
  await e.run(4);
  assert.deepEqual(ids(e), [id(e.friends[0])]);
  assert.ok(lineLost(id(f), e.friends[0].snapshot!, e.friends[0].net.roster));
}));
test('his body fades out in half a second, and somebody who has left is not said to have lost his line', () => {
  let share = 1, t = 0; while (share > 0) { share = fading(share, 1 / 60); t += 1 / 60; }
  assert.ok(Math.abs(t - FADES) < 0.03 && FADES === 0.5, `${t}`);
  const one = { id: 1, name: 'x', character: 'aadin' as const };
  assert.equal(lineLost(1, { players: [] }, []), false);
  assert.equal(lineLost(1, { players: [] }, [{ ...one, connected: true }]), false);
  assert.equal(lineLost(1, { players: [] }, [{ ...one, connected: false }]), true);
});
test('he comes back beside the friend, with what he had, and for two seconds nothing hurts him', () => room(3, async (e) => {
  const f = e.friends[1], p = of(e, f), was = { weapon: p.weapon, ammo: (p.ammo = 3), reserve: p.reserve, health: (p.health = 61) }, back = unplug(f);
  await e.run(5);
  const [a, c] = [of(e, e.friends[0]), of(e, e.friends[2])]; a.position = [40, 0, 0]; c.position = [90, 0, 0];
  back();
  await e.run(5, () => ids(e).length === 3);
  const q = of(e, f);
  assert.deepEqual({ weapon: q.weapon, ammo: q.ammo, reserve: q.reserve, health: q.health }, was);
  assert.ok(flat(q.position, a.position) < 2 && flat(q.position, a.position) > 0.5, `${flat(q.position, a.position)} m from the nearest friend`);
  await e.run(1);
  kill(e, f); assert.equal(q.health, was.health, 'one second later');
  q.health = 30; await e.run(0.1); assert.equal(q.health, was.health, 'also not by a scene that takes it without asking');
  await e.run(1.2);
  kill(e, f); assert.equal(of(e, f).health, 0, 'after two seconds he is like everybody');
  assert.ok(flat(f.me!.position, of(e, f).position) < 1, 'his own machine knows where he is');
}));
test('who was down then comes back standing, and until then nobody has to help him', () => room(3, async (e) => {
  const f = e.friends[1]; kill(e, f);
  await e.run(0.5); assert.equal(of(e, f).stance, 'downed');
  const back = unplug(f);
  await e.run(4); assert.equal(ids(e).length, 2);
  back(); await e.run(5, () => ids(e).length === 3); await e.run(0.2);
  assert.equal(of(e, f).stance, 'stand'); assert.ok(of(e, f).health > 0);
}));
test('the two who are left lie on the ground: they begin again and do not wait for him, and the checkpoint does not bring him back', () => room(3, async (e) => {
  const [a, f, c] = e.friends, back = unplug(f);
  await e.run(4); kill(e, a); kill(e, c);
  await e.run(4, () => [a, c].every((x) => of(e, x).health > 0));
  assert.ok([a, c].every((x) => of(e, x).health > 0), 'both stand again');
  assert.equal(ids(e).length, 2, 'and he is still away');
  back(); await e.run(5, () => ids(e).length === 3); assert.equal(ids(e).length, 3);
}));
test('never beside somebody in the air, in the water or on what moves: he waits, or takes the next one', () => room(3, async (e) => {
  const [a, f, c] = e.friends, w = e.game.world, back = unplug(f);
  await e.run(4);
  const wet = w.waterHeight.bind(w); w.waterHeight = (x, z) => (Math.hypot(x - 60, z) < 5 ? 2 : wet(x, z));
  // The nearer one is held in the air, the other one stands in deep water.
  const hold = () => { of(e, a).position = [5, 6, 0]; of(e, a).velocity = [0, 0, 0]; of(e, c).position = [60, 0, 0]; };
  const tick = e.game.tick.bind(e.game); let on = true; e.game.tick = () => { if (on) hold(); const out = tick(); if (on) hold(); return out; };
  back(); await e.run(1.5);
  assert.equal(ids(e).length, 2, 'no firm ground anywhere');
  on = false; of(e, c).position = [80, 0, 0]; of(e, a).position = [5, 30, 0];
  await e.run(1, () => ids(e).length === 3);
  assert.ok(flat(of(e, f).position, of(e, c).position) < 2, 'the one who stands, though he is farther');
}));
test('not on a piece that is moving away, and not in a wall', () => {
  // A deck with one friend on it drives off. The other one stands farther away, his back close to a wall.
  const course: CourseDef = { pieces: [{ id: 'deck', at: [0, 1, 0], blocks: [{ at: [0, -0.5, 0], half: [9, 0.5, 9] }], keys: [{ t: 12, move: [0, 0, -72], ease: 'linear' }] }] };
  return room(3, async (e) => {
    const [a, f, c] = e.friends, w = e.game.world, back = unplug(f);
    of(e, a).position = [0, 1, 0]; of(e, c).position = [60, 0, 0];
    const free = w.blocked.bind(w); w.blocked = (x, ...rest) => x > 60.2 || free(x, ...rest);
    await e.run(4);
    startPiece(e.game, 'deck'); await e.run(0.3);
    back(); await e.run(5, () => ids(e).length === 3);
    const at = of(e, f).position;
    assert.ok(flat(at, of(e, c).position) < 2, `he stands at ${at}`); assert.ok(at[0] <= 60.2, 'on the free side of the wall');
  }, { start: [0, 1, 0], course });
});
test('all his friends ride on something: he does not look at them for ten seconds without a body, he is with them after three and stays there', () => {
  // As in the hall on the lake in mission 5, where the floor goes on for most of a minute.
  const course: CourseDef = { pieces: [{ id: 'deck', at: [0, 1, 0], blocks: [{ at: [0, -0.5, 0], half: [9, 0.5, 9] }], keys: [{ t: 40, move: [0, 0, -40], ease: 'linear' }] }] };
  return room(3, async (e) => {
    const [a, f, c] = e.friends, back = unplug(f);
    of(e, a).position = [0, 1, 0]; of(e, c).position = [3, 1, 0];
    await e.run(4);
    startPiece(e.game, 'deck'); await e.run(0.3);
    back(); const t = e.time.now;
    await e.run(12, () => ids(e).length === 3);
    const waited = (e.time.now - t) / 1000;
    assert.ok(waited < 4, `he waited ${waited} s`);
    await e.run(3);
    const me = of(e, f), near = Math.min(flat(me.position, of(e, a).position), flat(me.position, of(e, c).position));
    assert.ok(near < 3 && Math.abs(me.position[1] - of(e, a).position[1]) < 0.3 && me.health > 0, `he is ${near} m away at ${me.position}`);
  }, { start: [0, 1, 0], course });
});
test('his only friend swims in the lake of mission 5: he comes back into the water beside him, and not when the swimming is over', async () => {
  const e = new Evening(LINES[80], 3);
  e.pace = () => ({ next: 1000 / 30, busy: 0 });
  try {
    await e.arrive('05-still-water'); await e.arrive(); for (const f of e.friends) f.wins = true;
    await e.restart('sky'); await e.run(5);
    const [a, f] = e.friends, back = unplug(f);
    await e.run(40, () => ids(e).length === 1 && !!of(e, a).swimming); await e.run(1);
    assert.ok(of(e, a).swimming, 'he swims');
    back(); const t = e.time.now; await e.run(10, () => ids(e).length === 2);
    assert.ok(e.time.now - t < 4000, `back after ${e.time.now - t} ms`);
    assert.ok(flat(of(e, f).position, of(e, a).position) < 5, 'beside him');
    await e.run(3);
    assert.ok(of(e, f).health > 0 && of(e, f).position[1] > of(e, a).position[1] - 6, `three seconds later at ${of(e, f).position}, health ${of(e, f).health}`);
  } finally { e.end(); }
});
test('his only friend crouches where nobody can stand: he crouches beside him', () => room(2, async (e) => {
  const [a, f] = e.friends, free = e.game.world.blocked.bind(e.game.world), back = unplug(f);
  a.hand = () => ({ buttons: Button.crouch });
  await e.run(4);
  for (const g of [e.game.world, ...e.friends.map((x) => x.level.world)]) g.blocked = (x, y, z, r, h = 1.75, ...more) => (Math.hypot(x + 30, z) < 6 && y + h > 1.4) || free(x, y, z, r, h, ...more);
  of(e, a).position = [-30, 0, 0]; await e.run(0.5);
  assert.equal(of(e, a).stance, 'crouch');
  back(); const t = e.time.now; await e.run(10, () => ids(e).length === 2);
  assert.ok(e.time.now - t < 4000, `back after ${e.time.now - t} ms`);
  await e.run(1);
  assert.ok(of(e, f).health > 0 && flat(of(e, f).position, of(e, a).position) < 2.5, `he is at ${of(e, f).position}`);
}));
test('the seats of the car his friends ride in are held by nobody: one of them is his, the one at the wheel stays', () => room(3, async (e) => {
  const [a, b, f] = e.friends, back = unplug(f);
  await e.run(4);
  e.game.runtime.act({ vehicle: 'pickup', at: [-30, 0, 0], yaw: 0 });
  const car = e.game.s.vehicles.at(-1)!;
  // As in mission 11: 6 drives, 7 is a cooler.
  car.occupants = [6, 7, id(a), id(b)];
  for (const p of e.game.s.players) { p.vehicle = car.id; p.stance = 'driving'; p.position = [...car.position]; }
  await e.run(0.5);
  back(); const t = e.time.now; await e.run(10, () => ids(e).length === 3);
  assert.ok(e.time.now - t < 4000 && ids(e).length === 3, `${ids(e).length} in the game after ${e.time.now - t} ms`);
  assert.equal(of(e, f).vehicle, car.id);
  assert.deepEqual([...car.occupants], [6, id(a), id(b), id(f)]);
}));
test('his friends ride: he is back in the saddle of a horse of his own beside them, and with no horse left he is there on foot', () => room(3, async (e) => {
  // As in the last ride of mission 15, where he had no body until they got off.
  const [a, b, f] = e.friends, { game } = e, horses = [a, b, f].map((_, i) => { game.runtime.act({ vehicle: 'horse', at: [-30 + i * 2, 0, 0], yaw: 0 }); return game.s.vehicles.at(-1)!; });
  const mount = (who: Friend, i: number) => { const p = of(e, who), v = horses[i]; p.vehicle = v.id; p.stance = 'driving'; p.position = [...v.position]; v.occupants = [p.id]; };
  [a, b, f].forEach(mount);
  await e.run(0.5);
  let back = unplug(f); await e.run(4);
  assert.deepEqual(horses[2].occupants, []);
  // They have ridden on meanwhile.
  for (const i of [0, 1]) { horses[i].position = [horses[i].position[0], 0, -25]; game.s.players.find((p) => p.vehicle === horses[i].id)!.position = [...horses[i].position]; }
  back(); let t = e.time.now; await e.run(10, () => ids(e).length === 3);
  assert.ok(e.time.now - t < 4000, `back after ${e.time.now - t} ms`);
  assert.equal(of(e, f).vehicle, horses[2].id); assert.deepEqual(horses[2].occupants, [id(f)]);
  const apart = Math.min(...[a, b].map((o) => flat(of(e, o).position, of(e, f).position)));
  assert.ok(apart > 1.2 && apart < 7, `${apart} m from the next one`);
  back = unplug(f); await e.run(4); horses[2].health = 0;
  back(); t = e.time.now; await e.run(10, () => ids(e).length === 3);
  assert.ok(e.time.now - t < 5000 && ids(e).length === 3, `${ids(e).length} in the game after ${e.time.now - t} ms`);
  assert.equal(of(e, f).vehicle, null); assert.ok(of(e, f).health > 0);
}));
// In mission 3 a friend sat at supper, and whoever came back looked out of a camera in the grass, without a body, for as long as he sat there.
test('his friend squeezes through somewhere, or sits in a booth, and stays there: he stands beside him within four seconds all the same', () => room(2, async (e) => {
  const [o, f] = e.friends, back = unplug(f);
  o.hand = () => (of(e, o).stunt ? {} : { moveY: 1 });
  await e.run(5);
  assert.equal(of(e, o).stunt?.kind, 'squeeze'); assert.equal(ids(e).length, 1);
  back(); const t = e.time.now; await e.run(10, () => ids(e).length === 2);
  assert.ok(e.time.now - t < 4500, `${ids(e).length} in the game after ${e.time.now - t} ms`);
  const [me, him] = [of(e, f), of(e, o)];
  assert.equal(him.stunt?.kind, 'squeeze', 'he has not moved for it');
  assert.ok(!me.stunt && me.stance === 'stand' && flat(me.position, him.position) < 3 && flat(me.position, him.position) > 0.6, `${me.position} ${him.position}`);
}, { course: { lines: [{ id: 'gap', kind: 'squeeze', points: [[0, 0, -2], [0, 0, -5]] }] } as CourseDef }));
test('nobody is here: the room waits, nothing moves, and whoever is back first goes on where he was', () => room(2, async (e) => {
  const [a, b] = e.friends; e.stall(a, 9000); e.stall(b, 12000);
  const at = new Map([a, b].map((f) => [id(f), [...of(e, f).position] as Vec3]));
  await e.run(3.6); const { time } = e.game.s, tick = e.room['tick'];
  await e.run(1); assert.deepEqual([e.game.s.time, e.room['tick']], [time, tick]);
  // Both machines call again by themselves, after a pause of their own choice: either can be the first, and the other one then stands beside him.
  await e.run(8, () => ids(e).length > 0);
  const [first] = e.game.s.players;
  assert.ok(first && flat(first.position, at.get(first.id)!) < 0.6);
  await e.run(8, () => ids(e).length === 2); assert.equal(ids(e).length, 2); assert.ok(e.game.s.time > time);
}));
test('after two minutes his place is free, and he was never missed', () => room(2, async (e) => {
  const him = id(e.friends[1]), { s } = e.game, his = () => [s.pickups.some((q) => q.owner === him), him in s.ease];
  s.pickups.push({ reward: 'carbine', position: [0, 0, 900], owner: him }); s.ease[him] = { grade: 2, health: 100, lost: 0, fell: 0, shots: 0, hits: 0, bored: 0, dry: 0, box: 0 };
  unplug(e.friends[1]); await e.run(119); assert.equal(e.friends[0].net.roster.length, 2); assert.deepEqual(his(), [true, true], 'while he is away it stays his'); await e.run(4);
  assert.deepEqual(his(), [false, false], 'the next one with his number would have it');
  assert.equal(e.friends[0].net.roster.length, 1); assert.equal(e.game.gone.size, 0); assert.equal(ids(e).length, 1);
}));

// Until 26 December the other one's picture went black for a quarter of a second in the middle of the fight, as over any jump (game.ts, blink).
test('on his friend\'s page a return is known as a return, and a jump later on as a jump', () => room(2, async (e) => {
  const [o, f] = e.friends, away = new Away(), returns: boolean[] = [], look = () => { if (o.snapshot) away.look(o.snapshot, o.net.roster); };
  o.heardAll = (events) => { look(); for (const x of events) if (x.type === 'brought' && x.player === id(f)) returns.push(away.back(id(f))); };
  const plug = unplug(f); for (let i = 0; i < 25; i++) { await e.run(0.2); look(); }
  assert.ok(lineLost(id(f), o.snapshot!, o.net.roster)); assert.deepEqual(returns, []);
  plug(); for (let i = 0; i < 25; i++) { await e.run(0.2); look(); }
  assert.equal(ids(e).length, 2); assert.deepEqual(returns, [true], 'his return, and told once');
  assert.equal(away.back(id(f)), false, 'put somewhere later he does jump');
}));
test('he comes as he went, and whoever has left for good is forgotten', () => {
  let share = 0, t = 0; while (share < 1) { share = coming(share, 1 / 60); t += 1 / 60; }
  assert.ok(Math.abs(t - FADES) < 0.02, `${t} s`);
  const away = new Away(), one = { id: 1, connected: false } as never; away.look({ players: [] }, [one]); away.look({ players: [] }, []);
  assert.equal(away.back(1), false);
});
