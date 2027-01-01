import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { insight } from '../../tools/lab/contact.ts';
import { Lens, project } from '../../tools/lab/view.ts';
import { toWorld } from '../../src/shared/course.ts';
import { guideOf } from '../../src/lab/adapter.ts';
import { big, LANDED } from '../../content/missions/16-first-day/breach.ts';
import { beside, blows, blowsOf } from '../../src/shared/blow.ts';
import { GROUNDS, MAIN, PARTS } from '../../content/missions/16-first-day/wall.ts';
import { heroId } from '../../src/shared/city-load.ts';
import { areas, bays, CREST, HANDS, THEIRS } from '../../content/missions/16-first-day/places.ts';
import { firstDay as score } from '../../src/client/stage/missions/16-first-day.ts';
import { common } from '../../src/client/stage/common.ts';
import { floor } from '../../src/client/stage/missions/16-crowd.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { FRIENDS, HEAP, runs, stands, WAYS } from '../../content/missions/16-first-day/friends.ts';
import { anim } from '../../src/sim/state.ts';
import { LOOSE } from '../../src/sim/rest.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// The big moment of the last mission, on its real ground.
const built = { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' };
const level = built.skip ? undefined! : await levelFor('16-first-day');
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;

// Beyond the edge, as somebody looks who wants up there.
const FOOT = [CREST.west + 4, CREST.top, HANDS[0]];
/** Up on the wall, looking out. `play` puts him somewhere, or leaves him to the game. */
function breach(seconds: number, until = 'over', each?: (g: Game) => void, after?: (g: Game, out: ReturnType<Game['tick']>) => void, plays = true) {
  const g = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), events: SimEvent[] = [];
  startAt(g, 'breach');
  g.s.players[0].position = [-318.3, -4.3, 46.4];
  const v = g.world.course!;
  for (let t = 0; t < seconds * 30 && g.s.objective?.id === 'breach' && (g.s.acts.big?.step ?? -1) < big.steps.findIndex((s) => s.id === until) + (until === 'over' ? 99 : 0); t++) {
    const p = g.s.players[0], at = v.state.gaze?.at ?? [-280, -8, 40];
    if (plays) p.health = Math.max(p.health, 60);
    // In the crush and at the foot of the heap he pushes on by himself: nobody carries him there any more.
    const on = plays && ['crush', 'hand'].includes(big.steps[g.s.acts.big?.step ?? -1]?.id), to = on ? FOOT : at;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: on ? 1 : 0, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    each?.(g);
    const out = g.tick();
    events.push(...out.events);
    after?.(g, out);
  }
  return { g, events };
}
const steps = (events: SimEvent[]) => events.filter((e) => e.type === 'mission' && e.phase.startsWith('big/')).map((e) => (e as { phase: string }).phase.slice(4));
// It asked the same of somebody who does nothing at all. That demanded that he is brought: now he pushes through the crush on his own feet.
test('the breach goes through all its steps for somebody who only pushes on through the crush', built, () => {
  const { g, events } = breach(170);
  assert.deepEqual(steps(events), [...big.steps.map((s) => s.id), 'over']);
  assert.equal(g.s.objective?.id, 'quad');
  // It asked for a `swept` stunt, a line he was drawn along. Now it asks for the push, and that nothing draws him.
  assert.ok(events.some((e) => e.type === 'body' && e.player && e.what === 'fall' && e.cause === 'floor'), 'the blast throws him off the wall');
  assert.ok(!events.some((e) => e.type === 'stunt' && e.kind === 'swept'), 'and nobody is drawn along a line');
  assert.ok(events.some((e) => e.type === 'stunt' && e.kind === 'held'), 'somebody has him by the collar');
  assert.equal(heard(events, 'tower0/falls'), 1);
  assert.equal(g.s.counters['breach/felled0'], undefined, 'a player who stayed at the edge was also thrown');
});
test('the wall is the real one, and it breaks before his eyes: nobody is set down somewhere else, and no picture goes black', built, () => {
  const jumps: string[] = [], black: string[] = [], at = new Map<string, number>(); let was: Vec3 | undefined, standing = -1, thrown = -1;
  const { g } = breach(170, 'over', undefined, (q, out) => {
    const p = q.s.players[0], step = big.steps[q.s.acts.big?.step ?? -1]?.id ?? '-';
    for (const e of out.events) {
      if (e.type === 'brought' || e.type === 'moved') black.push(`${e.type} in ${step}`);
      if (e.type === 'mission') at.set(e.phase, q.s.time);
      if (thrown < 0 && e.type === 'body' && e.player && e.what === 'fall' && e.cause === 'floor') thrown = q.s.time;
    }
    if (was && Math.hypot(...p.position.map((v, i) => v - was![i])) > 0.6) jumps.push(`${step} ${was} to ${p.position}`);
    was = [...p.position];
    const course = q.world.course!; if (at.has('wall/goes') && standing < 0 && PARTS.every((id) => course.begun(course.piece(id), q.s.time) && course.taken[course.piece(id)].length)) standing = q.s.time;
  });
  assert.equal(heroId(g.cityIndex!, 'quad-grounds'), GROUNDS, 'the city counts its buildings anew: set GROUNDS in wall.ts');
  assert.deepEqual(black, []); assert.deepEqual(jumps, []);
  const goes = at.get('wall/goes')!, blown = at.get('wall/blown')!;
  assert.ok(standing - goes <= 13 && Math.abs(thrown - blown) <= 3 && (blown - standing) / 30 > MAIN - 0.15, `goes ${goes}, moves ${standing}, blown ${blown}, thrown ${thrown}`);
});
test('the blast is local and never fetches a player who left the wall', built, () => {
  for (const [x, z, thrown] of [[-346, 45, false], [-322, 43, true], [-309, 43, true], [-301, 41, false]] as const) {
    let before: Vec3 | undefined, rise = 0, fell = -1;
    const { g, events } = breach(60, 'meet', (q) => {
      if (big.steps[q.s.acts.big?.step ?? -1]?.id !== 'light' || q.s.counters['breach/set']) return;
      q.s.counters['breach/set'] = 1;
      const p = q.s.players[0];
      p.position = [x, q.world.groundHeight(x, z, -5), z];
      p.velocity = [0, 0, 0];
    }, (q, out) => {
      const p = q.s.players[0];
      if (fell < 0 && q.s.counters['breach/set'] && out.events.some((e) => e.type === 'body' && e.player && e.what === 'fall')) fell = q.s.time;
      if (q.s.counters['breach/blown'] === q.s.time) before = [...p.position];
      if (before && q.s.time - q.s.counters['breach/blown'] < 60) rise = Math.max(rise, p.position[1] - before[1]);
    });
    assert.ok(before && rise < 2.8, 'the wall fell without launching the player in the air');
    // His body, not a counter: a blast that throws nobody passed here.
    const blown = g.s.counters['breach/blown'];
    assert.equal(fell >= 0 && Math.abs(fell - blown) < 6, thrown, `at ${x} he falls at ${fell}, the powder goes at ${blown}`);
    assert.ok(!events.some((e) => e.type === 'brought' || e.type === 'moved' || (e.type === 'stunt' && e.kind === 'swept')));
    assert.ok(Math.hypot(g.s.players[0].position[0] - x, g.s.players[0].position[2] - z) < 8);
    if (x === -346) {
      const p = g.s.players[0], gets = (way: number[][]) => {
        let k = 0;
        for (let t = 0; t < 10 * 30 && k < way.length; t++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - way[k][0], p.position[2] - way[k][1]), pitch: 0, weaponSlot: 0, buttons: t % 20 ? 0 : Button.jump }); g.tick(); if (Math.hypot(p.position[0] - way[k][0], p.position[2] - way[k][1]) < 0.7) k++; }
        assert.equal(k, way.length, `he is still at ${p.position}`);
      };
      p.position = [-322, g.world.groundHeight(-322, 47.4, -6.5), 47.4]; p.velocity = [0, 0, 0];
      gets([[-318.3, 48.4], [-318.2, 45.5], [-318.3, 44]]);
    }
  }
});
test('one can stop the man with the light, and not the light', built, () => {
  const plain = breach(60, 'goes').g.s.time;
  const { g, events } = breach(60, 'goes', (q) => { if (q.s.time % 60 === 0) { const i = q.s.army.view.id.indexOf(q.s.counters['breach/has']); if (i >= 0 && q.s.army.hp[i] > 0) wound(q, i, 999, [0, 0, 0], 'bullet'); } });
  assert.ok(heard(events, 'light/falls') >= 3, 'the next one picks it up');
  assert.ok(g.s.time > plain + 60 && heard(events, 'wall/goes') === 1, `${plain} ${g.s.time}`);
});
// It asked that the crowd carries him to the gap though he only stands there: the tow itself. Now whoever pushes gets there, against shoves, and whoever stands is brought nowhere and goes down.
test('through the crush one gets on his own feet, against their shoves; whoever only stands there is carried nowhere and goes down', built, () => {
  let ticks = 0, towed = 0;
  const crush = big.steps.findIndex((s) => s.id === 'crush'), { g, events } = breach(130, 'hold', undefined, (q) => { if ((q.s.acts.big?.step ?? -1) === crush) { ticks++; if (q.s.players[0].swept) towed++; } });
  assert.ok(g.s.players[0].position[0] > CREST.west - 1, String(g.s.players[0].position));
  assert.ok(events.filter((e) => e.type === 'body' && e.player && e.what === 'stagger' && e.cause === 'body').length >= 3, 'nobody shoves him');
  assert.ok(ticks > 6 * 30 && ticks < 16 * 30, `${ticks} ticks in the crush`); assert.equal(towed, 0);
  let from: number | undefined, east = -999, lies = 0;
  breach(75, 'hand', undefined, (q, out) => { if ((q.s.acts.big?.step ?? -1) !== crush || lies) return; const x = q.s.players[0].position[0]; from ??= x; east = Math.max(east, x); if (out.events.some((e) => e.type === 'playerDowned')) lies = 1; }, false);
  assert.ok(from !== undefined && east - from < 1, `he was brought ${(east - from!).toFixed(1)} m`); assert.equal(lies, 1, 'he goes down');
});

test('whoever backs away in the crush and shoots has shields at his back after three seconds and gets no further, nobody in mail runs faster than 4 m/s, and after eleven the crowd goes on past him; with four nobody is left behind it', built, () => {
  for (const players of [1, 4]) {
    const g = new Game({ seed: 2, mission: '16-first-day', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: 'raghav' as const })) }, level()), v = g.s.army.view, crush = big.steps.findIndex((s) => s.id === 'crush');
    startAt(g, 'breach'); const p = g.s.players[players - 1]; let from = -1, best = -999, at3 = 0, most = 0, shut = 0, left = 0, longest = 0, moved = 0, runs = 0; const stood = new Map<number, [number, number]>();
    for (let t = 0; t < 100 * 30 && (g.s.acts.big?.step ?? -1) <= crush; t++) {
      const on = (g.s.acts.big?.step ?? -1) === crush; if (on && from < 0) from = t; const k = t - from;
      for (const q of g.s.players) { const away = on && q === p; g.input(q.id, { seq: g.s.time + 1, moveX: 0, moveY: !on ? 0 : away ? -1 : 1, yaw: on ? Math.atan2(q.position[0] - FOOT[0], q.position[2] - HANDS[q.id]) : -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: away && t % 8 < 4 ? Button.fire : 0 }); }
      const was = p.position[0]; g.tick(); if (!on) continue;
      const [x, , z] = p.position, men = Array.from({ length: v.count }, (_, i) => i).filter((i) => g.s.army.hp[i] > 0 && !v.engine[i]).map((i) => [v.x[i] - x, v.z[i] - z]);
      // Count half-second runs. A body thrown by a hit has an impulse
      // of its own. Start measuring again once he is on his feet.
      for (let i = 0; i < v.count; i++) {
        const a = g.s.army, id = v.id[i];
        if (a.groups[a.group[i]] !== 'press' || !(a.hp[i] > 0)) continue;
        if (a.thrown[i]) { stood.delete(id); continue; }
        if (k % 15) continue;
        const was = stood.get(id);
        if (was) runs = Math.max(runs, Math.hypot(v.x[i] - was[0], v.z[i] - was[1]) * 2);
        stood.set(id, [v.x[i], v.z[i]]);
      }
      best = Math.max(best, x); moved = Math.max(moved, Math.abs(x - was) * 30); if (k === 105) at3 = best - x; if (k > 105 && k < 330) { most = Math.max(most, best - x - at3); if (men.filter(([a, b]) => a < -0.2 && Math.hypot(a, b) < 1.5).length) shut++; }
      const alone = players > 1 && g.s.players.every((q) => q === p || Math.hypot(q.position[0] - x, q.position[2] - z) > 4) && men.filter(([a, b]) => a > 0 && a < 3 && Math.abs(b) < 1.3).length > 1; left = alone ? left + 1 : 0; longest = Math.max(longest, left);
    }
    const ticks = g.s.time - (g.s.counters['breach/pushes'] ?? 0), closed = ((g.s.counters['breach/shut' + p.id] ?? 1e6) - (g.s.counters['breach/pushes'] ?? 0)) / 30, all = `${players} players: ${JSON.stringify({ at3, most, shut, longest, moved, ticks, closed, runs })}`;
    assert.ok(ticks < 14.5 * 30 && longest < 150 && moved < 6, all);
    assert.ok(closed < 3.5 && runs > 0 && runs < 4.4, all); if (players === 1) assert.ok(at3 < 3 && most < 2 && shut > 168, all);
  }
});
test('whoever falls from a ladder comes down on those below, who go over, and nobody dead hangs in the air', built, () => {
  const g = new Game({ seed: 1, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), a = g.s.army, v = a.view, p = g.s.players[0], home: Vec3 = [...p.position], fell = new Set<number>(); let hit = 0, over = 0, last = 0;
  for (let t = 0; t < 90 * 30 && hit < 3; t++) {
    p.position = [...home]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 });
    if (t - last > 45) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.anim[i] === anim.climb && v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] - 1) > 2) { wound(g, i, 30, [1, 0, 0], 'bullet'); last = t; break; }
    g.tick();
    for (let i = 0; i < v.count; i++) if (!(a.hp[i] > 0) && a.aboard[i] === LOOSE && a.vy[i] < -3) {
      fell.add(v.id[i]);
      for (let j = 0; j < v.count; j++) if (a.hp[j] > 0 && !a.boss[j] && Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) < 0.5 && v.y[i] - v.y[j] > 0.2 && v.y[i] - v.y[j] < 1.6) { hit++; if (a.thrown[j]) over++; }
    }
  }
  assert.ok(hit >= 3, `came down on ${hit}`); assert.ok(over >= hit - 1, `${over} of ${hit} go over`);
  for (let t = 0; t < 60; t++) g.tick();
  for (const id of fell) { const i = v.id.indexOf(id); if (i >= 0 && !(a.hp[i] > 0)) assert.ok(v.y[i] - g.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.3) < 0.3, `${id} hangs in the air`); }
});
test('the two ladders beside the gate can still be reached when everything has burned', built, () => {
  const g = new Game({ seed: 1, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0];
  g.s.counters.lamps = g.s.time;
  for (let t = 0; t < 75 * 30; t++) { p.position = [-343, -3.7, 45]; p.health = 100; g.tick(); }
  for (const id of ['ladder2', 'ladder3']) {
    const [x, y, z] = g.s.props.find((q) => q.id === id)!.position, floor = g.world.groundHeight(x - 0.7, z, y + 0.5);
    assert.ok(Math.abs(floor - y) < 0.3, `${id}: ${floor} under ${y}`);
  }
});

test('whoever goes down at the foot of the heap is not stood up without health', built, () => {
  const hold = big.steps.findIndex((s) => s.id === 'hold');
  let lies = 0, stood = 0;
  // A second and a half on his back, half as long as it takes until somebody pulls him up properly.
  breach(120, 'turns', (g) => {
    if (g.s.acts.big?.step !== hold || lies >= 48) return;
    const p = g.s.players[0];
    if (lies++ && p.stance === 'stand') stood++;
    p.position = [CREST.west - 0.5, CREST.top - 1.4, CREST.at[2]]; p.health = 0; p.stance = 'downed';
  });
  assert.equal(lies, 48, 'he lay there');
  assert.equal(stood, 0, 'on his feet and dead: nobody can help him then');
});

// When the tower groans they get up and look at it: who knelt on while it came down was a statue (law 7 of reports/handoff/STUNTS.md).
test('while they hold the heap everybody on it is down, and everybody behind it has work and ground under his feet', built, () => {
  const seen = new Set<string>(), hold = big.steps.findIndex((s) => s.id === 'hold'), line = new Timeline();
  let frames = 0, armed = 0;
  const { g } = breach(130, 'turns', undefined, (q, out) => {
    const f = line.read(q.mission, out.snapshot, out.events);
    if (q.s.acts.big?.step !== hold || q.s.time % 10) return;
    score(f);
    for (const n of f.notes) {
      if (n.key.startsWith('friend/') && q.s.time - q.s.counters['breach/hold'] > 200) { armed++; assert.ok(!['wait', 'run'].includes(n.pose!) || ['breach/rush1', 'breach/rush2', 'breach/breath', 'breach/tower'].some((k) => q.s.counters[k] !== undefined && q.s.time - q.s.counters[k] < 120), `${n.key} ${n.pose}`); }
      if (!n.key.startsWith('ours/')) continue;
      const [x, , z] = n.position, y = q.world.groundHeight(x, z, n.position[1] + 0.9);
      assert.ok(n.pose !== 'wait' && Math.abs(y - n.position[1]) < 0.95, `${n.key} ${n.pose} ${n.position} on ${y}`);
      assert.ok(!q.world.blocked(x, y + 0.35, z, 0.2, 1.2), `${n.key} stands in something at ${n.position}`);
      seen.add(n.pose!);
    }
    frames++;
  });
  assert.ok(frames > 20 && armed > 100 && ['push', 'carry', 'tend', 'run'].every((p) => seen.has(p)), `${frames} ${armed} ${[...seen]}`);
  for (const f of FRIENDS) { const [x, y, z] = stands(f, HEAP); assert.ok(Math.abs(g.world.groundHeight(x, z, y + 0.5) - y) < 0.25, f.id); }
});

// Nobody did anything in it, and was carried to the heap. Now everybody pushes on through the crush, as in all the others, and does nothing once he is up there.
test('the hold: they run out of the dark into the light and are met on the heap, a breath, more of them, and then the tower: 20 to 28 seconds and never a dead one', built, () => {
  for (const players of [1, 4]) {
    const g = new Game({ seed: 2, mission: '16-first-day', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: 'raghav' as const })) }, level());
    startAt(g, 'breach');
    const hold = big.steps.findIndex((s) => s.id === 'hold'), v = g.s.army.view, met = [0, 0], came = [0, 0], c = g.s.counters; let far = 0, empty = 0, dead = 0, downs = 0, behind = 0, looks = 0, ran = 0;
    for (let t = 0; t < 130 * 30 && (g.s.acts.big?.step ?? -1) <= hold + 1; t++) {
      for (const p of g.s.players) { const on = ['crush', 'hand'].includes(big.steps[g.s.acts.big?.step ?? -1]?.id), z = HANDS[p.id % HANDS.length]; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: on ? 1 : 0, yaw: on ? Math.atan2(p.position[0] - FOOT[0], p.position[2] - z) : -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 }); }
      g.tick();
      const step = g.s.acts.big?.step ?? -1, k = c['breach/rush2'] !== undefined ? 1 : 0, up = c['breach/tower'] !== undefined; if (step < hold || c['breach/rush1'] === undefined) continue;
      let near = 0, runs = 0;
      for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.engine[i] && v.z[i] > 37 && v.z[i] < 47) {
        if (v.x[i] < -307.5) near++;
        if (c['breach/runs/' + v.id[i]] !== undefined) runs++;
        if (v.x[i] < CREST.west - 1.5) behind++;
        if (step === hold && up && [anim.spot, anim.point].includes(v.anim[i])) looks++;
        if (up && v.anim[i] === anim.flee) ran++;
      }
      if (step === hold && !up) { met[k] = Math.max(met[k], near); came[k] = Math.max(came[k], runs); far++; if (!near && !runs && c['breach/breath'] === undefined) { empty++; dead = Math.max(dead, empty); } else empty = 0; }
      if (g.s.players.some((p) => p.stance === 'downed')) downs++;
    }
    const all = `${players} players: ${JSON.stringify({ met, came, seconds: far / 30, dead, downs, behind, looks, ran })}`;
    assert.ok(far / 30 > 16 && far / 30 < 26, all);
    assert.ok(came[0] >= 12 && came[1] > came[0] && met[0] >= 8 && met[1] > met[0], all);
    assert.ok(dead < 45 && behind < 30, all);
    assert.ok(looks > 100 && ran > 100, `they look up while the picture is still on them, and then they run: ${all}`);
  }
});

test('at the gate of the stockade somebody says what holds it, once, and the marker waits for whoever lifts the beam', built, () => {
  const quad = () => { const g = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, 'quad'); return g; };
  const stands = (g: Game, seconds: number, [x, y, z]: Vec3, buttons = 0, check?: () => void) => {
    const events: SimEvent[] = [], p = g.s.players[0];
    for (let t = 0; t < seconds * 30; t++) {
      p.position = [x, g.world.groundHeight(x, z, y + 1), z]; p.velocity = [0, 0, 0]; p.health = 100; p.stance = 'stand';
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons });
      events.push(...g.tick().events);
      check?.();
    }
    return events;
  };
  const said = (events: SimEvent[], what: string) => events.filter((e) => e.type === 'line' && e.id.startsWith(what)).length;
  const g = quad(), at: Vec3 = [areas.bar.center[0] - 1.4, areas.bar.center[1] - 1, areas.bar.center[2]], target = () => g.s.objective!.target;
  // With the siege active the enemy can burn down its own stockade.
  // Check the live marker until that happens, and require two broken
  // panels for a change without a hand on the bar.
  const siege = quad(), base = siege.world.panelBase(THEIRS)!;
  const live = stands(siege, 91, at, 0, () => {
    if (siege.s.counters.stockade === undefined) assert.deepEqual(siege.s.objective!.target, areas.bar.center);
    else if (siege.s.time === siege.s.counters.stockade) {
      assert.ok(bays.filter((_, i) => siege.world.hp[base + i] <= 0).length >= 2);
      assert.deepEqual(siege.s.objective!.target, areas.behind.center);
    }
  });
  assert.equal(said(live, 'Lift the beam off the gate.'), 1);
  assert.equal(said(live, 'We can go round'), 0);
  assert.equal(heard(live, 'stockade/falls'), siege.s.counters.stockade === undefined ? 0 : 1);
  assert.equal(siege.runtime.work('bar'), 0);
  // Exercise the full wait and both parts of the lift separately on
  // an intact gate, without a fire-pot wave interrupting the test.
  g.runtime.act({ director: false });
  const events = stands(g, 80, at);
  assert.equal(said(events, 'Lift the beam off the gate.'), 1);
  assert.equal(said(events, 'We can go round'), 0);
  assert.deepEqual(target(), areas.bar.center);
  stands(g, 11, at);
  assert.deepEqual(target(), areas.bar.center, 'the marker stays on the accessible side after ninety seconds');
  stands(g, 0.4, at, Button.use);
  assert.ok(g.runtime.work('bar') > 0.3 && g.runtime.work('bar') < 1, String(g.runtime.work('bar')));
  assert.deepEqual(target(), areas.bar.center, 'half of it is lifted, and what is lifted stays so');
  stands(g, 0.5, at, Button.use);
  assert.ok(g.s.counters.stockade !== undefined);
  assert.deepEqual(target(), areas.behind.center, 'lead through the opening once the bar comes off');
  assert.ok(said(stands(quad(), 200, [-262, -9.5, 20]), 'We can go round') <= 2);
});
test('along the ridge, from the king\'s ladder to the rope and back, nobody falls through the roof', built, () => {
  const g = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0];
  startAt(g, 'king');
  const go = (to: Vec3, buttons: number, moveY = 1, pitch = 0) => {
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY, yaw: Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), pitch, weaponSlot: 0, buttons });
    g.tick();
  };
  // The hatch takes its panels out of the roof first.
  for (let t = 0; t < 60; t++) go(areas.king.center, 0, 0);
  // Boards two metres to both sides of the way, all along the hole. Only the ladder has its gap.
  const [wx, , wz] = areas.walk.center, open: string[] = [];
  for (let along = -3.5; along <= 5.5; along += 0.5) for (let beside = -2; beside <= 2; beside += 0.5) {
    if (Math.abs(along) < 0.8 && Math.abs(beside) < 1) continue;
    if (g.world.groundHeight(wx + along * Math.cos(0.133) + beside * Math.sin(0.133), wz - along * Math.sin(0.133) + beside * Math.cos(0.133), 24) < 22.5) open.push(`${along}/${beside}`);
  }
  assert.deepEqual(open, []);
  const foot = areas.ladder.center, rope = areas.rope.center, top: Vec3 = [10.4, 23.4, -12.6];
  p.position = [foot[0], 0.05, foot[2] + 1];
  for (let t = 0; t < 12 * 30 && p.position[1] < 23.2; t++) go(foot, 0, 1, 1);
  assert.ok(p.position[1] >= 23.2, 'he is not up');
  for (const [from, to] of [[null, rope], [rope, top], [top, rope]] as const) for (const buttons of [0, Button.sprint]) for (const beside of [-0.4, 0, 0.4]) {
    if (from) {
      p.position = [from[0], 23.4, from[2] + beside];
      p.velocity = [0, 0, 0];
      for (let t = 0; t < 10; t++) go(to, 0, 0);
    }
    const at: Vec3 = [to[0], to[1], to[2] + (from ? beside : 0)];
    let low = 99;
    for (let t = 0; t < 20 * 30 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) > 1.5; t++) {
      go(at, buttons);
      low = Math.min(low, p.position[1]);
    }
    assert.ok(low > 22.5 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) <= 1.5, `${from ? 'to ' + to[0] : 'from the ladder'}, ${beside} beside, ${buttons ? 'running' : 'walking'}: ${p.position.map((v) => v.toFixed(1))}, lowest ${low.toFixed(1)}`);
  }
});
test('everybody who kneels on the hill does it on the ground one sees, and nobody inside a house', built, () => {
  const g = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), a = g.s.army, v = a.view, w = g.world;
  startAt(g, 'hill');
  for (let t = 0; t < 30; t++) {
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
  }
  const men = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'hill');
  assert.ok(men.length > 1200, String(men.length));
  const wrong = men.filter((i) => {
    const floor = w.groundHeight(v.x[i], v.z[i], v.y[i] + 2.6);
    return Math.abs(floor - v.y[i]) > 0.05 || w.groundHeight(v.x[i], v.z[i], 60) > floor + 1;
  });
  assert.deepEqual(wrong.map((i) => [v.x[i], v.y[i], v.z[i]].map((n) => n.toFixed(1)).join()), []);
});

test('the cold lamps in the west reach whoever stands on the heap, and no wall is in between', built, () => {
  let seen = 0; const line = new Timeline();
  breach(150, 'turns', undefined, (g, out) => {
    const f = line.read(g.mission, out.snapshot, out.events);
    if (big.steps[g.s.acts.big?.step ?? -1]?.id !== 'hold' || seen++) return;
    score(f);
    const lamps = f.notes.filter((n) => n.key.startsWith('far/work') && n.model === 'light'), w = g.world;
    assert.equal(lamps.length, 2);
    for (const z of [37.5, 42.4, 46.5]) {
      const back: Vec3 = [CREST.at[0] - 0.7, CREST.top + 1.4, z]; let lux = 0;
      for (const { key, position: [x, y, z], cd, dir, angle } of lamps) {
        const d = [back[0] - x, back[1] - y, back[2] - z], far = Math.hypot(...d), [i, j, k] = d.map((v) => v / far);
        assert.equal(w.ray(x, y, z, i, j, k, far - 0.4), -1, `${key} does not see the back at ${back}`);
        assert.ok(i * dir![0] + j * dir![1] + k * dir![2] > Math.cos(angle! * 0.6), `${key} does not point at ${back}`);
        lux += (cd! / far ** 2) * i;
      }
      assert.ok(lux > 8, `only ${lux.toFixed(1)} lux on the back at ${back}`);
    }
  });
  assert.ok(seen > 0);
});

test('nothing lies or stands where the lens has to be: the wreck is out in the field, the lane behind him is free, and what he is carried to stays ahead of him', built, () => {
  let carried = 0, covered = 0;
  const { g } = breach(130, 'turns', (q) => {
    if (big.steps[q.s.acts.big?.step ?? -1]?.id !== 'crush') return;
    const v = q.s.army.view, [x, , z] = q.s.players[0].position; carried++;
    assert.ok(q.world.course!.state.gaze!.at[0] > x, `the view is pulled back to ${q.world.course!.state.gaze!.at} and he is at ${x}`);
    for (let i = 0; i < v.count; i++) if (q.s.army.hp[i] > 0 && x - v.x[i] > 0.6 && x - v.x[i] < 3 && Math.abs(v.z[i] - z) < 0.5) { covered++; break; }
  });
  // 200 ticks while a line laid him down ten metres further back. He lies where he fell now, and has less far to go.
  assert.ok(carried > 130 && covered < carried * 0.1, `${covered} of ${carried}`);
  const { army } = g.s, k = army.groups.indexOf('tower1'), i = army.group.findIndex((n, j) => n === k && j < army.view.count);
  assert.ok(i >= 0 && Math.abs(army.view.yaw[i]) < 0.1, `the wreck lies at ${army.view.yaw[i]}`);
  for (const z of [40.4, 41, 42.6, 43.4]) assert.equal(g.world.ray(-318.6, -6.1, z, 1, 0, 0, 1.6), -1, `something of the gate still stands in the gap at ${z}`);
  for (const f of FRIENDS) { const [x, y, z] = stands(f, HEAP); assert.ok(!g.world.blocked(x, y + 0.3, z, 0.28, 1), `${f.id} is in a wall`); }
});

test('nobody of the town stands between the lens and one of two who hang beside each other', built, () => {
  const line = new Timeline(); let hung = 0;
  breach(110, 'hold', undefined, (g, out) => {
    const step = big.steps[g.s.acts.big?.step ?? -1]?.id, [one] = out.snapshot.players, pair = [one, { ...one, id: 1, position: [one.position[0], one.position[1], one.position[2] - 2.2] as Vec3 }];
    const f = line.read(g.mission, { ...out.snapshot, players: pair }, out.events);
    if (step !== 'hand') return;
    score(f); hung++;
    for (const n of f.notes) if (n.key.startsWith('ours/')) for (const p of pair) {
      const dx = n.position[0] - p.position[0], dz = n.position[2] - p.position[2], back = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw), side = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw);
      assert.ok(back < 0 || back > 4.5 || Math.abs(side) > 1.2, `${n.key} is ${back.toFixed(1)} m behind him and ${side.toFixed(1)} m beside the line`);
    }
  });
  assert.ok(hung > 30, `${hung}`);
});

test('the burning tower: all of it is in the picture for more than two and a half seconds with nothing round him, and then it comes down beside him', built, () => {
  let lens: Lens | undefined, all = 0, best = 0, wreck = 0, look: [number, number] = [0, 0], least = 99, over = false;
  breach(130, 'over', undefined, (g, out) => {
    const step = big.steps[g.s.acts.big?.step ?? -1]?.id, v = g.s.army.view, course = g.world.course!, k = course.piece('burning'), p = out.snapshot.players[0];
    if (['hold', 'turns', 'look'].includes(step)) for (let i = 0; i < v.count; i++) if (v.engine[i] === 4) wreck++;
    if (step !== 'turns') return;
    lens ??= new Lens(g.world);
    // Whoever leaves the mouse alone: the game turns him there.
    const to = guideOf(g)!.at;
    look = [Math.atan2(p.position[0] - to[0], p.position[2] - to[2]), Math.min(0.28, look[1] + 0.02)];
    const eye = lens.step(out.snapshot, p, look, out.events, guideOf(g)), pose = course.pose(k, g.s.time), corners = [-2.3, 2.3].flatMap((x) => [0, 18.8].flatMap((y) => [-2.6, 2.6].map((z) => toWorld(pose, [x, y, z])))), at = corners.map((q) => project(eye, q));
    all = at.every(([x, y, z]) => z > 0.3 && Math.abs(x) < 1 && Math.abs(y) < 1) ? all + 1 : 0; best = Math.max(best, all);
    if (course.state.gone.includes(k) || !course.state.thens[k]) return;
    // How far its lying side is from him, across.
    if (g.s.time - course.state.thens[k] >= (LANDED - 0.1) * 30) { over = true; for (let y = 4; y < 19; y++) for (const z of [-2.6, 2.6]) { const [x, , w] = toWorld(pose, [0, y, z]); least = Math.min(least, Math.hypot(x - p.position[0], w - p.position[2])); } }
  });
  assert.equal(wreck, 0, 'the wreck of the second tower stands round him like two walls');
  assert.ok(best > 75, `all of it for ${(best / 30).toFixed(1)} s`);
  assert.ok(over && least > 1.5 && least < 9, `it comes down ${least.toFixed(1)} m from him`);
});
// Whoever stands aside is not struck, and that is allowed: the tower comes down 1.5 to 9 m beside him (the test before this one). It is told
// two seconds ahead so that he can. The edge of the ridge is outside the reach of the blow, so whoever wants to test the blow walks under it.
function approachTower(g: Game) {
  const from = g.s.counters['breach/falls'];
  if (from !== undefined && g.s.time - from < 14)
    g.input(0, { ...g.s.kit[0].frame, yaw: -Math.PI / 2, moveY: 1 });
}
test('the tower strikes: it is told once and two seconds ahead, nobody of ours stands where it lies, whoever is near it goes down and gets up by himself, and everybody on the heap moves', built, () => {
  const line = new Timeline(), poses = new Map<string, Set<string>>(), under: string[] = []; let told = new Set<number>(), warned = 99, down = 0, fell = false, up = -1, flat_ = -99, hit = 0;
  breach(130, 'over', approachTower, (g, out) => {
    const f = line.read(g.mission, out.snapshot, out.events), course = g.world.course!, k = course.piece('burning'), then = course.state.thens[k], p = g.s.players[0]; score(f);
    if (!then) return;
    const age = (g.s.time - then) / 30 - LANDED, list = blows(course, g.s.time).filter((b) => b.piece === k && b.hit >= g.s.time);
    for (const b of list) { if (!told.has(b.id)) warned = Math.min(warned, (b.hit - g.s.time) / 30); told.add(b.id); }
    if (age > -1 && age < 3) for (const n of f.notes) if (n.key.startsWith('friend/')) {
      (poses.get(n.key) ?? poses.set(n.key, new Set()).get(n.key)!).add(n.pose!);
      if (Math.abs(age) < 0.04) { hit++; const d = beside(blowsOf(course, k).at(-1)!, n.position[0], n.position[2]); if (d < 1.5) under.push(`${n.key} ${d.toFixed(1)}`); }
    }
    if (age >= 0 && age < 4) { if (p.floored) { fell = true; if (p.velocity.every((v) => Math.abs(v) < 0.5)) down++; } else if (fell && up < 0) up = age; flat_ = Math.max(flat_, p.position[1]); }
  });
  assert.equal(told.size, 1); assert.ok(warned > 1.8, `${warned}`);
  assert.ok(hit >= 4); assert.deepEqual(under, []);
  // The engine counts from when he lies still, and so does the law: 0.8 to 1.5 s. With his way through the air he stands again within 2.4 s.
  assert.ok(down >= 24 && down <= 46 && up > 0.8 && up < 2.4, `lies still for ${down} ticks, up after ${up.toFixed(2)} s`);
  assert.ok(flat_ < CREST.top + 0.25, 'nothing lifts him');
  for (const [who, all] of poses) assert.ok(all.has('startle') || all.has('trip') || all.has('cower'), `${who} only ${[...all]}`);
});
test('where the tower throws him nobody dead lies, and nobody is taken away before his eyes for that', built, () => {
  let near: string[] | undefined; const was = new Map<number, [number, number, number]>(), jumps: string[] = [];
  breach(130, 'over', approachTower, (g) => {
    const a = g.s.army, v = a.view, p = g.s.players[0], hit = g.s.counters['breach/strikes'], late = g.s.counters['breach/tower'] !== undefined;
    if (late && hit === undefined) for (let i = 0; i < v.count; i++) {
      const q = was.get(v.id[i]); if (Math.hypot(v.x[i] + 313.8, v.z[i] - 43) > 3) { was.delete(v.id[i]); continue; }
      if (q && Math.hypot(v.x[i] - q[0], v.z[i] - q[2]) > 0.3) jumps.push(`${v.id[i]} at ${v.x[i].toFixed(1)} ${v.z[i].toFixed(1)}`); was.set(v.id[i], [v.x[i], v.y[i], v.z[i]]);
    }
    if (near || hit === undefined || g.s.time < hit + 30) return;
    assert.ok(p.floored, 'he lies there'); near = [];
    for (let i = 0; i < v.count; i++) { const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (v.flags[i] && a.hp[i] <= 0 && Math.abs(v.y[i] - p.position[1]) < 0.8 && d < 1.5) near.push(`${v.id[i]} ${d.toFixed(2)} m`); }
  });
  assert.deepEqual(near, []); assert.deepEqual(jumps, []);
});
test('the hand: whoever pulls him up looks at him and holds his arms out from when he hangs there until he stands, and nobody else up there does one thing for longer than four seconds', built, () => {
  const line = new Timeline(), bad = new Set<string>(), same = new Map<string, { pose: string; from: number }>(), did = new Set<string>(); let hung = 0, long = 0;
  const previous = new Map<string, Vec3>(), reached = new Set<string>();
  breach(110, 'turns', undefined, (g, out) => {
    const f = line.read(g.mission, out.snapshot, out.events), p = out.snapshot.players[0], step = big.steps[g.s.acts.big?.step ?? -1]?.id; f.notes = []; common(f, null, 1); score(f);
    for (const id of ['binder', 'swimmer']) {
      const key = 'friend/' + id, body = f.notes.filter((n) => n.key === key || n.actorKey === key);
      if (!body.length) continue;
      assert.equal(body.length, 1, 'double ' + id);
      const at = body[0].position, last = previous.get(key);
      if (last) assert.ok(Math.hypot(...at.map((q, i) => q - last[i])) < 1, id + ' jumped from ' + last + ' to ' + at + ' during ' + step);
      previous.set(key, [...at]);
      if (at[0] > CREST.west && at[1] >= CREST.top - 0.3) reached.add(id);
    }
    if (!['crush', 'hand', 'hold'].includes(step) || f.age('breach/hold') > 0.8) return;
    for (const h of out.snapshot.people ?? []) {
      const n = f.notes.find((q) => q.key === 'person:' + h.id); if (!h.id.startsWith('breach/') || !n || h.position[1] < CREST.top - 0.6) continue;
      if (h.grip === p.id) {
        hung++; did.add(n.pose!); const to = Math.atan2(h.position[0] - p.position[0], h.position[2] - p.position[2]), off = Math.abs(Math.atan2(Math.sin(n.yaw - to), Math.cos(n.yaw - to)));
        if (off > 0.2) bad.add(`looks ${off.toFixed(1)} past him`); if (n.pose !== 'carry' && n.pose !== 'haul') bad.add(n.pose!);
        same.delete(h.id); continue;
      }
      if (n.pose === 'carry') { same.delete(h.id); continue; }
      const q = same.get(h.id); if (q?.pose !== n.pose) same.set(h.id, { pose: n.pose!, from: g.s.time }); else long = Math.max(long, (g.s.time - q!.from) / 30);
    }
  });
  assert.equal(reached.size, 2, 'did not reach the ridge: ' + JSON.stringify([...previous]));
  assert.ok(hung > 40, `${hung}`); assert.deepEqual([...bad], []); assert.deepEqual([...did].sort(), ['carry', 'haul']); assert.ok(long > 1 && long <= 4, `${long.toFixed(1)} s`);
});
test('running at the flash does not cause a hidden pull back to the wall', built, () => {
  let light = 0, most = 0, last: Vec3 | undefined;
  const { events } = breach(60, 'silence', (q) => {
    const p = q.s.players[0];
    if (big.steps[q.s.acts.big?.step ?? -1]?.id !== 'light') return;
    light++;
    q.input(0, { seq: q.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] + 290, p.position[2] - 41), pitch: 0, weaponSlot: 0, buttons: Button.sprint | (q.s.time % 24 < 3 ? Button.jump : 0) });
  }, (q) => {
    const p = q.s.players[0];
    if (last) most = Math.max(most, Math.hypot(p.position[0] - last[0], p.position[2] - last[2]));
    last = [...p.position];
  });
  assert.ok(light > 200 && heard(events, 'wall/blown') === 1);
  assert.ok(most < 0.6, 'largest horizontal step ' + most);
  assert.ok(!events.some((e) => e.type === 'brought' || e.type === 'moved' || (e.type === 'stunt' && e.kind === 'swept')));
});

test('docs/CONTACT.md: our own people walk on the ground, are never in a wall, do not jump, do not run on the spot, and neither come nor go before his eyes', built, () => {
  const line = new Timeline(), cases = new Map<string, number>(), flown = new Map<string, number>(); let was = new Map<string, { at: Vec3; slow: number }>(), looked = 0;
  breach(130, 'over', undefined, (g, out) => {
    const f = line.read(g.mission, out.snapshot, out.events), p = g.s.players[0], w = g.world, now: typeof was = new Map(), step = big.steps[g.s.acts.big?.step ?? -1]?.id ?? '-', bad = (what: string, key: string) => cases.set(`${what}: ${key} in ${step}`, (cases.get(`${what}: ${key} in ${step}`) ?? 0) + 1);
    score(f);
    const bx = Math.sin(p.yaw), bz = Math.cos(p.yaw), seen = ([x, y, z]: Vec3) => { const dx = x - p.position[0] - 2.6 * bx, dz = z - p.position[2] - 2.6 * bz; return (-dx * bx - dz * bz) / Math.hypot(dx, dz) > 0.62 && [0.4, 1.6].some((h) => !w.covered(p.position[0], p.position[1] + 2.1, p.position[2], x, y + h, z)); };
    // Whoever pulled somebody up is a person of the simulation until he takes his rifle again, on the same spot.
    const hands = (g.s.people ?? []).filter((h) => h.id.startsWith('breach/')).map((h) => h.position), swaps = (at: Vec3) => ['hand', 'hold'].includes(step) && FRIENDS.some((one) => Math.hypot(stands(one, HEAP)[0] - at[0], stands(one, HEAP)[2] - at[2]) < 0.3) || hands.some((h) => Math.hypot(h[0] - at[0], h[2] - at[2]) < 0.5);
    for (const n of f.notes) {
      if (n.model !== 'actor' || !/^(ours|friend)\//.test(n.key)) continue;
      const [x, y, z] = n.position, on = n.ground ? w.groundHeight(x, z, y + 0.65) : y, at: Vec3 = [x, on, z], last = was.get(n.key); looked++;
      if (n.ground && Math.abs(on - y) > 0.95) bad('no ground', n.key);
      const slow = last && Math.hypot(x - last.at[0], z - last.at[2]) < 0.017 ? last.slow + 1 : 0; now.set(n.key, { at, slow });
      if (slow > 20 && /run|walk/.test(n.pose!)) bad('on the spot', n.key);
      if (!last) { if (g.s.time > 30 && was.size && seen(at) && !swaps(at)) bad('appears', n.key); }
      else if ((Math.hypot(x - last.at[0], z - last.at[2]) > 0.5 || Math.abs(on - last.at[1]) > 0.8) && seen(at)) bad('jumps', n.key);
      if (n.pose !== 'trip' && w.blocked(x, on + 0.35, z, 0.2, 1.2)) bad('in something', n.key);
      // Whoever the blast has thrown is in the air above the stair, and that ends: he lies on the ground a good second later.
      const flies = n.pose === 'lie' && !n.ground; if (!flies) flown.delete(n.key); else if (!flown.has(n.key)) flown.set(n.key, g.s.time); else if (g.s.time - flown.get(n.key)! > 36) bad('hangs in the air', n.key);
      if (n.pose !== 'trip' && !flies && x > -339 && x < -315 && z > 39 && z < 46.5 && on > floor(x) + 0.75) bad('up on something', n.key);
    }
    for (const [key, last] of was) if (!now.has(key) && seen(last.at) && !swaps(last.at)) bad('goes', key);
    was = now;
  });
  // Two steps are nobody's fault.
  assert.ok(looked > 20000, `${looked}`);
  assert.deepEqual([...cases].filter(([, n]) => n > 2).concat([...cases].filter(([k, n]) => n <= 2 && /appears|goes|jumps/.test(k))), []);
});

test('begun again in the middle of it, or seen from the field, nobody of ours is in the yard in one picture and on the heap in the next, and no man of the crowd comes from nowhere', built, () => {
  // On 1 January seven of them went 3 to 35 m from one picture to the next after a restart at the heap. `dies`: the step in which he falls. `field`: he stands outside when the wall goes.
  for (const { dies, field } of [{ dies: 'hand', field: false }, { dies: 'crush', field: false }, { dies: '', field: true }]) {
    const line = new Timeline(), jumps: string[] = [], was = new Map<string, Vec3>(), gone = new Set<string>(), men = new Set<number>(); let died = false, again = 0, set = false;
    breach(60, 'hold', (g) => {
      const step = big.steps[g.s.acts.big?.step ?? -1]?.id, p = g.s.players[0];
      if (field && step === 'light' && !set) { set = true; p.position = [-301, g.world.groundHeight(-301, 41, -5), 41]; }
      if (dies && step === dies && !died) { died = true; p.health = 0; p.stance = 'dead'; }
    }, (g, out) => {
      const f = line.read(g.mission, out.snapshot, out.events), back = out.events.some((e) => e.type === 'mission' && e.phase === 'restore'), p = g.s.players[0], v = g.s.army.view, k = g.s.army.groups.indexOf('press'); f.notes = []; common(f, null, 1); score(f);
      const here = new Set<string>(); if (back) { again++; was.clear(); gone.clear(); }
      const eye = { at: [p.position[0] + 2.6 * Math.sin(p.yaw), p.position[1] + 1.9, p.position[2] + 2.6 * Math.cos(p.yaw)] as Vec3, yaw: p.yaw, pitch: -0.05, fov: 1.1 }, sees = (at: Vec3) => insight(g.world, eye, { key: 'f', who: 'f', shape: 'man', high: 1.8, yaw: 0, at, free: {} });
      for (const n of f.notes) { const key = n.actorKey ?? n.key; if (!key.startsWith('friend/')) continue;
        here.add(key); const o = was.get(key), at = [...n.position] as Vec3; if (o && Math.hypot(o[0] - at[0], o[2] - at[2]) > 0.7 && ((!gone.has(key) && sees(o)) || sees(at))) jumps.push(`${key} ${o.map((q) => q.toFixed(1))} to ${at.map((q) => q.toFixed(1))} at ${big.steps[g.s.acts.big?.step ?? -1]?.id}`); was.set(key, at); gone.delete(key); }
      // Whoever is missing now was there a picture ago: what counts is whether one looks at his place then, and not when one turns round to it later. One of the simulation may have taken over there.
      for (const [key, o] of was) if (!here.has(key) && !gone.has(key)) { gone.add(key); if (!g.s.people.some((q) => Math.hypot(q.position[0] - o[0], q.position[2] - o[2]) < 1) && sees(o)) jumps.push(`${key} gone from ${o.map((q) => q.toFixed(1))} at ${big.steps[g.s.acts.big?.step ?? -1]?.id}, tick ${g.s.time}`); }
      for (let i = 0; i < v.count; i++) { if (g.s.army.group[i] === k && !men.has(v.id[i]) && !back) jumps.push(`man ${v.id[i]} at ${v.x[i].toFixed(1)}`); men.add(v.id[i]); }
    });
    assert.ok(!dies || again > 0, 'it did not begin again'); assert.deepEqual(jumps, [], `dies ${dies}, field ${field}`);
  }
});
test('docs/CONTACT.md: behind the players the friends run round the houses of the Quad, on the ground, and never jump, also when he runs ahead of them', built, () => {
  const g = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, 'quad');
  for (let i = 0; i < 200; i++) { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  const w = g.world, bad: string[] = [];
  // Seconds between the steps: in his own time, one after the other in haste, and the middle one left out.
  for (const starts of [[0, 40, 80], [0, 4, 7], [0, -1, 9]]) for (const [k, one] of FRIENDS.entries()) {
    let was: Vec3 | undefined;
    for (let t = 0; t < 110; t += 0.1) {
      const { at: [x, y, z], from } = runs(one, starts.map((s) => (s < 0 ? -1 : Math.max(-1, t - s))), k * 0.35), on = w.groundHeight(x, z, y + 0.65);
      if (was && Math.hypot(x - was[0], z - was[2]) > 0.45) bad.push(`${one.id} jumps at ${t.toFixed(1)}`);
      if (Math.abs(on - y) > 0.75) bad.push(`${one.id} ${(y - on).toFixed(1)} m over the ground at ${x.toFixed(1)} ${z.toFixed(1)}`);
      if (from && w.blocked(x, on + 0.35, z, 0.2, 1.2)) bad.push(`${one.id} in something at ${x.toFixed(1)} ${z.toFixed(1)}`);
      was = [x, on, z];
    }
    const [x, , z] = WAYS[2][k].at(-1)!; assert.ok(was && Math.hypot(was[0] - x, was[2] - z) < 0.01, one.id);
  }
  assert.deepEqual([...new Set(bad)].slice(0, 12), []);
});

test('at the foot of the ruin nobody is caught: from the place where the film of 26 December held him he walks out in at least five of eight directions, nothing unseen pushes him from the east, and he stays up on the heap', built, () => {
  const g = new Game({ seed: 1, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()); startAt(g, 'breach');
  const id = () => big.steps[g.s.acts.big?.step ?? -1]?.id, p = () => g.s.players[0], walks = (a: number, b: number) => { g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: a || b ? 1 : 0, yaw: Math.atan2(-a, -b), pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); p().health = 100; };
  for (let t = 0; t < 6000 && !(id() === 'look' && g.s.time - (g.s.counters['breach/rim'] ?? g.s.time) > 18 && !p().floored && !p().stunt && p().stance === 'stand'); t++) {
    const on = id() === 'crush' || id() === 'hand', to = on ? [CREST.west + 4, HANDS[0]] : [-300, 42], stays = ['hold', 'turns', 'look'].includes(id()); walks(stays ? 0 : to[0] - p().position[0], stays ? 0 : to[1] - p().position[2]);
  }
  assert.equal(id(), 'look'); const kept = structuredClone(g.s);
  for (const z of [39.1, 40.7]) {
    let out = 0, pushed = 0, low = 99, where = ''; const ways: string[] = [];
    for (let k = 0; k < 8; k++) {
      g.s = structuredClone(kept); p().position = [-311.95, CREST.top, z]; p().velocity = [0, 0, 0]; const a = Math.cos((k * Math.PI) / 4), b = Math.sin((k * Math.PI) / 4);
      for (let i = 0; i < 90; i++) { walks(a, b); if (p().position[0] > CREST.west + 0.8 && k < 2) pushed = Math.min(pushed, p().swept?.[0] ?? 0); if (id() === 'look' && p().position[0] > CREST.west && p().position[2] > 37.4 && p().position[1] < low) { low = p().position[1]; where = `${k} after ${i}: ${p().position.map((q) => q.toFixed(1)).join(' ')}`; } }
      const far = Math.hypot(p().position[0] + 311.95, p().position[2] - z); ways.push(far.toFixed(1)); if (far > 1.5) out++;
    }
    assert.ok(out >= 5, `${z}: out in ${out} of 8: ${ways.join(' ')}`); assert.ok(pushed > -0.3, `pushed ${pushed}`); assert.ok(low > CREST.top - 0.3, `down to ${low}, way ${where}`);
  }
});

test('the first glimpse over the heap is of men already on their way up', built, () => {
  const seen: number[] = [], arrived = new Set<number>(), was = new Map<number, [number, number]>(), nowhere: string[] = [];
  const { g } = breach(40, 'meet', undefined, q => {
    const a = q.s.army, v = a.view, group = a.groups.indexOf('press');
    // On 1 January 23 of them stood there out of nothing, before the eyes of whoever was not behind the heap. Each of them has stood in the field before, and has come on his own feet.
    for (let i = 0; i < v.count; i++) {
      const at = was.get(v.id[i]); if (a.group[i] === group && !a.thrown[i] && (!at || Math.hypot(v.x[i] - at[0], v.z[i] - at[1]) > 0.35)) nowhere.push(`${v.id[i]} at ${v.x[i].toFixed(1)} ${v.z[i].toFixed(1)}`);
      was.set(v.id[i], [v.x[i], v.z[i]]);
    }
    if (group < 0) return;
    for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== group || arrived.has(v.id[i])) continue;
      arrived.add(v.id[i]);
      // A second sight line, from the upper step with the camera high.
      for (const z of [40, 43, 46]) {
        const eye = { at: [-324.7, -3.5, z + 0.5] as Vec3, yaw: -Math.PI / 2, pitch: -0.06, fov: 1.1 };
        if (insight(q.world, eye, { key: String(i), who: 'press', shape: 'man', high: 1.8, yaw: v.yaw[i], at: [v.x[i], v.y[i], v.z[i]], free: {} })) seen.push(v.id[i]);
      }
      // The man on the steps looks over the heads of those in the yard.
      // In the front rank the last timber used to hide the chest, but not the head.
      for (const x of [-326, -324, -320]) for (const z of [40, 43, 46]) {
        const eye = { at: [x - 2.7, q.world.groundHeight(x, z, -4) + 2.3, z + 0.5] as Vec3, yaw: -Math.PI / 2, pitch: -0.06, fov: 1.1 };
        if (insight(q.world, eye, { key: String(i), who: 'press', shape: 'man', high: 1.7, yaw: v.yaw[i], at: [v.x[i], v.y[i], v.z[i]], free: {} })) seen.push(v.id[i]);
      }
    }
  });
  assert.equal(arrived.size, 36);
  assert.equal(g.s.counters['breach/crowd'], 36);
  assert.deepEqual([...new Set(seen)], []);
  assert.deepEqual(nowhere, []);
});

test('the stair up to the gate is hollow, and nobody runs on inside the stone', built, () => {
  // On 28 December three men in one game ran through it beside the player, up to 2.2 m under the landing. Now the engine moves everybody, and its steps are solid.
  let looked = 0;
  breach(90, 'over', undefined, (g) => {
    const v = g.s.army.view;
    for (let i = 0; i < v.count; i++) if (!v.engine[i] && v.x[i] < -322.5 && v.x[i] > -329.5 && v.z[i] > 39.8 && v.z[i] < 45.6 && v.y[i] > -8) { looked++; assert.ok(v.y[i] > g.world.groundHeight(v.x[i], v.z[i], CREST.top + 0.3) - 0.25, `man ${v.id[i]} inside the stair at ${[v.x[i], v.y[i], v.z[i]].map((n) => n.toFixed(2))}`); }
  });
  assert.ok(looked > 200, `${looked}`);
});
