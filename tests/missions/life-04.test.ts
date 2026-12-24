import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import mission from '../../content/missions/04-new-year/index.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { ARM, FALLS, HIDDEN, KENNEL, LINE, PEG, SCRAPS, SHIRT, WALL } from '../../content/missions/04-new-year/life.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { levelFor } from '../../tools/lab/level.ts';

// The ten small things of docs/LIFE.md in mission 4. Each goes on by itself, and each way of meeting it comes to an end.
const installed = existsSync('assets/built/' + INDEX_PATH), skip = !installed;
const level = installed ? await levelFor(mission.id) : () => ({ mission });
/** What happens in the next tick. It has to happen inside of it, like a real shot or a real hand. */
const next: ((g: Game) => void)[] = [];
for (const act of mission.acts!) act.beats!.unshift({ id: 'next', when: (c) => { for (const does of next.splice(0)) does((c as unknown as { g: Game }).g); return false; }, actions: [] });
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const;
type At = Vec3 | ((t: number) => Vec3);
interface How { yaw?: number; pitch?: number; buttons?: number; runs?: boolean; until?(): boolean; each?(t: number): void }
/** Behind the far cell, where nothing of it is. Under the stand, so that the evening above does not begin. */
const NOWHERE = bowl(66, 41, 1);
const GRASS = bowl(25, 40);
function game(n = 1) {
  const g = new Game({ mission: mission.id, seed: 5, players: Array.from({ length: n }, (_, id) => ({ id, character: CREW[id], name: '' })) }, level());
  const said: string[] = [], c = g.s.counters, a = g.s.army, v = a.view;
  let seq = 0;
  /** Everybody is held at a place. Whoever runs, runs on the spot. */
  const run = (seconds: number, at?: At, { yaw = 0, pitch = 0, buttons = 0, runs = false, until, each }: How = {}) => {
    for (let k = 0; k < Math.round(seconds * 30) && !until?.(); k++) {
      const p0 = typeof at === 'function' ? at(k / 30) : at;
      for (const p of g.s.players) {
        if (p0) { p.position = [p0[0], g.world.groundHeight(p0[0], p0[2], p0[1] + 0.6), p0[2]]; if (!runs) p.velocity = [0, 0, 0]; if (p.stance !== 'downed') p.health = Math.max(p.health, 100); }
        g.input(p.id, { seq: ++seq, moveX: 0, moveY: runs ? 1 : 0, yaw, pitch, weaponSlot: 0, buttons: buttons | (runs ? Button.sprint : 0) });
      }
      for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase);
      each?.(k / 30);
    }
  };
  const men = (group: string) => { const code = g.s.army.groups.indexOf(group), w = g.s.army.view; return [...Array(w.count).keys()].filter((i) => code > 0 && g.s.army.group[i] === code && g.s.army.hp[i] > 0); };
  const there = (i: number): Vec3 => { const w = g.s.army.view; return [w.x[i], w.y[i], w.z[i]]; };
  const up = (group: string) => men(group).filter((i) => !g.s.army.view.pose[i]).length;
  const use = (id: string) => { next.push((g) => assert.ok(g.runtime.activate(g.s.props.findIndex((p) => p.id === id)), id + ' cannot be used')); };
  /** By hand, with the key held, from where somebody would stand. */
  const work = (id: string, dx = 0, dz = 0, long = 3) => {
    const [x, y, z] = local(g.s.props.find((p) => p.id === id)!.position), n = said.length;
    run(long, bowl(x + dx, z + dz, y - 0.6), { buttons: Button.use, until: () => said.includes(id, n) });
    assert.ok(said.includes(id, n), id + ' can be worked from where it is');
    run(0.1, bowl(x + dx, z + dz, y - 0.6));
  };
  const shot = (at: Vec3) => { next.push((g) => g.events.push({ type: 'shot', origin: [...at] } as unknown as SimEvent)); };
  run(1 / 30, NOWHERE);
  const painter = () => local(g.runtime.person('painter')!.position);
  return { g, said, run, men, there, up, use, work, shot, painter, c: () => g.s.counters, anim: (i: number) => ANIMS[g.s.army.view.anim[i]], act: () => g.runtime.id, a, v, c0: c };
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Straight to a round of the evening. */
function round(all: ReturnType<typeof game>, k: number) {
  const { run, said, c } = all;
  run(30, GRASS, { until: () => said.includes('round/1') });
  for (let n = 1; n < k; n++) { c()['over/' + n] = all.g.s.time - 30 * 30; c()['r' + n] ??= all.g.s.time; c().round = n; run(1, GRASS, { until: () => said.includes('round/' + (n + 1)) }); }
  assert.equal(c().round, k);
}
const LIFE = ['life/falls', 'life/dogs', 'life/keeper'];

test('life: all of it goes on without anybody, on free ground, and nobody waits for a player', { skip }, () => {
  const { g, said, run, men, there, up, painter, act } = game(), last = new Map<number, Vec3>(), went = new Map<string, number>();
  let inside = 0, steps = 0, far = 0, was = painter();
  run(150, NOWHERE, { each: () => {
    for (const name of LIFE) for (const i of men(name)) {
      const p = there(i), q = last.get(i), d = q ? flat(p, q) : 0;
      assert.ok(d < 0.2, `${name} jumps ${d}`);
      went.set(name, (went.get(name) ?? 0) + d);
      steps++;
      if (g.world.blocked(p[0], p[1] + 0.1, p[2], 0.2, 1.4)) inside++;
      last.set(i, p);
    }
    const now = painter(), p = bowl(now[0], now[2], now[1]);
    assert.ok(Math.hypot(now[0] - was[0], now[2] - was[2]) < 0.12, 'the painter jumps');
    assert.ok(!g.world.blocked(p[0], p[1] + 0.05, p[2], 0.25, 1.6), `the painter is inside something at ${now}`);
    far = Math.max(far, now[2]);
    was = now;
  } });
  assert.equal(act(), 'Below');
  for (const name of LIFE) assert.ok(men(name).length > 0 && up(name) === 0, name);
  for (const [name, metres] of [['life/falls', 15], ['life/dogs', 40], ['life/keeper', 25]] as const) assert.ok(went.get(name)! > metres, `${name} went ${went.get(name)} m`);
  assert.ok(inside / steps < 0.002, `${inside} of ${steps} steps inside something`);
  assert.ok(far > LINE.to - ARM - 0.3, `the line ends at ${far}`);
  for (const [k, times] of [['line/begins', 2], ['line/done', 1], ['falls/long', 4], ['dogs/bread', 3]] as const) assert.ok(said.filter((s) => s === k).length >= times, k);
  for (const k of ['line/step', 'line/string', 'line/blot', 'falls/caught', 'falls/deal', 'dogs/bark', 'dogs/fed', 'dogs/loose', 'wall/read', 'wall/dark', 'wall/gone']) assert.ok(!said.includes(k), k);
});

test('1, the line: whoever walks through it wet is looked at, and he does that piece again', { skip }, () => {
  const { said, run, painter } = game();
  run(30, NOWHERE);
  const z = painter()[2];
  run(0.4, bowl(LINE.x, z - 0.6));
  assert.ok(said.includes('line/step'));
  run(2.5, bowl(LINE.x + 3, z));
  assert.ok(painter()[2] < z - 0.5, 'he went back');
  // Beside it is not on it, and one who has just been looked at is not looked at again.
  run(14, bowl(LINE.x + 3, z));
  run(3, bowl(LINE.x + 1.2, painter()[2] - 0.5));
  assert.equal(said.filter((s) => s === 'line/step').length, 1);
});
test('1, the line: watched he finishes it, goes home and begins again', { skip }, () => {
  const { said, run, painter } = game();
  run(120, () => { const [x, , z] = painter(); return bowl(x + 2.4, z); }, { until: () => said.filter((s) => s === 'line/begins').length > 1 });
  assert.ok(said.includes('line/done') && said.filter((s) => s === 'line/begins').length === 2);
  assert.ok(painter()[2] < 0);
});
test('1, the line: whoever holds the other end has somebody at the fence when the horses come', { skip }, () => {
  const all = game(), { g, said, run, work, painter, c } = all;
  run(3, NOWHERE);
  work('life/string', 0.4, 0.9);
  assert.ok(said.includes('line/string') && !g.runtime.prop('life/string')!.active);
  round(all, 1);
  run(60, GRASS);
  assert.ok(Math.hypot(painter()[0] - 28.5, painter()[2] - 6) < 0.5, `he is at ${painter()}`);
  round(all, 2);
  said.length = 0;
  run(60, GRASS, { until: () => said.includes('line/pull') });
  run(0.2, GRASS);
  assert.ok(said.includes('line/pull') && said.includes('striper/burst') && said.includes('horses/balk'));
  assert.ok(!g.runtime.prop('striper')!.active);
  run(75, GRASS);
  assert.equal(said.filter((s) => s === 'line/pull').length, 1);
  assert.equal(c()['line/leg'], 0);
  assert.ok(Math.abs(painter()[0] - LINE.x) < 0.3, 'he is back at his line');
});
test('1, the line: a shot, and he begins again from the beginning and is nobody’s friend', { skip }, () => {
  const { g, said, run, use, shot, painter, c } = game();
  use('life/string');
  run(40, NOWHERE);
  const z = painter()[2];
  shot(bowl(LINE.x, z + 8));
  run(3, NOWHERE);
  assert.ok(said.includes('line/blot') && g.runtime.person('painter')!.mode === 'hide' && c()['line/friend'] === undefined && g.runtime.prop('life/string')!.active);
  run(20, NOWHERE);
  assert.ok(painter()[2] < z - 8, `${painter()[2]} of ${z}`);
  assert.equal(said.filter((s) => s === 'line/begins').length, 2);
});

test('2, the fall: walked past, one stands guard and the other is dead, and then they go on', { skip }, () => {
  const { said, run, men, anim, up } = game(), [a, b] = men('life/falls');
  run(9, NOWHERE);
  run(1, bowl(60, 3));
  assert.ok(said.includes('falls/caught') && anim(a) === 'brace' && anim(b) === 'knockdown');
  const n = said.length;
  run(32, NOWHERE);
  assert.ok(said.includes('falls/long', n) && up('life/falls') === 0);
});
test('2, the fall: whoever stays and looks is asked', { skip }, () => {
  const { said, run, up } = game();
  run(11, bowl(61.6, 3.4));
  assert.ok(!said.includes('falls/asks'));
  run(4, bowl(61.6, 3.4));
  assert.ok(said.includes('falls/asks'));
  run(40, bowl(61.6, 3.4));
  assert.equal(up('life/falls'), 0);
});
test('2, the fall: a finger on the chest, and two of the first round go down at the first blow', { skip }, () => {
  const all = game(), { g, said, run, work, men, there, up } = all;
  run(1, NOWHERE);
  work('life/fall', -0.6, 1.2);
  assert.ok(said.includes('falls/deal'));
  run(30, bowl(61.6, 3.4));
  // They are wanted upstairs. Nobody has to see them go.
  assert.equal(up('life/falls'), 0);
  assert.ok(men('life/falls').every((i) => local(there(i))[0] < 56), 'they are on their way');
  round(all, 1);
  run(0.2, GRASS);
  const weak = men('r1').filter((i) => g.s.army.hp[i] === 1);
  assert.equal(weak.length, 2);
  assert.equal(men('life/falls').length, 0);
  wound(g, weak[0], 5, [0, 0, 0], 'melee');
  assert.equal(g.s.army.hp[weak[0]], 0);
  const plain = game();
  round(plain, 1);
  assert.ok(plain.men('r1').every((i) => plain.g.s.army.hp[i] > 20));
});
test('2, the fall: a shot, and they are soldiers, first the one who stood', { skip }, () => {
  const { said, run, shot, men, up, g } = game(), [a, b] = men('life/falls');
  run(5, NOWHERE);
  shot(bowl(60, 5));
  run(1.2, NOWHERE);
  assert.ok(!g.s.army.view.pose[a] && g.s.army.view.pose[b], 'one after the other');
  run(1.2, NOWHERE);
  assert.equal(up('life/falls'), 2);
  assert.ok(!said.includes('falls/deal') && !g.runtime.prop('life/fall')!.active);
});

const BEFORE = bowl(69.9, 22.8), FACING = (p: Vec3) => ({ yaw: Math.atan2(p[0] - WALL[0], p[2] - WALL[2]), pitch: 0 });
test('3, Walter: somebody in a hurry blows out the candle, and then it takes longer to read', { skip }, () => {
  const slow = (dark: boolean) => { const { said, run } = game(); run(0.6, BEFORE, dark ? { runs: true } : {}); let t = 0; run(12, BEFORE, { ...FACING(BEFORE), each: (s) => (t = s), until: () => said.includes('wall/read') }); assert.equal(said.includes('wall/dark'), dark); assert.ok(said.includes('wall/read')); return t; };
  const lit = slow(false), dark = slow(true);
  assert.ok(lit > 1.5 && lit < 4 && dark > lit + 3, `${lit} ${dark}`);
});
test('3, Walter: walked past it is a wall', { skip }, () => {
  const { said, run, g } = game();
  run(6, bowl(64, 23), { yaw: 0 });
  assert.ok(!said.some((s) => s.startsWith('wall/')) && g.runtime.prop('life/shirt')!.active);
});
test('3, Walter: what the cross on his wall is lies in the ring, for whoever has read it and for whoever has not', { skip }, () => {
  const { g, said, run, work, c } = game();
  assert.ok(!g.runtime.prop('life/hidden')!.active);
  run(6, GRASS);
  const n = g.s.pickups.length;
  work('life/hidden', 2, 0.6);
  assert.ok(said.includes('wall/found') && c()['wall/read'] === undefined);
  const found = g.s.pickups.slice(n);
  assert.deepEqual(found.map((p) => p.reward).sort(), ['heal', 'poleaxe']);
  for (const p of found) assert.ok(flat(p.position, bowl(...HIDDEN)) < 6 && !g.world.blocked(p.position[0], p.position[1] + 0.05, p.position[2], 0.3, 1.5));
});
test('3, Walter: his shirt is known in the cheap seats, and something comes over the wall for it', { skip }, () => {
  const fav = (shirt: boolean) => { const all = game(), { said, run, use, c } = all; if (shirt) use('life/shirt'); run(1, NOWHERE); run(9, GRASS); assert.equal(said.includes('shirt/seen'), shirt); assert.equal(said.includes('gift/0'), shirt); return (c()['fav/6'] ?? 0) - (c()['fav/3'] ?? 0); };
  assert.ok(fav(true) > fav(false) + 8);
});
test('3, Walter: a blow at the plaster, and nobody ever reads it', { skip }, () => {
  const { said, run, use } = game();
  use('cut');
  run(1, BEFORE);
  run(0.6, BEFORE, { yaw: 2.5, buttons: Button.melee });
  assert.ok(said.includes('wall/gone'));
  run(8, BEFORE, FACING(BEFORE));
  assert.ok(!said.includes('wall/read'));
});

const KENNELS = bowl(...KENNEL[1]);
test('4, the dogs: somebody runs past, they bark, and he only has to point', { skip }, () => {
  const { said, run, up, anim, men } = game();
  run(6, NOWHERE);
  run(1, bowl(49, -12.6), { runs: true });
  assert.ok(said.includes('dogs/bark') && men('life/dogs').every((i) => anim(i) === 'brace') && anim(men('life/keeper')[0]) === 'point');
  run(5, bowl(49, -5));
  assert.equal(up('life/dogs') + up('life/keeper'), 0);
  assert.ok(men('life/dogs').some((i) => anim(i) !== 'brace'));
});
test('4, the dogs: whoever stands still is looked at by the smallest one, from very near', { skip }, () => {
  const { said, run, men, there, up } = game(), me = bowl(50, -13.4);
  let near = 99;
  run(18, me, { each: () => (near = Math.min(near, flat(there(men('life/dogs')[2]), me))) });
  assert.ok(said.includes('dogs/sniffs') && near < 1.7, `${near}`);
  assert.ok(flat(there(men('life/dogs')[2]), me) > 4, 'and goes back');
  assert.equal(up('life/dogs'), 0);
});
test('4, the dogs: fed by hand, three of those under the lids sit down beside whoever did it', { skip }, () => {
  const all = game(), { g, said, run, work, men, there, up, c } = all;
  run(2, NOWHERE);
  work('life/scraps', 0.8, 0.5);
  run(3, bowl(52.4, -14.9));
  assert.ok(said.includes('dogs/fed') && men('life/dogs').every((i) => flat(there(i), SCRAPS) < 2));
  round(all, 4);
  // The Champion has other things to do in this test.
  c().r4 = g.s.time - 120 * 30;
  run(30, GRASS, { until: () => said.filter((s) => s.startsWith('dog/')).length > 3 });
  run(4, GRASS);
  assert.equal(said.filter((s) => s === 'dogs/knows').length, 3);
  const chained = [0, 1, 2, 3, 4, 5].map((k) => 'chain/' + k).filter((k) => men(k).length);
  assert.ok(chained.length >= 4 && chained.reduce((n, k) => n + (up(k) ? 0 : 1), 0) === 3, chained.map((k) => k + up(k)).join());
  // Struck, it is a dog like any other.
  const [mine] = chained.filter((k) => !up(k));
  wound(g, men(mine)[0], 5, [0, 0, 0], 'melee');
  run(0.2, GRASS);
  assert.equal(up(mine), 1);
});
test('4, the dogs: a shot, and they are loose before he is', { skip }, () => {
  const { said, run, shot, up } = game();
  run(4, NOWHERE);
  shot(KENNELS);
  run(1, NOWHERE);
  assert.ok(said.includes('dogs/loose') && up('life/dogs') === 3 && up('life/keeper') === 0);
  run(1.5, NOWHERE);
  assert.equal(up('life/keeper'), 1);
});

test('life: a checkpoint in the middle goes on as if nobody had saved', { skip }, () => {
  const all = game(), { g, run, use, men, there, painter } = all;
  use('life/string');
  run(17, NOWHERE);
  use('life/scraps');
  run(2, NOWHERE);
  const save = structuredClone(g.save()), state = () => [...LIFE.flatMap((n) => men(n).map((i) => [...there(i), g.s.army.view.anim[i]])), painter()].flat().map((x) => x.toFixed(3)).join();
  run(25, NOWHERE);
  const first = state(), told = g.s.told.map((t) => t.id).filter((t) => /^(line|falls|wall|dogs)/.test(t)).sort().join();
  g.restore(save);
  run(25, NOWHERE);
  assert.equal(state(), first);
  assert.equal(g.s.told.map((t) => t.id).filter((t) => /^(line|falls|wall|dogs)/.test(t)).sort().join(), told);
});
test('life: whoever joins late is told what has happened, and nothing begins again for him', { skip }, () => {
  const { g, run, use, painter } = game();
  use('life/fall');
  use('life/shirt');
  run(30, NOWHERE);
  const z = painter()[2];
  g.join({ id: 1, character: 'aadin', name: '' });
  run(1, NOWHERE);
  assert.ok(Math.abs(painter()[2] - z) < 1);
  for (const k of ['line/begins', 'falls/deal', 'wall/shirt']) assert.ok(g.s.told.some((t) => t.id === k), k);
  assert.ok(!g.runtime.prop('life/shirt')!.active);
});
test('life: when the show is over everybody down there goes home, and an act that begins later has nobody in it', { skip }, () => {
  const all = game(), { run, men, up, painter, c } = all;
  round(all, 1);
  c().broken = all.g.s.time;
  run(90, GRASS, { until: () => painter()[0] > 70 && LIFE.every((n) => !men(n).length) });
  for (const n of LIFE) assert.equal(men(n).length + up(n), 0, n);
  assert.ok(painter()[0] > 70, `the painter is at ${painter()}`);
});
test('life: everything one can use can be reached and is free to stand at', { skip }, () => {
  const { g } = game();
  for (const p of [PEG, SCRAPS, bowl(...FALLS[1]), WALL, bowl(...HIDDEN)]) {
    let free = 0;
    for (let k = 0; k < 16; k++) { const x = p[0] + Math.cos(k * 0.39) * 1.5, z = p[2] + Math.sin(k * 0.39) * 1.5, y = g.world.groundHeight(x, z, p[1] + 0.3); if (!g.world.blocked(x, y, z, 0.32, 1.7)) free++; }
    assert.ok(free >= 5, `${local(p)}: ${free}`);
  }
});
test('life: whoever stands beside one of them sees it, and nothing is drawn twice or without an end', { skip }, async () => {
  const { Timeline } = await import('../../src/client/stage/score.ts'), { common } = await import('../../src/client/stage/common.ts'), { life } = await import('../../src/client/stage/missions/04-life.ts'), { roles } = await import('../../src/client/stage/people.ts');
  const { g, run, use, said, painter } = game(), time = new Timeline();
  let most = 0, before: Snapshot | null = null;
  const from = (at: Vec3) => {
    const s = structuredClone(g.tick().snapshot);
    s.players = s.players.map((p) => ({ ...p, position: at }));
    const f = time.read(g.mission, s, []);
    common(f, before, 1);
    before = s;
    life(f);
    const keys = f.notes.map((n) => n.key);
    assert.equal(new Set(keys).size, keys.length, 'twice: ' + keys.filter((k, i) => keys.indexOf(k) !== i));
    for (const n of f.notes) { assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0, n.size ?? 1, ...(n.leftHand ?? []), ...(n.rightHand ?? [])].every(Number.isFinite), n.key); if (n.model === 'actor') assert.ok(roles.includes(n.role!), n.role); }
    most = Math.max(most, keys.filter((k) => k.startsWith('life/')).length);
    return { keys, n: (start: string) => keys.filter((k) => k.startsWith('life/' + start)).length, get: (k: string) => f.notes.find((x) => x.key === k)! };
  };
  const hall = bowl(LINE.x, 20);
  from(hall);
  run(0.1, NOWHERE);
  assert.equal(from(hall).n('line'), 0);
  run(20, NOWHERE);
  from(hall); run(0.1, NOWHERE);
  const first = from(hall), him = first.get('person:painter');
  assert.ok(first.n('line') >= 5 && first.n('line') <= 8, `${first.n('line')}`);
  assert.ok(him.role === 'janitor' && him.leftHand && flat(him.leftHand, him.position) < 0.5, 'his hands are on it');
  // The machine is in front of him, and the paint ends at its nozzle.
  assert.ok(local(first.get('life/machine').position)[2] > painter()[2] + 1);
  const chalk = from(BEFORE);
  assert.ok(chalk.n('chalk/edge') === 20 && chalk.n('chalk/cross') === 2 && chalk.n('chalk/night') === 11 && chalk.keys.includes('life/walterFlame') && chalk.keys.includes('life/shirt'));
  // Up is up: every stroke lies flat on the wall, and the cross is where the wagon is.
  const cross = local(chalk.get('life/chalk/cross1').position), wall = local(WALL);
  assert.ok(cross[2] < wall[2] && cross[1] > wall[1] && Math.abs(cross[0] - wall[0]) < 0.02, `${cross} ${wall}`);
  use('life/shirt'); use('life/scraps'); use('cut');
  run(1, BEFORE);
  run(0.6, BEFORE, { yaw: 2.5, buttons: Button.melee });
  const after = from(BEFORE);
  assert.ok(said.includes('wall/gone'), 'the plaster holds');
  assert.ok(after.n('chalk') === 0 && after.n('crumbs') === 5 && !after.keys.includes('life/shirt') && !after.keys.includes('life/walterFlame') && SHIRT.length === 3);
  assert.equal(from(KENNELS).get('life/bucket').pitch, 1.5);
  assert.ok(from(bowl(62, 4)).keys.includes('life/fallsLight'));
  run(75, NOWHERE);
  assert.ok(from(hall).n('line') >= 23);
  run(6, GRASS);
  assert.ok(from(GRASS).keys.includes('life/bundle'));
  assert.ok(most < 110, `${most} things`);
});
