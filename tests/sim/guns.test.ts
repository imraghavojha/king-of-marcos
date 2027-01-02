// Nobody loses his gun for good: he takes up his own as he gets up, he goes back for it, or a restart returns it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEAPONS } from '../../src/shared/constants.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { Button as B, type Vec3, type WeaponId } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import { Game, type Act, type Mission } from '../../src/sim/index.ts';
import { hurt, wound } from '../../src/sim/combat.ts';
import { arena, config } from './arenas.ts';

const areas: Mission['areas'] = { yard: { center: [0, 0, 0], radius: 40, height: 3 } };
const act: Act = { id: 'yard', region: ['yard'], beacon: 'yard', quiet: true, done: () => false };
const GUNS: Mission['weapons'] = ['leverAction', 'autoShotgun', 'knife'];
/** The two kinds of missions restart in two ways. */
const KINDS: [string, Partial<Mission>][] = [
  ['with acts', { areas, acts: [act] }],
  ['without acts', { objectives: [{ id: 'fight', kind: 'script' }] }],
];
const [acts, plain] = KINDS.map(([, m]) => m);
const game = (more: Partial<Mission> = {}, players = 1, seed = 5) => new Game(config(seed, players), { mission: arena({ weapons: GUNS, ...more }), capacity: 64 });
const input = (g: Game, id: number, buttons = 0, weaponSlot = 0) => g.input(id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons, weaponSlot });
const run = (g: Game, n: number, until?: () => boolean) => { while (n-- > 0 && !until?.()) g.tick(); };
const fall = (g: Game, i = 0) => hurt(g, g.s.players[i], 999, [1, 0, 0]);
/** Loaded rounds of a gun he has, -1 for one he misses, undefined for one he never had. */
const loaded = (g: Game, id: WeaponId, i = 0) => { const k = g.s.kit[i], j = k.guns.indexOf(id); return j < 0 ? undefined : j === k.slot ? g.s.players[i].ammo : k.clips[j]; };
const lying = (g: Game, id: WeaponId) => g.s.pickups.filter((q) => q.reward === id).length;
const save = (g: Game) => { g.s.checkpoint = true; run(g, 30, () => !g.s.checkpoint); assert.ok(!g.s.checkpoint, 'saved'); };
/** He stays down until the game goes back to the checkpoint. */
function restart(g: Game) {
  let back = false;
  for (const p of g.s.players) { input(g, p.id); if (p.health > 0) hurt(g, p, 999, [1, 0, 0]); }
  for (let t = 0; t < 700 && !back; t++) back = g.tick().events.some((e) => e.type === 'mission' && e.phase === 'restore');
  assert.ok(back, 'it went back to the checkpoint');
}
const helpHimself = (g: Game) => { input(g, 0, B.use); run(g, 90, () => g.s.players[0].health > 0); assert.ok(g.s.players[0].health > 0, 'he is up'); };

test('alone he gets up with his own gun in his hand if it lies within two metres', () => {
  for (const [name, m] of KINDS) for (const far of [0, 1.8]) {
    const g = game(m), p = g.s.players[0];
    fall(g);
    assert.equal(p.weapon, 'pistol');
    assert.equal(lying(g, 'leverAction'), 1);
    p.position = [far, 0, 0];
    helpHimself(g);
    assert.equal(p.weapon, 'leverAction', `${name}, ${far} m: in his hand`);
    assert.equal(p.ammo, 9);
    assert.equal(lying(g, 'leverAction'), 0);
    assert.ok(g.events.some((e) => e.type === 'pickup' && e.weapon === 'leverAction'), 'his own machine hears of it');
  }
});
test('further away it stays on the ground, and he can go and take it', () => {
  const g = game(plain), p = g.s.players[0];
  fall(g);
  p.position = [2.4, 0, 0];
  helpHimself(g);
  assert.equal(p.weapon, 'pistol');
  assert.equal(loaded(g, 'leverAction'), -1);
  // Walking past is not enough. That is for him who gets up.
  p.position = [1, 0, 0];
  input(g, 0);
  run(g, 5);
  assert.equal(lying(g, 'leverAction'), 1);
  assert.equal(g.s.pickups[0].owner, p.id, 'it is still known as his');
  input(g, 0, B.use);
  run(g, 2);
  assert.equal(loaded(g, 'leverAction'), 9);
  assert.equal(lying(g, 'leverAction'), 0);
});
test('the gun lies beside him, and his way back to it counts from where he fell, whichever side it lies on', () => {
  for (const [x, z] of [[1.8, 0], [-1.8, 0], [0, 1.8], [0, -1.8], [2.2, 0], [-2.2, 0], [0, 2.2]]) {
    const g = game(plain), p = g.s.players[0];
    fall(g);
    assert.ok(Math.abs(Math.hypot(g.s.pickups[0].position[0], g.s.pickups[0].position[2]) - 1.15) < 0.01);
    p.position = [x, 0, z];
    helpHimself(g);
    assert.equal(p.weapon, Math.hypot(x, z) < 2 ? 'leverAction' : 'pistol', `${x}, ${z}`);
  }
});
test('a friend who has come to him can take the gun up from where he stands', () => {
  for (const [x, z] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) {
    const g = game(acts, 2), [p, friend] = g.s.players;
    p.position = [0, 0, 0];
    fall(g);
    // He is dead, nobody can help him up any more.
    p.stance = 'dead';
    friend.position = [x, 0, z];
    g.s.kit[1].guns = ['knife']; g.s.kit[1].clips = [0]; g.s.kit[1].spare = [0]; g.s.kit[1].slot = 0; friend.weapon = 'knife';
    // He looks at it. What lies behind his back is no longer his for a press (src/sim/offers.ts).
    const [gx, , gz] = g.s.pickups.find((q) => q.reward === 'leverAction')!.position, yaw = Math.atan2(x - gx, z - gz);
    const look = (buttons: number) => g.input(1, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw, pitch: 0, buttons, weaponSlot: 0 });
    look(0); g.tick();
    // Since 1 January he walks the last step to it by himself.
    look(B.use); run(g, 45, () => !lying(g, 'leverAction'));
    assert.equal(lying(g, 'leverAction'), 0, `from ${x}, ${z}`);
    assert.ok(g.s.kit[1].guns.includes('leverAction'));
  }
});
test('a friend helps him up, the mission does, or he comes back from the dead beside it', () => {
  // A friend, with two to four players.
  for (const n of [2, 3, 4]) {
    const g = game(acts, n), last = n - 1, p = g.s.players[last];
    p.position = [...g.s.players[0].position];
    fall(g, last);
    input(g, 0, B.use);
    run(g, 60, () => p.health > 0);
    assert.equal(p.weapon, 'leverAction', `${n} players`);
    assert.equal(lying(g, 'leverAction'), 0);
  }
  // The mission, which knows nothing of guns.
  const g = game(plain, 2), p = g.s.players[1];
  fall(g, 1);
  run(g, 10);
  p.health = 50;
  p.stance = 'stand';
  g.tick();
  assert.equal(p.weapon, 'leverAction');
  // Dead, and back on his feet by himself while a friend still stands.
  const h = game(acts, 2), q = h.s.players[1];
  fall(h, 1);
  h.s.kit[1].bleed = 1;
  run(h, 600, () => {
    if (q.health <= 0) h.s.pickups[0].position = [...q.position];
    return q.health > 0;
  });
  assert.ok(q.health > 0);
  const near = Math.hypot(q.position[0] - (h.s.pickups[0]?.position[0] ?? q.position[0]), q.position[2] - (h.s.pickups[0]?.position[2] ?? q.position[2])) <= 2;
  assert.equal(loaded(h, 'leverAction', 1), near ? 9 : -1);
});
test('two friends with the same rifle side by side: each takes his own', () => {
  for (const [first, second] of [[0, 1], [1, 0]]) {
    const g = game(acts, 3), { players } = g.s;
    for (const p of players) p.position = [0, 0, 0];
    fall(g, first);
    fall(g, second);
    assert.deepEqual(g.s.pickups.map((q) => q.owner), [first, second]);
    // The one who fell last gets up first: he lies nearer. A friend helps the one he has hold of, no longer everybody in reach at once.
    g.s.kit[second].rescue = 20;
    players[first].position = [1, 0, 0];
    input(g, 2, B.use);
    run(g, 60, () => players[1].health > 0 || players[0].health > 0);
    const up = players[0].health > 0 ? 0 : 1;
    assert.equal(up, second);
    assert.equal(players[up].weapon, 'leverAction');
    assert.deepEqual(g.s.pickups.map((q) => q.owner), [1 - up], 'the other one still lies there');
    assert.equal(players[up].reserve, 36, 'and he has not taken rounds from it');
  }
  // Only the friend's lies here: hands off. By hand, with both within reach, he takes his own as well.
  const g = game(plain, 2), p = g.s.players[0];
  for (const q of g.s.players) q.position = [0, 0, 0];
  fall(g, 1);
  fall(g, 0);
  g.s.pickups.find((q) => q.owner === 0)!.position = [9, 0, 0];
  p.health = 50;
  p.stance = 'stand';
  g.tick();
  assert.equal(p.weapon, 'pistol');
  assert.deepEqual(g.s.pickups.map((q) => q.owner).sort(), [0, 1]);
  g.s.pickups.find((q) => q.owner === 0)!.position = [0.7, 0, 0];
  g.s.players[1].position = [20, 0, 0];
  input(g, 0, B.use);
  run(g, 2);
  assert.equal(loaded(g, 'leverAction'), 9);
  assert.deepEqual(g.s.pickups.map((q) => q.owner), [1]);
});
for (const [name, m] of KINDS) {
  test(`${name}: a restart returns one lost gun, or two, each with a full magazine and none of them twice`, () => {
    for (const lose of [1, 2]) for (const saved of [false, true]) {
      const g = game(m), p = () => g.s.players[0];
      g.tick();
      for (let n = 0; n < lose; n++) {
        input(g, 0, 0, n);
        run(g, 2);
        assert.equal(p().weapon, GUNS![n]);
        p().ammo = 1;
        p().reserve = 0;
        fall(g);
        p().position = [p().position[0] + 5, 0, 0];
        p().health = 50;
        p().stance = 'stand';
        input(g, 0, 0, n);
        run(g, 2);
        assert.equal(loaded(g, GUNS![n]), -1, 'it lies five metres away');
      }
      if (saved) save(g);
      // Twice: what a restart has returned is not lost to the next one.
      for (let again = 0; again < 2; again++) {
        restart(g);
        const what = `${lose} lost, ${saved ? 'saved without' : 'saved before'}, restart ${again + 1}`;
        for (const id of ['leverAction', 'autoShotgun'] as const) {
          assert.ok(loaded(g, id)! >= WEAPON_STATS[id].magazine, `${what}: ${id} ${loaded(g, id)}`);
          assert.equal(lying(g, id), 0, `${what}: ${id} is not on the ground too`);
        }
        assert.equal(new Set(g.s.kit[0].guns).size, g.s.kit[0].guns.length);
        input(g, 0, 0, 0);
        run(g, 2);
        assert.equal(p().weapon, 'leverAction', what);
      }
    }
  });
  test(`${name}: an empty gun he still had is loaded again after a restart`, () => {
    const g = game(m);
    g.tick();
    Object.assign(g.s.players[0], { ammo: 0, reserve: 0 });
    g.s.kit[0].clips[1] = g.s.kit[0].spare[1] = 0;
    save(g);
    restart(g);
    assert.ok(loaded(g, 'leverAction')! >= 9);
    assert.ok(loaded(g, 'autoShotgun')! >= 10);
  });
  test(`${name}: a gun found since the save stays his, and no longer lies where he found it`, () => {
    const at: Vec3 = [0.7, 0, 0];
    const g = game({ ...m, weapons: ['pistol'], setup: [{ reward: 'huntingRifle', at }, { reward: 'huntingRifle', at: [9, 0, 0] }] });
    g.tick();
    save(g);
    input(g, 0, B.use);
    run(g, 2);
    input(g, 0, 0, 1);
    run(g, 2);
    assert.equal(g.s.players[0].weapon, 'huntingRifle');
    for (let n = 0; n < 2; n++) {
      restart(g);
      assert.deepEqual(g.s.kit[0].guns, ['pistol', 'huntingRifle'], 'in the slot in which his own machine has it');
      assert.ok(loaded(g, 'huntingRifle')! >= 5);
      assert.deepEqual(g.s.pickups.map((q) => q.position[0]), [9], 'the other one is not his');
    }
  });
  test(`${name}: a restart gives everybody his own, also one who came later`, () => {
    const g = game(m, 2);
    g.tick();
    fall(g, 1);
    g.s.players[1].position = [6, 0, 0];
    run(g, 2);
    // Player 1 lies there without it as the game is saved.
    save(g);
    g.join(config(1, 3).players[2]);
    run(g, 2);
    fall(g, 2);
    restart(g);
    for (const i of [0, 1, 2]) assert.ok(loaded(g, 'leverAction', i)! >= 9, `player ${i}: ${loaded(g, 'leverAction', i)}`);
    assert.equal(lying(g, 'leverAction'), 0);
  });
}
test('a looter who carries it: it is still his when the man drops it, and a restart takes it out of the sack', () => {
  const looter = (): Game => {
    const g = game({ ...plain, setup: [{ spawn: { unit: 'looter', at: [0, 0, -1], fixed: true, yaw: Math.PI } }] }, 2);
    g.s.army.delay.fill(0);
    g.s.players[1].position = [30, 0, 0];
    fall(g);
    g.s.players[0].position = [6, 0, 0];
    run(g, 200, () => g.s.army.loot[0] > 0);
    assert.equal(WEAPONS[g.s.army.loot[0] - 1], 'leverAction');
    return g;
  };
  const g = looter();
  wound(g, 0, 999, [0, 0, 0], 'bullet');
  assert.equal(g.s.pickups[0].owner, 0);
  g.s.players[0].position = [...g.s.pickups[0].position];
  g.s.players[0].health = 50;
  g.s.players[0].stance = 'stand';
  g.tick();
  assert.equal(g.s.players[0].weapon, 'leverAction');
  const h = looter();
  save(h);
  assert.ok(h.s.army.loot[0], 'he still has it at the save');
  restart(h);
  assert.equal(loaded(h, 'leverAction'), 9);
  assert.equal(h.s.army.loot[0], 0);
  assert.equal(lying(h, 'leverAction'), 0);
});
test('a mission that begins without guns begins without them again, and gives back only what was saved', () => {
  const bare: Partial<Mission> = { ...acts, weapons: [], setup: [{ reward: 'pistol', at: [1, 0, 0] }, { reward: 'pumpShotgun', at: [8, 0, 0] }] };
  const take = (g: Game, x: number) => {
    input(g, 0);
    g.tick();
    g.s.players[0].position = [x, 0, 0];
    input(g, 0, B.use);
    run(g, 2);
    input(g, 0, 0, g.s.kit[0].guns.length - 1);
    run(g, 2);
  };
  // 01: nothing in his hands at the save. The guns lie where they lay.
  const g = game(bare);
  take(g, 1);
  take(g, 8);
  assert.equal(g.s.players[0].weapon, 'pumpShotgun');
  restart(g);
  assert.equal(g.s.players[0].unarmed, true);
  assert.deepEqual(g.s.kit[0].guns, []);
  assert.deepEqual(g.s.pickups.map((q) => q.reward), ['pistol', 'pumpShotgun']);
  // Once he had one at a save, what he finds and loses is his as anywhere else.
  take(g, 1);
  save(g);
  take(g, 8);
  restart(g);
  assert.deepEqual(g.s.kit[0].guns, ['pistol', 'pumpShotgun']);
  assert.equal(lying(g, 'pumpShotgun'), 0);
  // 04: no sidearm. Nobody drops anything there, and a restart is what was saved.
  const h = game({ ...bare, sidearm: false });
  take(h, 1);
  save(h);
  take(h, 8);
  fall(h);
  assert.equal(h.s.players[0].weapon, 'pumpShotgun');
  restart(h);
  assert.deepEqual(h.s.kit[0].guns, ['pistol']);
  assert.equal(lying(h, 'pumpShotgun'), 1);
  // Lowered weapons stay lowered.
  const low = game({ ...acts, setup: [{ weaponsLowered: true, allowRaise: false }] });
  run(low, 2);
  fall(low);
  restart(low);
  assert.equal(low.s.weaponsLowered, true);
  assert.equal(loaded(low, 'leverAction'), 9);
});
test('the pistol that only comes out at a fall is not brought along', () => {
  const g = game({ ...plain, setup: [{ reward: 'huntingRifle', at: [9, 0, 0] }] });
  g.tick();
  save(g);
  fall(g);
  g.s.players[0].position = [9, 0, 0];
  helpHimself(g);
  assert.ok(g.s.kit[0].guns.includes('pistol'));
  input(g, 0);
  g.tick();
  input(g, 0, B.use);
  run(g, 2);
  restart(g);
  assert.deepEqual(g.s.kit[0].guns, [...GUNS!, 'huntingRifle']);
  assert.equal(loaded(g, 'leverAction'), 9);
});
test('a save from before knows no owners: it loads, goes on, and its restart returns the gun', () => {
  const g = game(acts), p = () => g.s.players[0];
  g.tick();
  fall(g);
  p().position = [5, 0, 0];
  run(g, 3);
  const old = g.save(), { state } = old;
  for (const q of state.pickups) delete q.owner;
  for (const k of state.kit) { delete k.fell; delete k.lent; }
  delete (state as Partial<typeof state>).looted;
  g.restore(old);
  helpHimself(g);
  assert.equal(p().weapon, 'pistol', 'nobody knows whose that one is');
  p().position = [...g.s.pickups[0].position];
  input(g, 0);
  g.tick();
  input(g, 0, B.use);
  run(g, 2);
  assert.equal(loaded(g, 'leverAction'), 9);
  g.restore(old);
  g.s.players[0].position = [5, 0, 0];
  helpHimself(g);
  assert.equal(loaded(g, 'leverAction'), -1);
  save(g);
  restart(g);
  assert.ok(loaded(g, 'leverAction')! >= 9);
});
test('whoever leaves leaves his gun to anybody', () => {
  const g = game(plain, 2);
  fall(g, 1);
  assert.equal(g.s.pickups[0].owner, 1);
  g.leave(1);
  assert.equal('owner' in g.s.pickups[0], false);
});
test('the same input twice is the same game to the last tick', () => {
  const play = () => {
    const g = game({ ...acts, setup: [{ spawn: { unit: 'levy', at: [0, 0, -14], count: 5 } }, { reward: 'huntingRifle', at: [1, 0, 0] }] }, 2, 9), ticks: string[] = [];
    let returned = 0;
    for (let t = 0; t < 1500; t++) {
      const helps = t % 210 >= 100 && t % 210 < 160;
      if (t % 210 === 100) {
        g.s.players[1].position = [...g.s.players[0].position];
        fall(g, (t / 210) & 1);
      }
      if (t === 900) for (const i of [0, 1]) fall(g, i);
      for (const id of [0, 1]) g.input(id, { seq: t + 1, moveX: helps ? 0 : Math.sin(t / 40 + id) / 3, moveY: 0, yaw: Math.sin(t / 60) * 2, pitch: 0, buttons: helps ? B.use : t % 9 < 4 ? B.fire : 0, weaponSlot: Math.floor(t / 100) & 1 });
      const { events } = g.tick();
      returned += events.filter((e) => e.type === 'pickup' && e.weapon !== 'huntingRifle').length;
      ticks.push(JSON.stringify([events, g.s.players, g.s.kit, g.s.pickups, g.s.seed]));
    }
    return { ticks, returned };
  };
  const [a, b] = [play(), play()];
  assert.ok(a.returned > 2, `guns came back ${a.returned} times`);
  a.ticks.forEach((line, t) => assert.equal(line, b.ticks[t], `tick ${t}`));
});
test('whose gun it is does not go over the network, and costs nothing there', () => {
  const g = game(plain, 2);
  fall(g);
  const { snapshot } = g.tick(), size = (s: typeof snapshot) => {
    const frame = new WorldFrame(), encoder = new SnapshotEncoder(3), decoder = new SnapshotDecoder(3);
    frame.update(s);
    const data = encoder.encode(frame, { tolerance: new Float32Array(s.soldiers.count), budget: 1e5, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } });
    // It lies an arm's length beside him, not in him: 1.15 m, in sixteenths.
    assert.deepEqual(decoder.decode(data)!.world.pickups, [{ position: [1.125, 0, 0], reward: 'leverAction' }]);
    return data.length;
  };
  assert.equal(snapshot.pickups![0].owner, 0);
  assert.equal(size(snapshot), size({ ...snapshot, pickups: snapshot.pickups!.map(({ position, reward }) => ({ position, reward })) }));
});

test('the loaned pistol never takes the next pickup’s wheel slot, even if saved', () => {
  for (const m of [acts, plain]) {
    const g = game({ ...m, setup: [{ reward: 'battleRifle', at: [9, 0, 0] }] });
    g.tick();
    fall(g);
    helpHimself(g);
    input(g, 0);
    g.tick();
    save(g);
    g.s.players[0].position = [9, 0, 0];
    input(g, 0, B.use);
    g.tick();
    assert.ok(g.events.some((e) => e.type === 'pickup' && e.weapon === 'battleRifle'));
    // The wheel appends pickups to the three starting weapons. No pickup announced the loan.
    for (const retry of [false, true]) {
      if (retry) restart(g);
      input(g, 0, 0, GUNS!.length);
      g.tick();
      assert.equal(g.s.players[0].weapon, 'battleRifle', retry ? 'after restart' : 'after pickup');
    }
  }
});
