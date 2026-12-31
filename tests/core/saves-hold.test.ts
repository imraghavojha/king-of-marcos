import assert from 'node:assert/strict';
import test from 'node:test';

// A browser with two windows: one storage.
const kept = new Map<string, string>();
let full = false;
Object.assign(globalThis, { localStorage: {
  getItem: (k: string) => kept.get(k) ?? null, removeItem: (k: string) => { kept.delete(k); },
  setItem: (k: string, v: string) => { if (full) throw new Error('QuotaExceededError'); kept.set(k, v); },
}, __SIM_BUILD__: 'now' });
const { keep, read, save } = await import('../../src/client/core/save.ts');
const { sound } = await import('../../src/client/core/settings.ts');
const { usable } = await import('../../src/client/core/solo-save.ts');
const { actOf, goOn } = await import('../../src/sim/start-at.ts');
const { Game } = await import('../../src/sim/index.ts');
const { spawn } = await import('../../src/sim/army.ts');
const { arena, config } = await import('../sim/arenas.ts');

test('a field that is broken costs that field', () => {
  assert.equal(read('{"done":["01-quiet-'), null);
  assert.equal(read('[]'), null);
  const s = read(JSON.stringify({ version: 2, done: ['01-quiet-hours', 7, null], campaign: 'x', character: 9, name: {}, difficulty: 'hard', habits: ['a'] }))!;
  assert.deepEqual([s.done, s.campaign, s.name, s.difficulty, s.habits], [['01-quiet-hours'], {}, '', 'hard', undefined]);
  assert.equal(read('{"done":{}}')!.done.length, 0);
});

test('two windows: whoever writes last does not undo what the other has finished', () => {
  keep({ done: ['01-quiet-hours'], campaign: { bus: 'relief' } });
  kept.set('kom-save', JSON.stringify({ ...save, done: ['01-quiet-hours', '02-interstate'], campaign: { bus: 'relief', car: 'home' } }));
  keep({ difficulty: 'easy' });
  const s = read(kept.get('kom-save')!)!;
  assert.deepEqual(s.done, ['01-quiet-hours', '02-interstate']);
  assert.deepEqual(s.campaign, { bus: 'relief', car: 'home' });
  assert.equal(s.difficulty, 'easy');
});

test('half a save: the one before it counts. No room: the game goes on', () => {
  keep({ name: 'A' });
  keep({ name: 'B' });
  assert.equal(read(kept.get('kom-save-before')!)!.name, 'A');
  kept.set('kom-save', '{"version":2,"done":["01-qu');
  keep({ name: 'C' });
  assert.ok(read(kept.get('kom-save')!)!.done.includes('02-interstate'));
  full = true;
  assert.doesNotThrow(() => keep({ name: 'D' }));
  assert.equal(save.name, 'D');
  full = false;
});

test('settings that are none are as on the first day', () => {
  const s = sound({ volume: null, music: 40, fov: 'wide', tier: 'ultra', mono: 1, sensitivity: 2 });
  assert.deepEqual([s.volume, s.music, s.fov, s.tier, s.mono, s.sensitivity], [0.7, 1, 56, null, false, 2]);
  assert.equal(sound(null).volume, 0.7);
});

test('a checkpoint of another version, or a broken one, begins its act again and not the mission', async () => {
  const areas = { here: { center: [0, 0, 0] as [number, number, number], radius: 60, height: 20 } };
  const act = (id: string) => ({ id, region: ['here'], beacon: 'here', enter: 'done' as const, quiet: true as const, done: () => false });
  const mission = arena({ areas, acts: [act('one'), act('two'), act('three')] }), make = async () => new Game(config(3), { mission });
  const old = await make();
  for (let t = 0; t < 10; t++) old.tick();
  old.s.next = 'two';
  for (let t = 0; t < 10; t++) old.tick();
  old.s.players[0].position = [5, 0, 5];
  const point = old.save(), name = actOf(mission, old.s.step);
  assert.equal(name, 'two');
  const whole = await goOn(await make(), make, { point, act: name });
  assert.ok(whole.whole);
  assert.deepEqual(whole.game.s.players[0].position, [5, 0, 5]);
  const { error } = console; console.error = () => {};
  try {
    for (const broken of [{ ...point, state: { ...point.state, kit: undefined } }, { ...point, state: {} }, { mission: 'arena' }]) {
      const on = await goOn(await make(), make, { point: broken as never, act: name });
      assert.equal(on.whole, false);
      assert.equal(on.game.s.objective?.id, 'two');
      for (let t = 0; t < 30; t++) on.game.tick();
      assert.equal(on.game.s.objective?.id, 'two');
    }
    assert.equal((await goOn(await make(), make, { act: 'gone' })).game.s.objective?.id, 'one');
  } finally { console.error = error; }
  assert.ok(usable({ mission: '01-quiet-hours', character: 'raghav', build: 'old', act: 'stairs' }, 'now'));
  assert.ok(!usable({ mission: '01-quiet-hours', character: 'raghav', build: 'old' }, 'now'));
  assert.ok(!usable({ mission: 'gone', character: 'raghav', build: 'now' }, 'now'));
});

test('a mission played again does not move the campaign, and a new campaign begins on the first day with the finished missions open', async () => {
  const { beginAgain, finish, isOpen, standsAt } = await import('../../src/client/core/save.ts');
  kept.clear();
  keep({ done: [], campaign: {}, at: undefined }, true);
  assert.equal(standsAt(), '01-quiet-hours');
  for (const id of ['01-quiet-hours', '02-toll-road', '03-dine-in']) finish(id);
  assert.equal(standsAt(), '04-new-year');
  finish('02-toll-road');
  assert.equal(standsAt(), '04-new-year');
  keep({ campaign: { freed: { kitchen: true } }, habits: [1] });
  beginAgain();
  const again = read(kept.get('kom-save')!)!;
  assert.deepEqual([again.campaign, again.at, again.habits], [{}, '01-quiet-hours', undefined]);
  assert.ok(isOpen('04-new-year'));
  finish('01-quiet-hours');
  assert.equal(standsAt(), '02-toll-road');
  // Whoever has never had this field goes on after what he has finished last.
  assert.equal(read(JSON.stringify({ version: 2, done: ['01-quiet-hours'], at: 'moon' }))!.at, undefined);
});

test('quit keeps the exact position and inventory, dying uses the earlier safe checkpoint', async () => {
  const make = async () => new Game(config(), { mission: arena(), capacity: 16 });
  const g = await make();
  g.s.time = 10;
  const retry = g.save();
  g.s.time = 77;
  g.s.players[0].position = [4, 7, 8];
  g.s.players[0].stance = 'air';
  g.s.players[0].ammo = 3;
  const point = g.save();
  const on = await goOn(await make(), make, { point, retry });
  assert.ok(on.whole);
  assert.deepEqual(on.game.s.players[0].position,[4,7,8]);
  assert.equal(on.game.s.players[0].ammo,3);
  assert.equal(on.game.s.time,77);
  on.game.restore();
  assert.equal(on.game.s.time,10);
  assert.deepEqual(on.game.s.players[0].position,retry.state.players[0].position);
});

test('writing a game down does not change it: the browser does it by itself, and no recording knows', () => {
  // With people close to each other, or the engine has nothing to remember.
  const play = (written: boolean) => {
    const g = new Game(config(4), { mission: arena() });
    spawn(g, { unit: 'levy', at: [0, 0, -7], count: 14 });
    for (let t = 0; t < 240; t++) {
      if (written && (t === 90 || t === 133)) g.copy();
      g.input(0, { seq: t + 1, moveX: 0, moveY: t > 40 ? 1 : 0, yaw: Math.sin(t / 40) * 0.6, pitch: 0, buttons: 0, weaponSlot: 0 });
      g.tick();
    }
    const v = g.s.army.view;
    return { players: g.s.players.map((p) => p.position), men: [...v.x.subarray(0, v.count), ...v.z.subarray(0, v.count)] };
  };
  assert.deepEqual(play(true), play(false));
});

// Turns red when the save takes something from the game: `s.army.wind.fill(0)` and every player's velocity set to 0 at the start of save() in src/sim/index.ts.
// Comparing a loaded game with the one it was saved from does not see that: both have lost it.
test('a save in the middle of a fight takes nothing from it: no blow, no step, and the game that was never saved goes on the same', () => {
  const fight = (saved: boolean) => {
    const g = new Game(config(4, 2), { mission: arena() }), a = g.s.army, blows: string[] = [], places: number[][] = [];
    spawn(g, { unit: 'manAtArms', at: [0, 0, -6], count: 8 });
    let winds = 0, runs = 0;
    for (let t = 0; t < 400; t++) {
      if (t >= 60 && t % 37 === 0) {
        winds += [...a.wind].filter((w) => w > 0).length; runs += g.s.players.filter((p) => Math.hypot(p.velocity[0], p.velocity[2]) > 1).length;
        if (saved) { const was = structuredClone(g.s), { state } = g.save(); assert.deepEqual(state, was, `tick ${t}: the save is another game`); assert.deepEqual(g.s, was, `tick ${t}: the game is another one after the save`); }
      }
      g.s.players.forEach((p, i) => { p.health = 100; g.input(i, { seq: t + 1, moveX: t % 80 < 40 ? 0.5 : -0.5, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); });
      for (const e of g.tick().events) if (e.type === 'playerHurt') blows.push(`${t} ${e.player}`);
      places.push(g.s.players.flatMap((p) => [p.position[0], p.position[2]]));
    }
    return { blows, places, winds, runs };
  }, never = fight(false), once = fight(true);
  assert.ok(never.winds >= 3 && never.runs >= 6 && never.blows.length >= 5, `${never.winds} blows on their way at a save, ${never.runs} players running, ${never.blows.length} hits: nothing to lose`);
  assert.deepEqual(once.blows, never.blows, 'the same blows, in the same ticks');
  // The engine begins anew with a save and forgets what it had touched. That may move somebody by a little, not by a step.
  let most = 0; never.places.forEach((p, t) => p.forEach((x, k) => { most = Math.max(most, Math.abs(x - once.places[t][k])); }));
  assert.ok(most < 0.02, `${most.toFixed(3)} m apart`);
});
