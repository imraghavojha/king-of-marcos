import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Predictor } from '../../src/client/core/predict.ts';
import { quantizeInput } from '../../src/shared/codec.ts';
import { Course, type CourseDef } from '../../src/shared/course.ts';
import { Button as B, type InputFrame, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import type { Action, Play } from '../../src/sim/mission.ts';
import { polygon } from '../../src/sim/region.ts';
import { World } from '../../src/sim/world.ts';
import { arena, config } from './arenas.ts';
import { wired } from './wire.ts';
import { later } from './clock.ts';

const still: InputFrame = { seq: 0, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
type Hand = Partial<InputFrame>;
type Hands = Record<number, Hand | ((g: Game) => Hand)>;
const group = (name: string, at: Vec3, count: number): Action => ({ spawn: { unit: 'levy', at, count, group: name, fixed: true } });
/** A big moment with one thing to do in it, in an open field. Everybody begins at the origin and looks towards -z. */
function game(play: Play, setup: Action[], more: Partial<Mission> = {}, crew = 1, seed = 7) {
  const g = new Game(config(seed, crew), { mission: arena({
    start: [0, 0, 0],
    areas: { field: polygon([[-90, -90], [90, -90], [90, 90], [-90, 90]], 0, 3), goal: { center: [0, 0, -60], radius: 4 } },
    setup,
    acts: [{ id: 'one', region: ['field'], beacon: null, quiet: true, done: () => false, big: { place: [0, 0, 0], steps: [
      { id: 'play', play, matters: { at: [0, 1, -8], pull: 0 }, stand: [[0, 0, 0], [1.5, 0, 0]] }, { id: 'after', after: 0, matters: { at: [0, 1, -8] }, lasts: 60 }, { id: 'worse', onlyDrawn: true, matters: { at: [0, 1, -8] }, lasts: 60 },
    ] } }],
    ...more,
  }) });
  for (let t = 0; t < 40 && g.runtime.big !== 'play'; t++) g.tick();
  assert.equal(g.runtime.big, 'play');
  return g;
}
function run(g: Game, ticks: number, hands: Hands = {}, until?: () => boolean) {
  const log: SimEvent[] = [];
  for (let t = 0; t < ticks && !until?.(); t++) {
    for (const p of g.s.players) { const h = hands[p.id]; g.input(p.id, { ...still, seq: g.s.time + 1, ...(typeof h === 'function' ? h(g) : h) }); }
    log.push(...structuredClone(g.tick().events));
  }
  return log;
}
const said = (log: SimEvent[], what: string) => log.filter((e) => e.type === 'mission' && e.phase === 'play/' + what).length;
const slots = (g: Game, name: string) => { const a = g.s.army, k = a.groups.indexOf(name); return Array.from({ length: a.view.count }, (_, i) => i).filter((i) => a.group[i] === k && a.hp[i] > 0); };
const nearest = (g: Game, name: string, to: Vec3) => Math.min(...slots(g, name).map((i) => Math.hypot(g.s.army.view.x[i] - to[0], g.s.army.view.z[i] - to[2])));

test('chase: they stay right behind a runner, never reach him, and strike at one who dawdles', () => {
  const g = game({ kind: 'chase', group: 'hunters', to: 'goal' }, [group('hunters', [0, 0, 9], 4)]);
  const gaps: number[] = [];
  const log = run(g, 400, { 0: (h) => { gaps.push(nearest(h, 'hunters', h.s.players[0].position)); return { moveY: 1, buttons: B.sprint, yaw: Math.sin(h.s.time / 12) * 0.3 + Math.atan2(h.s.players[0].position[0], 60) }; } }, () => g.runtime.big !== 'play');
  assert.equal(g.runtime.big, 'after', 'he got there');
  assert.equal(said(log, 'blow'), 0);
  assert.equal(g.s.players[0].health, 100);
  const late = gaps.slice(60);
  assert.ok(Math.max(...late) < 9 && Math.min(...late) > 1.2, `between ${Math.min(...late).toFixed(1)} and ${Math.max(...late).toFixed(1)} m`);
  const slow = game({ kind: 'chase', group: 'hunters', to: 'goal' }, [group('hunters', [0, 0, 9], 4)]), p = slow.s.players[0];
  const hits = run(slow, 200, { 0: (h) => (h.s.time < 150 ? { moveY: 1, buttons: B.sprint } : {}) }, () => p.health < 100);
  assert.ok(said(hits, 'blow') === 1 && p.health < 80, 'and then they are there');
});

test('hide: they stop a metre away, and only held breath saves him', () => {
  const play: Play = { kind: 'hide', group: 'seekers', place: 'field', path: [[2, 0, -6], [1.4, 0, -0.4], [-8, 0, 4]], lost: 'worse', dark: true };
  const quiet: Hand = { buttons: B.crouch }, setup = [group('seekers', [4, 0, -14], 2)];
  const good = game(play, setup);
  let close = 99, least = 1;
  const log = run(good, 1500, { 0: (g) => { const d = nearest(g, 'seekers', g.s.players[0].position); close = Math.min(close, d); least = Math.min(least, g.s.players[0].play?.value ?? 1); return { buttons: B.crouch | (d < 3.4 ? B.use : 0) }; } }, () => good.runtime.big !== 'play');
  assert.equal(good.runtime.big, 'after');
  assert.ok(close < 2 && said(log, 'listen') >= 3, `they came as near as ${close.toFixed(1)} m`);
  assert.ok(least < 0.75 && least > 0, 'it cost him breath: ' + least);
  const loud = game(play, setup);
  run(loud, 1500, { 0: quiet }, () => loud.runtime.big !== 'play');
  assert.equal(loud.runtime.big, 'worse', 'breathing they hear him');
  const shot = game(play, setup);
  run(shot, 60, { 0: { buttons: B.fire } }, () => shot.runtime.big !== 'play');
  assert.equal(shot.runtime.big, 'worse', 'and a shot they hear at once');
});

test('hide: with light they also see, but not through a crate', () => {
  const play: Play = { kind: 'hide', group: 'seekers', place: 'field', path: [[0, 0, -3], [-8, 0, -4]], lost: 'worse' }, setup = [group('seekers', [4, 0, -14], 1)];
  const crate: CourseDef = { pieces: [{ id: 'crate', at: [0, 0, -1], keys: [], blocks: [{ at: [0, 0.7, 0], half: [2, 0.7, 0.3], surface: 'wood' }] }] };
  for (const [course, ends] of [[undefined, 'worse'], [crate, 'after']] as const) {
    const g = game(play, setup, course ? { course } : {});
    run(g, 1500, { 0: (h) => ({ buttons: B.crouch | (nearest(h, 'seekers', h.s.players[0].position) < 3.8 ? B.use : 0) }) }, () => g.runtime.big !== 'play');
    assert.equal(g.runtime.big, ends);
  }
});

test('hide: a friend\'s hand does it for somebody who does not hold his breath', () => {
  const g = game({ kind: 'hide', group: 'seekers', place: 'field', path: [[1.6, 0, -1], [-8, 0, 4]], lost: 'worse', dark: true }, [group('seekers', [4, 0, -8], 1)], {}, 2);
  g.s.players[1].position = [0.8, 0, 0];
  run(g, 1200, { 0: { buttons: B.crouch }, 1: (h) => ({ buttons: B.crouch | (nearest(h, 'seekers', h.s.players[1].position) < 3.8 ? B.use : 0) }) }, () => g.runtime.big !== 'play');
  assert.equal(g.runtime.big, 'after');
});

const doorway: CourseDef = { pieces: [{ id: 'door', at: [-0.6, 0, -1], hinge: -1.7, keys: [], blocks: [{ at: [0.6, 1.05, 0], half: [0.6, 1.05, 0.05], surface: 'wood' }] }, { id: 'wall', at: [0, 0, -1], keys: [], blocks: [-1, 1].map((s) => ({ at: [s * 2.62, 1.3, 0] as Vec3, half: [2, 1.3, 0.09] as Vec3 })) }] };
test('hold: leaning on the door keeps it shut, letting go loses it, and it really opens', () => {
  const play: Play = { kind: 'hold', door: 'door', seconds: 12, group: 'mob', lost: 'worse' }, setup = [group('mob', [0, 0, -9], 5)];
  const g = game(play, setup, { course: doorway });
  let widest = 0;
  const log = run(g, 500, { 0: (h) => { widest = Math.max(widest, h.s.players[0].play?.danger ?? 0); return { moveY: 1 }; } }, () => g.runtime.big !== 'play');
  assert.equal(g.runtime.big, 'after');
  assert.ok(widest > 0.2 && widest < 1, 'it was close: ' + widest);
  assert.ok(log.filter((e) => e.type === 'heave' && e.piece === 'door').length > 6, 'blow after blow');
  assert.ok(nearest(g, 'mob', [0, 0, -1]) < 2.4, 'they are right behind it');
  const lazy = game(play, setup, { course: doorway }), c = lazy.world.course!, shut = c.pose(0, lazy.s.time).r.slice();
  run(lazy, 60);
  assert.equal(lazy.s.players[0].play?.danger ?? 0, 0, 'time to get there');
  run(lazy, 160);
  assert.ok(Math.abs(c.pose(0, lazy.s.time).r[0] - shut[0]) > 0.01, 'it moves');
  run(lazy, 300, {}, () => lazy.runtime.big !== 'play');
  assert.equal(lazy.runtime.big, 'worse');
});

const away: CourseDef = { lines: [{ id: 'away', kind: 'sweep', points: [[0, 0, 0], [0, 0, 25]], speed: 1.7 }] };
test('carried: four of them have him, he kicks himself loose or a friend does it, and otherwise it is lost', () => {
  const play: Play = { kind: 'carried', group: 'four', line: 'away', lost: 'worse' }, setup = [group('four', [0, 0, 3], 4)];
  const kicks = game(play, setup, { course: away }), p = kicks.s.players[0];
  run(kicks, 30);
  assert.equal(p.stunt?.kind, 'carried');
  assert.ok(p.position[1] > 0.7 && nearest(kicks, 'four', p.position) < 1.1, 'on their shoulders');
  const log = run(kicks, 300, { 0: (g) => ({ buttons: g.s.time % 6 < 3 ? B.melee : 0 }) }, () => kicks.runtime.big !== 'play');
  assert.ok(kicks.runtime.big === 'after' && said(log, 'loose') === 1 && !p.stunt);
  const waits = game(play, setup, { course: away });
  run(waits, 700, {}, () => waits.runtime.big !== 'play');
  assert.equal(waits.runtime.big, 'worse');
  const two = game(play, setup, { course: away }, 2);
  two.s.players[1].position = [1.6, 0, 1];
  run(two, 40);
  run(two, 30, { 1: (g) => { const [q, r] = g.s.players; return { yaw: Math.atan2(r.position[0] - q.position[0], r.position[2] - q.position[2]), buttons: g.s.time % 8 < 3 ? B.melee : 0 }; } }, () => two.runtime.big !== 'play');
  assert.equal(two.runtime.big, 'after', 'a friend knocks one of them down');
});

test('carried: his own machine moves him the same way, 150 ms late', () => {
  const g = game({ kind: 'carried', group: 'four', line: 'away' }, [group('four', [0, 0, 3], 4)], { course: away }), step = wired(g), mirror = new World(), predictor = new Predictor(mirror);
  mirror.course = new Course(away);
  const up: InputFrame[] = [], down: ReturnType<typeof step>[] = [];
  let worst = 0;
  for (let t = 1000; t < 1120; t++) {
    const f = quantizeInput({ ...still, seq: t, yaw: t / 20 });
    predictor.step(f);
    up.push(f);
    if (up.length > 2) g.input(0, up.shift()!);
    down.push(structuredClone(step()));
    if (down.length > 2) { const d = down.shift()!; mirror.course.state = d.world.course!; predictor.answer(d.players[0]); if (t > 1012) worst = Math.max(worst, predictor.lastError); }
  }
  assert.equal(predictor.current?.stunt?.kind, 'carried');
  assert.ok(worst < 0.05, `corrected by ${worst} m`);
});

test('ring: they close round him, push him back in, and it ends with the one inside', () => {
  const g = game({ kind: 'ring', group: 'shields', at: [0, 0, 0], radius: [8, 5], against: 'champion', seconds: 10 }, [group('shields', [0, 0, -14], 18), group('champion', [0, 0, -4], 1)]), p = g.s.players[0];
  g.s.army.hp[slots(g, 'champion')[0]] = 1e6;
  run(g, later(240));
  const at = slots(g, 'shields').map((i) => Math.hypot(g.s.army.view.x[i], g.s.army.view.z[i]));
  assert.ok(Math.max(...at) - Math.min(...at) < 1 && at[0] < 7, 'a ring: ' + at.map((d) => d.toFixed(1)).join());
  let out = 0;
  const log = run(g, 150, { 0: () => { p.health = 100; out = Math.max(out, Math.hypot(p.position[0], p.position[2])); return { moveX: 1, buttons: B.sprint }; } });
  assert.ok(said(log, 'shoved') >= 2 && out < 7.5, `he never got further than ${out.toFixed(1)} m`);
  g.s.army.hp[slots(g, 'champion')[0]] = 0;
  run(g, 5);
  assert.equal(g.runtime.big, 'after');
});

test('burden: with somebody on his shoulders they come close and dare, and a friend with a gun keeps them off', () => {
  const play: Play = { kind: 'burden', group: 'pack', person: 'ana', to: 'goal' }, setup: Action[] = [{ person: 'ana', kind: 'wounded', at: [0.6, 0, 0.4] }, group('pack', [0, 0, 14], 5)];
  const walk = (crew: number, seed = 7) => {
    const g = game(play, setup, {}, crew, seed), p = g.s.players[0];
    g.runtime.act({ person: 'ana', mode: 'carry', player: 0 });
    assert.equal(p.carrying, 'ana');
    let hurtBy = 0, was = p.health;
    const log = run(g, 900, { 0: () => { if (p.health < was) hurtBy += was - p.health; was = p.health = 100; return p.carrying ? { moveY: 1 } : { buttons: g.s.time % 10 < 2 ? B.use : 0 }; }, 1: (h) => {
      const q = h.s.players[1], ring = slots(h, 'pack').map((i) => [h.s.army.view.x[i] - q.position[0], h.s.army.view.z[i] - q.position[2]]).sort((a, b) => Math.hypot(...(a as [number, number])) - Math.hypot(...(b as [number, number])));
      q.health = 100;
      q.position = [p.position[0] + 1.4, 0, p.position[2] + 0.8];
      const [x, z] = ring[Math.floor(h.s.time / 20) % Math.max(1, Math.min(2, ring.length))] ?? [0, -1];
      return { yaw: Math.atan2(-x, -z), buttons: B.aim };
    } }, () => g.runtime.big !== 'play');
    return { g, log, hurtBy };
  };
  const alone = walk(1);
  assert.equal(alone.g.runtime.big, 'after', 'he gets her there');
  assert.ok(said(alone.log, 'dares') >= 2 && said(alone.log, 'blow') >= 1, `dares ${said(alone.log, 'dares')}, blows ${said(alone.log, 'blow')}`);
  // One evening has two or three blows, so one alone says little. Three of them do.
  let blows = 0, withFriend = 0;
  for (const seed of [6, 7, 8]) {
    const two = walk(2, seed);
    assert.equal(two.g.runtime.big, 'after');
    blows += said((seed === 7 ? alone : walk(1, seed)).log, 'blow');
    withFriend += said(two.log, 'blow');
  }
  assert.ok(withFriend < blows, `fewer with a friend beside him: ${withFriend} and ${blows}`);
});

test('somebody who never plays along does not hold up the others for ever', () => {
  const g = game({ kind: 'hold', door: 'door', seconds: 6 }, [], { course: doorway });
  let again = 0;
  run(g, 1800, {}, () => { again = Math.max(again, g.s.acts.retries); return g.runtime.big !== 'play'; });
  assert.equal(g.runtime.big, 'after');
  assert.equal(again, 2, 'he had two more tries');
});

test('without a step for it, a lost play begins its own step again, and mistakes are named at load', () => {
  const g = game({ kind: 'hide', group: 'seekers', place: 'field', path: [[1, 0, -3]] }, [group('seekers', [4, 0, -14], 1)]);
  run(g, 50);
  run(g, 1, { 0: { buttons: B.fire } });
  run(g, 4);
  assert.equal(g.runtime.big, 'play');
  assert.ok(g.s.acts.big!.play!.t < 8 && g.s.players[0].health > 0, 'from the beginning');
  assert.throws(() => game({ kind: 'hold', door: 'door', seconds: 5 }, []), /no piece with a hinge/);
  assert.throws(() => game({ kind: 'chase', group: 'x', to: 'nowhere' }, []), /no such area: nowhere/);
});
