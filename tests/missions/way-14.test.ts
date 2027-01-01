import { later } from '../sim/clock.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { slots } from '../../content/missions/10-epiphany/trial.ts';
import { before, chalk, resting } from '../../content/missions/14-office-hours/way.ts';
import { targets } from '../../content/missions/14-office-hours/places.ts';
import { barrel, fired, turned } from '../../content/missions/14-office-hours/works.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { officeHours } from '../../src/client/stage/missions/14.ts';

// The way through "gun" in front of the gun. Everybody is there, the director too, and the players walk with their own keys.
const level = await levelFor('14-office-hours'), M = level().mission;
// He stops half a metre before it. With [-737.6, 81] that was 2.4001 m from a chain that reaches 2.4 m: only the push of a bolt that hit him took him there.
const CREW = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, HOIST: Vec3 = [-737.75, 15.9, 80.85];
const ctx = (g: Game) => g.runtime as unknown as MissionContext;
function start(players = 1, seed = 1) {
  const g = new Game({ seed, mission: '14-office-hours', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: CREW[id] })) }, level());
  g.tick();
  g.runtime.act({ goto: 'gun' });
  g.tick();
  g.s.players.forEach((p, i) => { p.position = [-716 + i * 1.2, g.world.groundHeight(-716 + i * 1.2, 98, 15.5), 98]; p.velocity = [0, 0, 0]; });
  return g;
}
type Wants = { to?: Vec3 | null; buttons?: number; yaw?: number };
const n = (g: Game) => g.s.counters as Record<string, number | undefined>;
/** Everybody does what `plan` says, until it says stop. Collects what happened. */
function play(g: Game, seconds: number, plan: (k: number, at: Vec3) => Wants, until?: () => boolean, after?: () => void) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30 && !until?.(); i++) {
    g.s.players.forEach((p, k) => {
      const w = plan(k, p.position), dx = (w.to?.[0] ?? p.position[0]) - p.position[0], dz = (w.to?.[2] ?? p.position[2]) - p.position[2], d = Math.hypot(dx, dz), go = d > 0.5;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: go ? (d < 2.5 ? 0.5 : 1) : 0, yaw: go ? Math.atan2(-dx, -dz) : (w.yaw ?? 0), pitch: 0, weaponSlot: 0, buttons: (d > 5 ? Button.sprint : 0) | (w.buttons ?? 0) });
    });
    events.push(...g.tick().events);
    after?.();
  }
  return events;
}
const cues = (e: SimEvent[]) => e.flatMap((x) => (x.type === 'mission' && x.phase.startsWith('way/') ? [x.phase.slice(4)] : []));
const harm = (e: SimEvent[], player = 0) => e.reduce((s, x) => s + (x.type === 'playerHurt' && x.player === player ? x.amount : 0), 0);
const shots = (e: SimEvent[]) => e.filter((x) => x.type === 'shot').length;
/** Runs to the chain and starts it. */
const chain = (g: Game, after?: () => void) => {
  const e = play(g, 12, (k, at) => ({ to: k ? null : HOIST, buttons: !k && Math.hypot(at[0] - HOIST[0], at[2] - HOIST[2]) < 1.6 ? Button.use : 0 }), () => n(g)['gun/first'] !== undefined, after);
  assert.ok(n(g)['gun/first'] !== undefined, 'the chain runs');
  return e;
};
const line = (g: Game, r = 13) => before(turned(ctx(g)) + 0.4, r);
/** Six metres to the right of the barrel's line. */
const aside = (g: Game, at: Vec3): Vec3 => { const y = barrel(turned(ctx(g))); return [at[0] + Math.cos(y) * 6, at[1], at[2] - Math.sin(y) * 6]; };
const awake = (g: Game) => { const a = g.s.army, v = a.view; let m = 0; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.hypot(v.x[i] + 734, v.z[i] - 76) < 45) m++; return m; };
const watching = (g: Game) => Object.keys(n(g)).filter((k) => k.startsWith('way/man/')).length;
const lit = (g: Game) => n(g)['gun/lit'] !== undefined;
const real = (g: Game) => lit(g) || (n(g)['way/dud'] !== undefined && n(g)['way/arm'] !== undefined);
const over = (g: Game) => () => g.s.objective?.id !== 'gun';

// Until 25 December this said "less than 25 lost with each seed" for somebody who ran on aside for eight seconds, 25 m into the men coming up
// from the street: whether one of those hit him was chance. What the act promises is this: nothing happens to him before the shot, the gun
// does not hit whoever steps aside, and then they run. Six seeds together may cost him what one bolt from far away does (34) and no more.
test('along before the muzzle: they stop, the match goes out, it is lit again, and they hit their own camp', () => {
  let after = 0, beside = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const g = start(1, seed), e = chain(g), a = g.s.army;
    let least = Infinity, there: Vec3 | undefined;
    // Six metres aside, and there he stands.
    const plan = (_: number, at: Vec3) => { if (!real(g)) there = undefined; else there ??= aside(g, at); return { to: there ?? line(g) }; };
    // What was loosed at him before they stop still arrives: a bolt from nine metres off, a quarter of a second later (seed 1, 31 December).
    e.push(...play(g, 0.5, plan));
    const shown = play(g, 60, plan, () => fired(ctx(g)), () => { if (n(g)['way/came'] !== undefined && !lit(g)) least = Math.min(least, watching(g)); });
    e.push(...shown);
    // On the way to the chain they still fight him. From half a second after it nobody does.
    assert.equal(harm(shown), 0, `hit before the shot with seed ${seed}`);
    // Whoever has something to do beside the gun, and is there when it goes off.
    const crew = ['life/flag', 'life/stamp'].flatMap((x) => slots(ctx(g), x)).filter((i) => a.hp[i] > 0 && Math.hypot(a.view.x[i] + 734, a.view.z[i] - 80) < 24);
    beside += crew.length;
    const late = play(g, 20, plan, over(g), () => {
      if (g.s.time - n(g)['gun/fired']! > 75) for (const i of crew) assert.ok(!(a.hp[i] > 0) || a.view.pose[i], `seed ${seed}: #${a.view.id[i]} beside the gun fights ${((g.s.time - n(g)['gun/fired']!) / 30).toFixed(1)} s after the shot`);
    });
    e.push(...late);
    after += harm(late);
    assert.equal(g.s.objective?.id, 'learned');
    assert.deepEqual(cues(e), ['hush', 'on', 'arm', 'dud', 'arm', 'lights', 'off']);
    assert.equal(targets[n(g)['gun/at']!].id, 'camp');
    assert.equal(resting(turned(ctx(g))), 1, 'the barrel still points at it');
    assert.equal(shots(e), 0);
    // Until the fuse burns. Then they run, and whoever the barrel has passed over has run before.
    assert.ok(least > 1, `somebody has to watch, seed ${seed}: ${least}`);
    assert.equal(watching(g), 0);
  }
  assert.ok(beside > 5, 'somebody has to be beside the gun');
  assert.ok(after <= 34, `${after} lost after the shot with six seeds`);
});
test('jumping aside for the match that goes out costs nothing, if one is back in time', () => {
  const g = start(), e = chain(g);
  e.push(...play(g, 60, (_, at) => ({ to: n(g)['way/arm'] !== undefined || lit(g) ? aside(g, at) : line(g) }), over(g)));
  assert.ok(g.s.objective?.id === 'learned' && n(g)['way/lights'] !== undefined);
  assert.equal(cues(e).filter((x) => x === 'off').length, 1);
});
test('who does not step aside is hit, and lives if he was well', () => {
  const g = start(), e = chain(g);
  e.push(...play(g, 60, () => ({ to: line(g) }), () => fired(ctx(g)) && n(g)['way/ball']! < g.s.time - 2));
  assert.ok(harm(e) >= 75 && g.s.players[0].health > 0, String(harm(e)));
});
test('nobody comes: they wait seven seconds, and then they remember what they are there for', () => {
  const g = start();
  chain(g);
  play(g, 4, () => ({}));
  assert.ok(n(g)['way/on'] !== undefined && awake(g) === 0 && watching(g) > 0);
  assert.equal(n(g)['way/came'], undefined);
  play(g, 4, () => ({}));
  assert.ok(n(g)['way/on'] === undefined && awake(g) > 0);
});
test('whoever walks out of the line has two seconds, and whoever comes back is watched again', () => {
  const g = start();
  chain(g);
  play(g, 6, () => ({ to: line(g) }));
  assert.ok(n(g)['way/came'] !== undefined && awake(g) === 0);
  const away: Vec3 = [-722, 15, 58];
  play(g, 6, () => ({ to: away }));
  assert.ok(n(g)['way/on'] === undefined && awake(g) > 0);
  g.s.players[0].health = 100;
  play(g, 8, () => ({ to: line(g) }), () => n(g)['way/on'] !== undefined);
  assert.ok(n(g)['way/on'] !== undefined);
});
test('a shot ends it at once, and nobody falls for it again for five seconds', () => {
  const g = start();
  chain(g);
  play(g, 6, () => ({ to: line(g) }));
  assert.equal(awake(g), 0);
  const e = play(g, 3, () => ({ to: null, buttons: g.s.time % 8 < 4 ? Button.fire : 0 }), () => n(g)['way/on'] === undefined);
  assert.ok(shots(e) > 0 && n(g)['way/on'] === undefined && watching(g) === 0 && awake(g) > 0);
  play(g, 4, () => ({ to: line(g) }), undefined, () => assert.equal(n(g)['way/on'], undefined));
});
test('without the master there is nothing to see, and the gun is as it was: she lights it after the full turn', () => {
  const g = start();
  const [m] = slots(ctx(g), 'way/master');
  g.runtime.retire(g.s.army.view.id[m]);
  chain(g);
  const e = play(g, 90, () => { g.s.players[0].health = 100; return { to: line(g) }; }, () => {
    if (g.runtime.prop('hoist')?.active) g.runtime.act({ setProp: 'hoist', active: false });
    return over(g)();
  });
  assert.deepEqual(cues(e), []);
  assert.ok(n(g)['gun/round'] !== undefined && targets[n(g)['gun/at']!].id === 'watch');
});
test('somebody has stopped the chain: they want to see it, so they start it again themselves', () => {
  const g = start();
  chain(g);
  play(g, 5, () => ({ to: line(g) }));
  n(g)['gun/runs'] = 0;
  g.runtime.act({ setProp: 'hoist', active: true });
  const t = turned(ctx(g));
  play(g, 4, () => ({ to: line(g) }));
  assert.ok(n(g)['gun/runs'] === 1 && turned(ctx(g)) > t);
});
test('whoever comes late has the tower behind him', () => {
  const g = start(), far: Vec3 = [-752, 16.6, 68];
  chain(g);
  play(g, 60, () => { g.s.players[0].health = 100; if (g.runtime.prop('hoist')?.active) g.runtime.act({ setProp: 'hoist', active: false }); return { to: far }; }, () => turned(ctx(g)) > 22);
  play(g, 60, (_, at) => { g.s.players[0].health = 100; return { to: real(g) ? aside(g, at) : line(g) }; }, over(g));
  assert.ok(n(g)['way/lights'] !== undefined);
  assert.equal(targets[n(g)['gun/at']!].id, 'watch');
});
test('with the wedge out it rests on the wagons, and he takes two matches for it there', () => {
  const g = start();
  play(g, 0.2, () => ({}));
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'life/wedge'));
  const e = play(g, 60, (_, at) => ({ to: real(g) ? aside(g, at) : line(g) }), () => lit(g));
  // Nobody has touched the chain, so no wave has been called either.
  assert.ok(n(g)['way/lights'] !== undefined && n(g)['gun/first'] === undefined && shots(e) === 0);
  play(g, 5, (_, at) => ({ to: aside(g, at) }), () => fired(ctx(g)));
  assert.equal(targets[n(g)['gun/at']!].id, 'wagons');
});
test('a red flag goes before it: they lie down, and the master too. Afterwards he is there again', () => {
  const g = start();
  chain(g);
  play(g, 1.5, () => ({ to: line(g) }));
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'life/flag'));
  play(g, 3, () => ({ to: line(g) }));
  const a = g.s.army, [m] = slots(ctx(g), 'way/master');
  assert.equal(ANIMS[a.view.anim[m]], 'cower');
  assert.equal(awake(g), 0);
  play(g, 26, () => { g.s.players[0].health = 100; return { to: line(g) }; }, () => fired(ctx(g)));
  assert.ok(a.hp[m] > 0 && a.view.pose[m] > 0);
});

test('four: one goes before the muzzle, and nobody touches the other three. One of them may light it', () => {
  const g = start(4), e = chain(g), post: Vec3[] = [HOIST, [-741, 16, 82], [-729, 15.5, 66], [-741.5, 16, 77]], hp = () => g.s.players.map((p) => p.health);
  e.push(...play(g, later(6), (k) => ({ to: k ? post[k] : line(g) })));
  assert.ok(n(g)['way/came'] !== undefined && awake(g) === 0);
  const was = hp();
  e.push(...play(g, 11, (k) => ({ to: k ? post[k] : line(g) })));
  assert.deepEqual(hp(), was);
  // Somebody who has just come up from the street needs a moment to see why they all stand still.
  for (let i = 0; i < 6 && awake(g); i++) e.push(...play(g, 0.5, (k) => ({ to: k ? post[k] : line(g) })));
  assert.ok(awake(g) === 0 && watching(g) > 3);
  // The fuse is hot since the wagons. The first of them stands in the line, and it is not the master who lights it: nobody is hit.
  g.runtime.activate(g.mission.props!.findIndex((p) => p.id === 'fuse'));
  const shot = play(g, 3, (k) => ({ to: k ? post[k] : line(g) }), () => fired(ctx(g)));
  assert.ok(fired(ctx(g)) && n(g)['way/lights'] === undefined && harm(shot) === 0);
});
test('four: they take turns before the muzzle, and it goes on', () => {
  const g = start(4), e = chain(g);
  e.push(...play(g, 60, (k, at) => (real(g) ? { to: aside(g, at) } : { to: line(g, 11 + 1.6 * k) }), over(g)));
  assert.ok(n(g)['way/lights'] !== undefined && g.s.players.every((p) => p.health > 0));
  assert.equal(shots(e), 0);
});

test('saved in the middle and taken up again it goes on the same to the shot', () => {
  for (const when of [3, 11, 17]) {
    const g = start();
    chain(g);
    const plan = (_: number, at: Vec3) => ({ to: real(g) ? aside(g, at) : line(g) });
    play(g, when, plan);
    const save = structuredClone(g.save()), look = () => { const v = g.s.army.view; return JSON.stringify([turned(ctx(g)), g.s.objective?.id, [...v.x.slice(0, v.count)], [...v.pose.slice(0, v.count)], g.s.players[0].position, g.s.told.map((t) => t.id).sort(), Object.entries(n(g)).filter(([k]) => k.startsWith('way')).sort()]); };
    play(g, 14, plan);
    const once = look();
    g.restore(save);
    play(g, 14, plan);
    assert.equal(look(), once, `saved after ${when} s`);
  }
});

const mine = (g: Game, t: Timeline, events: SimEvent[], shot = structuredClone(g.tick().snapshot)) => {
  const f = t.read(M, shot, events);
  officeHours(f);
  const notes = f.notes.filter((x) => x.key.startsWith('way/'));
  for (const x of notes) assert.ok([...x.position, x.yaw, x.pitch ?? 0, x.roll ?? 0, x.size ?? 1].every(Number.isFinite), x.key);
  assert.equal(new Set(notes.map((x) => x.key)).size, notes.length, 'one key twice');
  return notes;
};
test('a late joiner sees the same chalk and the same match, all the way', () => {
  const g = start(), all = new Timeline(), seen = new Set<string>();
  let heard: SimEvent[] = [];
  const look = () => {
    heard.push(...g.events);
    if (g.s.time % 15) return;
    const shot = structuredClone(g.tick().snapshot);
    const old = mine(g, all, [...heard, ...g.events], shot), late = mine(g, new Timeline(), [], shot);
    heard = [];
    assert.ok(old.length > 20, JSON.stringify({ tick: shot.tick, act: shot.objective?.id, at: shot.players[0].position, keys: old.length }));
    assert.deepEqual(late, old, String(g.s.time));
    for (const x of old) seen.add(x.key.replace(/\d+$/, ''));
  };
  // A press belongs to one interaction. Press at the hoist, as in the
  // other runs, and prove it started before walking the chalk line.
  chain(g, look);
  play(g, 60, (_, at) => ({ to: real(g) ? aside(g, at) : line(g) }), over(g), look);
  for (const key of ['way/chalk', 'way/match', 'way/puff']) assert.ok(seen.has(key), key);
});
test('the chalk lies on the grass, and the whole way is free and in sight of the gun', () => {
  const g = start(), w = g.world;
  for (let t = 0; t <= 32; t += 0.5) {
    const [x, y, z] = chalk(t);
    assert.ok(Math.abs(w.groundHeight(x, z, y + 0.6) - y) < 0.06, `${t}: ${w.groundHeight(x, z, y + 0.6)} and not ${y}`);
    for (const r of [11, 13, 16]) { const [X, , Z] = before(t, r), h = w.groundHeight(X, Z, 16.8); assert.ok(!w.blocked(X, h + 0.4, Z, 0.35, 1.2), `something stands at ${X} ${Z}`); }
  }
  assert.deepEqual([0, 9, 13.5, 21, 27, 33].map(resting), [-1, 0, -1, 1, -1, 2]);
});

test('the chalk stays between the muzzle and the tree as the barrel turns past the wagons', () => {
  for (let k = 13 * 30; k <= 21 * 30; k++) {
    const [x, , z] = chalk(k / 30);
    assert.ok(Math.hypot(x + 729.976, z - 88.234) > 0.27 + 0.35 + 0.2, 'trunk clearance at tick ' + k);
  }
});
