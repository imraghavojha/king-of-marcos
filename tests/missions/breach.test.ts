import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { wound } from '../../src/sim/combat.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Lens, project } from '../../tools/lab/view.ts';
import { toWorld } from '../../src/shared/course.ts';
import { guideOf } from '../../src/lab/adapter.ts';
import { big, LANDED } from '../../content/missions/16-first-day/breach.ts';
import { GROUNDS, MAIN, PARTS } from '../../content/missions/16-first-day/wall.ts';
import { heroId } from '../../src/shared/city-load.ts';
import { areas, CREST } from '../../content/missions/16-first-day/places.ts';
import { firstDay as score } from '../../src/client/stage/missions/16-first-day.ts';
import { floor } from '../../src/client/stage/missions/16-crowd.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { FRIENDS, HEAP, runs, stands, WAYS } from '../../content/missions/16-first-day/friends.ts';
import { anim } from '../../src/sim/state.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';

// The big moment of the last mission, on its real ground.
const built = { skip: existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh' };
const level = built.skip ? undefined! : await levelFor('16-first-day');
const heard = (events: SimEvent[], phase: string) => events.filter((e) => e.type === 'mission' && e.phase === phase).length;

/** Up on the wall, looking out. `play` puts him somewhere, or leaves him to the game. */
function breach(seconds: number, until = 'over', each?: (g: Game) => void, after?: (g: Game, out: ReturnType<Game['tick']>) => void) {
  const g = new Game({ seed: 3, mission: '16-first-day', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), events: SimEvent[] = [];
  startAt(g, 'breach');
  g.s.players[0].position = [-318.3, -4.3, 46.4];
  const v = g.world.course!;
  for (let t = 0; t < seconds * 30 && g.s.objective?.id === 'breach' && (g.s.acts.big?.step ?? -1) < big.steps.findIndex((s) => s.id === until) + (until === 'over' ? 99 : 0); t++) {
    const p = g.s.players[0], at = v.state.gaze?.at ?? [-280, -8, 40];
    p.health = Math.max(p.health, 60);
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: Math.atan2(p.position[0] - at[0], p.position[2] - at[2]), pitch: 0, weaponSlot: 0, buttons: 0 });
    each?.(g);
    const out = g.tick();
    events.push(...out.events);
    after?.(g, out);
  }
  return { g, events };
}
const steps = (events: SimEvent[]) => events.filter((e) => e.type === 'mission' && e.phase.startsWith('big/')).map((e) => (e as { phase: string }).phase.slice(4));
test('the breach goes through all its steps for somebody who does nothing at all', built, () => {
  const { g, events } = breach(170);
  assert.deepEqual(steps(events), [...big.steps.map((s) => s.id), 'over']);
  assert.equal(g.s.objective?.id, 'quad');
  assert.ok(events.some((e) => e.type === 'stunt' && e.kind === 'swept'), 'he is thrown off the wall');
  assert.ok(events.some((e) => e.type === 'stunt' && e.kind === 'held'), 'somebody has him by the collar');
  assert.equal(heard(events, 'tower0/falls'), 1);
});
test('the wall is the real one, and it breaks before his eyes: nobody is set down somewhere else, and no picture goes black', built, () => {
  const jumps: string[] = [], black: string[] = [], at = new Map<string, number>(); let was: Vec3 | undefined, standing = -1, thrown = -1;
  const { g } = breach(170, 'over', undefined, (q, out) => {
    const p = q.s.players[0], step = big.steps[q.s.acts.big?.step ?? -1]?.id ?? '-';
    for (const e of out.events) {
      if (e.type === 'brought' || e.type === 'moved') black.push(`${e.type} in ${step}`);
      if (e.type === 'mission') at.set(e.phase, q.s.time);
      if (e.type === 'stunt' && e.kind === 'swept') thrown = q.s.time;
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
test('whoever runs off the wall while the light comes is held up there, and the blow has him wherever he is', built, () => {
  for (const [x, z, last] of [[-346, 45, 0], [-322, 43, 9], [-309, 43, 9], [-301, 41, 9]] as const) {
    let brought = 0, off = 0, light = 0;
    const { g } = breach(60, 'meet', (q) => {
      const p = q.s.players[0], step = big.steps[q.s.acts.big?.step ?? -1]?.id;
      if (step === 'light') { light++; if (last && q.world.course!.state.starts[q.world.course!.piece('light')] && q.s.counters['breach/set'] === undefined) { q.s.counters['breach/set'] = 1; p.position = [x, q.world.groundHeight(x, z, -5), z]; } if (p.position[1] < -5) off++; }
      if (step === 'light' && !last) q.input(0, { seq: q.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] - x, p.position[2] - z), pitch: 0, weaponSlot: 0, buttons: Button.sprint });
    }, (_, out) => { brought += out.events.filter((e) => e.type === 'brought').length; });
    assert.equal(brought, 0, `${x}`);
    if (!last) assert.ok(off < light * 0.1, `he was down for ${off} of ${light}`);
    assert.ok(g.s.players[0].position[0] < -322 && g.s.players[0].position[0] > -335, `${x}: ${g.s.players[0].position}`);
  }
});
test('one can stop the man with the light, and not the light', built, () => {
  const plain = breach(60, 'goes').g.s.time;
  const { g, events } = breach(60, 'goes', (q) => { if (q.s.time % 60 === 0) { const i = q.s.army.view.id.indexOf(q.s.counters['breach/has']); if (i >= 0 && q.s.army.hp[i] > 0) wound(q, i, 999, [0, 0, 0], 'bullet'); } });
  assert.ok(heard(events, 'light/falls') >= 3, 'the next one picks it up');
  assert.ok(g.s.time > plain + 60 && heard(events, 'wall/goes') === 1, `${plain} ${g.s.time}`);
});
test('the crowd carries him to the gap, though he only stands there', built, () => {
  const { g } = breach(120, 'hand');
  assert.ok(g.s.players[0].position[0] > -317.5, String(g.s.players[0].position));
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

test('while they hold the heap everybody on it is down, and everybody behind it has work and ground under his feet', built, () => {
  const seen = new Set<string>(), hold = big.steps.findIndex((s) => s.id === 'hold'), line = new Timeline();
  let frames = 0, armed = 0;
  const { g } = breach(130, 'turns', undefined, (q, out) => {
    const f = line.read(q.mission, out.snapshot, out.events);
    if (q.s.acts.big?.step !== hold || q.s.time % 10) return;
    score(f);
    for (const n of f.notes) {
      if (n.key.startsWith('friend/') && q.s.time - q.s.counters['breach/hold'] > 200) { armed++; assert.ok(!['wait', 'run'].includes(n.pose!) || ['breach/rush1', 'breach/rush2', 'breach/breath'].some((k) => q.s.counters[k] !== undefined && q.s.time - q.s.counters[k] < 120), `${n.key} ${n.pose}`); }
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

test('the hold: they run out of the dark into the light and are met on the heap, a breath, more of them, and then the tower: 20 to 28 seconds and never a dead one', built, () => {
  for (const players of [1, 4]) {
    const g = new Game({ seed: 2, mission: '16-first-day', players: Array.from({ length: players }, (_, id) => ({ id, name: '', character: 'raghav' as const })) }, level());
    startAt(g, 'breach');
    const hold = big.steps.findIndex((s) => s.id === 'hold'), v = g.s.army.view, met = [0, 0], came = [0, 0], c = g.s.counters; let far = 0, empty = 0, dead = 0, downs = 0, behind = 0, looks = 0, ran = 0;
    for (let t = 0; t < 130 * 30 && (g.s.acts.big?.step ?? -1) <= hold + 1; t++) {
      for (const p of g.s.players) g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons: 0 });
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
  const stands = (g: Game, seconds: number, [x, y, z]: Vec3, buttons = 0) => {
    const events: SimEvent[] = [], p = g.s.players[0];
    for (let t = 0; t < seconds * 30; t++) {
      p.position = [x, g.world.groundHeight(x, z, y + 1), z]; p.velocity = [0, 0, 0]; p.health = 100; p.stance = 'stand';
      g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0, buttons });
      events.push(...g.tick().events);
    }
    return events;
  };
  const said = (events: SimEvent[], what: string) => events.filter((e) => e.type === 'line' && e.id.startsWith(what)).length;
  const g = quad(), at: Vec3 = [areas.bar.center[0] - 1.4, areas.bar.center[1] - 1, areas.bar.center[2]], target = () => g.s.objective!.target;
  const events = stands(g, 80, at);
  assert.equal(said(events, 'There’s a beam across it.'), 1);
  assert.equal(said(events, 'We can go round'), 0);
  assert.deepEqual(target(), areas.stockade.center);
  g.s.counters.before = 2800;
  stands(g, 0.2, at);
  assert.deepEqual(target(), areas.behind.center, 'a minute and a half, and nobody has touched it');
  stands(g, 3, at, Button.use);
  assert.ok(g.runtime.work('bar') > 0.3 && g.runtime.work('bar') < 1, String(g.runtime.work('bar')));
  assert.deepEqual(target(), areas.stockade.center, 'half of it is lifted, and what is lifted stays so');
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
  assert.ok(carried > 200 && covered < carried * 0.1, `${covered} of ${carried}`);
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
test('who runs for the light is held on the wall: nobody climbs over it into the field and misses the blow', built, () => {
  let out = 0, light = 0, high = 0;
  const { g } = breach(60, 'silence', (q) => {
    const p = q.s.players[0]; if (big.steps[q.s.acts.big?.step ?? -1]?.id !== 'light') return;
    light++; if (p.position[0] > -316.9 || p.position[1] < -5) out++; if (p.stance === 'mantle') high++;
    q.input(0, { seq: q.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0] + 290, p.position[2] - 41), pitch: 0, weaponSlot: 0, buttons: Button.sprint | (q.s.time % 24 < 3 ? Button.jump : 0) });
  });
  assert.ok(light > 200 && high > 0, `${light} ticks, ${high} of them climbing`);
  assert.equal(out, 0, `outside for ${out} of ${light}`);
  assert.ok(g.s.players[0].position[0] < -318, `${g.s.players[0].position}`);
});

test('docs/CONTACT.md: our own people walk on the ground, are never in a wall, do not jump, do not run on the spot, and neither come nor go before his eyes', built, () => {
  const line = new Timeline(), cases = new Map<string, number>(); let was = new Map<string, { at: Vec3; slow: number }>(), looked = 0;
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
      if (n.pose !== 'trip' && x > -339 && x < -315 && z > 39 && z < 46.5 && on > floor(x) + 0.75) bad('up on something', n.key);
    }
    for (const [key, last] of was) if (!now.has(key) && seen(last.at) && !swaps(last.at)) bad('goes', key);
    was = now;
  });
  // Two steps are nobody's fault.
  assert.ok(looked > 20000, `${looked}`);
  assert.deepEqual([...cases].filter(([, n]) => n > 2).concat([...cases].filter(([k, n]) => n <= 2 && /appears|goes|jumps/.test(k))), []);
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
