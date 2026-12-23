import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import type { Snapshot, SimEvent, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { Timeline, type Frame } from '../../src/client/stage/score.ts';
import { scores } from '../../src/client/stage/missions.ts';
import { common } from '../../src/client/stage/common.ts';
import { wardrobe, performer } from '../../src/client/stage/people.ts';
import { onStageLine, publish, locate, type Speech } from '../../src/client/stage/lines.ts';

function snapshot(m: Mission, id: string, phase = '', progress = 0): Snapshot {
  const props = m.props?.map((p) => ({
    id: p.id,
    position: typeof p.at === 'string' ? m.areas[p.at].center : p.at,
    active: p.phase === phase || !p.phase,
  }));
  return {
    tick: 6000,
    players: [],
    vehicles: [],
    soldiers: { count: 0 } as Snapshot['soldiers'],
    objective: id === 'complete' ? null : { id, target: null, progress },
    props,
    bossPhase: phase,
    ladders: m.ladders?.map(() => 0),
  };
}
function cue(m: Mission, phase: string): SimEvent {
  return { type: 'mission', id: m.id, phase };
}
function read(t: Timeline, m: Mission, s: Snapshot, events: SimEvent[] = []) {
  const f = t.read(m, s, events);
  common(f, null, 1);
  scores[m.id]?.(f);
  return f;
}
function keys(f: Frame) {
  return f.notes.map((n) => n.key);
}
const list = readFileSync(new URL('../../content/missions/SIGNALS.md', import.meta.url), 'utf8');
const missions = await Promise.all(CAMPAIGN.map(loadMission));
for (const m of missions) {
  const group = list.split('## ' + m.id.slice(0, 2) + ' ·')[1]?.split('\n## ')[0] ?? '';
  const names = new Set([...group.matchAll(/^\| ([^ |]+) \|/gm)].map((m) => m[1]));
  // Include the mission itself so new, unpublished actions get the same
  // rewind checks even before there is a SIGNALS entry.
  for (const p of m.props ?? []) names.add(p.id);
  JSON.stringify(m, (_key, value) => {
    if (value && typeof value === 'object' && typeof value.signal === 'string') names.add(value.signal);
    return value;
  });
  const cues = [...names];
  if (!m.objectives.length) continue;
  test(m.id + ' starts from any objective, phase or checkpoint without stale props', () => {
    const t = new Timeline();
    for (const o of [...m.objectives, { id: 'complete', phases: [] }]) {
      for (const phase of o.phases?.length ? o.phases : [{ id: '' }]) {
        const s = snapshot(m, o.id, phase.id, 0.63),
          before = structuredClone(s);
        const join = read(new Timeline(), m, s);
        assert.equal(new Set(keys(join)).size, join.notes.length, o.id);
        for (const n of join.notes)
          assert.ok([...n.position, n.yaw, n.pitch ?? 0, n.roll ?? 0].every(Number.isFinite), o.id + ' ' + n.key);
        t.read(
          m,
          s,
          cues.map((c) => cue(m, c)),
        );
        t.reset();
        assert.deepEqual(read(t, m, s, [cue(m, 'restore')]).notes, join.notes, o.id);
        assert.deepEqual(s, before, 'snapshot must be read-only');
      }
    }
  });
  test(m.id + ' discards each of ' + cues.length + ' authored cues on rewind', () => {
    const t = new Timeline(),
      s = snapshot(m, m.objectives[0].id);
    const baseline = read(new Timeline(), m, s);
    for (const c of cues) {
      const live = read(t, m, { ...s, tick: 6500 }, [cue(m, c)]);
      assert.equal(live.age(c), 0, c);
      const restored = read(t, m, s);
      assert.deepEqual(restored.notes, baseline.notes, c);
      assert.deepEqual(restored.cues, baseline.cues, c);
    }
  });
}
test('supper can be joined halfway or interrupted before the parcel appears', () => {
  const m = missions[2],
    s = snapshot(m, 'Stay for supper', 'supper', 28 / 48),
    t = new Timeline();
  const live = read(t, m, snapshot(m, 'Stay for supper', 'supper', 0), [cue(m, 'ledger/open')]);
  assert.ok(keys(live).includes('leaf') && !keys(live).includes('wrapped'));
  const midway = read(new Timeline(), m, s);
  const batched = read(new Timeline(), m, s, [cue(m, 'ledger/open'), cue(m, 'meal/wrap')]);
  assert.deepEqual(batched.notes, midway.notes);
  assert.ok(keys(midway).includes('wrapped'));
  assert.equal(midway.age('meal/wrap'), 3);
  assert.equal(midway.notes.find((n) => n.key === 'quartermaster')?.pose, 'wrap');
  const interrupted = read(t, m, snapshot(m, 'Get past the guards'), [cue(m, 'truce/broken')]);
  assert.ok(!keys(interrupted).includes('quartermaster'));
});
test('blackout, toppling, active shot points, repeated signals and moving props', () => {
  const t = new Timeline(),
    m = missions[0],
    s = snapshot(m, 'Get downstairs');
  s.ladders![0] = 2;
  s.lightsOut = 15;
  const f = read(t, m, s);
  assert.equal(f.notes.find((n) => n.key === 'ladder0')?.pitch, -1.56);
  assert.ok(!f.notes.some((n) => n.model === 'light'));
  const lib = missions[11],
    cart = snapshot(lib, 'Wheel the books south'),
    mark: Vec3 = [1, 2, 3];
  cart.props!.find((p) => p.id === 'cart')!.position = mark;
  assert.deepEqual(read(new Timeline(), lib, cart).notes.find((n) => n.key === 'trolley')?.position, mark);
  const road = missions[1],
    snap = snapshot(road, 'Break the toll line');
  const once = read(t, road, snap, [cue(road, 'toll/broken')]),
    twice = read(t, road, snap, [cue(road, 'toll/broken')]);
  assert.deepEqual(once.notes, twice.notes);
});
test('speech uses a copied mouth position, simulation time and a cancellation', () => {
  const m = missions[2],
    s = snapshot(m, 'Stay for supper', 'supper', 8 / 48);
  const f = read(new Timeline(), m, s),
    log: (Speech | null)[] = [];
  const off = onStageLine((e) => log.push(e));
  publish(locate({ type: 'line', speaker: 'quartermaster', id: 'Leave the guns.' }, f));
  publish(null);
  off();
  publish(null);
  assert.equal(log.length, 2);
  assert.equal(log[0]?.source, 'actor');
  assert.equal(log[0]?.tick, 6000);
  assert.ok(log[0]!.position[1] > m.areas.throne.center[1] + 1);
  assert.equal(log[1], null);
});
test('wardrobe is metre scale after skinning away from the world origin', async () => {
  const packed = readFileSync(new URL('../../src/client/stage/company.bin.gz', import.meta.url));
  await wardrobe(Uint8Array.from(packed).buffer);
  for (const role of ['student', 'roommate', 'mechanic', 'owner', 'neighbour', 'cook', 'prisoner']) {
    const actor = performer(role),
      m = actor.mesh;
    m.position.set(2663, -32, -329);
    actor.animate('wait', 3.54, true);
    m.updateMatrixWorld(true);
    m.skeleton.update();
    m.computeBoundingBox();
    assert.ok(Math.abs(m.boundingBox!.min.y) < 0.12, role);
    assert.ok(m.boundingBox!.max.y > 1.6 && m.boundingBox!.max.y < 2.6, role);
    assert.ok(m.morphTargetInfluences![0] > 0);
    m.skeleton.dispose();
  }
});

test('real simulation save and restore recover supper without replaying speech', async () => {
  const { Game } = await import('../../src/sim/index.ts');
  const m = missions[2],
    game = new Game(
      { mission: m.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] },
      { mission: m, capacity: 1200 },
    );
  game.runtime.begin(m.objectives.findIndex((x) => x.id === 'Stay for supper'));
  game.s.players[0].position = [...m.areas.booth.center];
  game.s.time += 840;
  const t = new Timeline(),
    before = game.tick();
  const done = read(t, m, before.snapshot, before.events).notes;
  assert.ok(done.some((n) => n.key === 'wrapped'));
  const saved = game.save();
  game.runtime.begin(m.objectives.findIndex((x) => x.id === 'Get past the guards'));
  assert.ok(!keys(read(t, m, game.tick().snapshot)).includes('quartermaster'));
  game.restore(saved);
  const after = game.tick();
  assert.ok(after.events.some((e) => e.type === 'mission' && e.phase === 'restore'));
  assert.ok(!after.events.some((e) => e.type === 'line'));
  assert.deepEqual(read(t, m, after.snapshot, after.events).notes, read(new Timeline(), m, after.snapshot).notes);
});

test('cue results rejoin at the moving rooftop knot and leave on release', () => {
  const m = missions[14],
    s = snapshot(m, 'Hold the rope', 'king/passage', 0.83);
  const prop = s.props!.find((p) => p.id === 'rope/handhold')!;
  prop.position = m.areas.crack.center;
  const t = new Timeline(),
    joined = read(t, m, s);
  const h = joined.notes.find((n) => n.key === 'hold');
  assert.equal(h?.position[0], prop.position[0]);
  assert.ok(keys(joined).includes('mare'));
  assert.ok(!keys(read(t, m, snapshot(m, 'Let go'))).includes('mare'));
  t.reset();
  assert.deepEqual(read(t, m, s).notes, joined.notes);
});

test('explicit theatre and courthouse phases stop when players act', () => {
  for (const [index, phase, roles] of [
    [7, 'play', ['herald', 'player-1', 'player1']],
    [9, 'trial', ['judge', 'witness']],
  ] as const) {
    const marks = ['lectern', 'house', 'trapEast', 'trapWest', 'bench', 'refuge', 'witness'];
    const m: Mission = {
      ...missions[index],
      objectives: [{ id: 'opening', kind: 'script' }],
      areas: {
        ...missions[index].areas,
        ...Object.fromEntries(marks.map((k, i) => [k, { center: [i, 0, -i] as Vec3, radius: 1 }])),
      },
    };
    const s = snapshot(m, 'opening', phase),
      t = new Timeline();
    const frame = read(t, m, s);
    for (const role of roles) assert.ok(keys(frame).includes(role));
    const finished = read(t, m, { ...s, bossPhase: '', objective: null, props: [] });
    for (const role of roles) assert.ok(!keys(finished).includes(role));
    if (phase === 'trial') assert.equal(frame.notes.find((n) => n.key === 'judge')?.role, 'pilgrimCaptain');
  }
});

test('line cancellation, disposal and rewinds exercise the registered module', async () => {
  const [{ create }, T, { render }] = await Promise.all([
    import('../../src/client/stage/index.ts'),
    import('three/webgpu'),
    import('../../src/client/render/api.ts'),
  ]);
  const m = missions[0],
    s = snapshot(m, 'Get downstairs'),
    stage = create();
  const ctx = {
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(),
    tier: 'low',
    params: new URLSearchParams('only=stage'),
    level: { mission: m, world: { boxes: [], groundHeight: () => 0 } },
    snapshot: s,
    previous: s,
    alpha: 1,
  } as unknown as import('../../src/client/core/context.ts').ClientContext;
  // Keep the stage test independent of generated vehicle packs.
  ctx.level!.mission = { ...m, id: 'yard' };
  ctx.camera.position.fromArray(m.areas.ladder.center);
  await stage.init(ctx);
  ctx.level!.mission = m;
  const start = render.lights.all.length;
  const speaks: (Speech | null)[] = [];
  const off = onStageLine((s) => speaks.push(s));
  stage.events!([{ type: 'line', speaker: 'neighbour', id: 'Push.' }, cue(m, 'ladder/fall')], ctx);
  stage.update!(1 / 60, ctx);
  assert.ok(ctx.scene.getObjectByName('stage/ladder0'));
  stage.reset!({}, ctx);
  assert.equal(ctx.scene.getObjectByName('Stage')!.children.length, 0);
  assert.ok(render.lights.all.slice(start).every((l) => !l.alive));
  assert.equal(speaks.length, 2);
  assert.equal(speaks[1], null);
  off();
});

test('all prop geometry has valid normals, finite bounds and in-range indices', async () => {
  const { business } = await import('../../src/client/stage/business.ts');
  const { Part } = await import('../../src/client/stage/kit.ts');
  const { models, ladder } = await import('../../src/client/stage/props.ts');
  const { street } = await import('../../src/client/stage/street.ts');
  const { effects } = await import('../../src/client/stage/effects.ts');
  const { crossing } = await import('../../src/client/stage/crossing.ts');
  const { supplies } = await import('../../src/client/stage/supplies.ts');
  for (const [name, draw] of Object.entries({
    ...models,
    ...street,
    ...effects,
    ...crossing,
    ...supplies,
    ...business,
    ladder,
  })) {
    const p = new Part();
    draw(p, 3.41);
    const g = p.bake(),
      n = g.attributes.position.count;
    assert.ok(n > 0 && g.boundingSphere && Number.isFinite(g.boundingSphere.radius), name);
    assert.ok(g.attributes.normal.array.every(Number.isFinite), name);
    assert.ok(
      g.index?.array.every((i) => i >= 0 && i < n),
      name,
    );
    g.dispose();
  }
});

test('named army direction follows encounter and leaves combat poses alone', async () => {
  const { direction } = await import('../../src/client/stage/blocking.ts');
  const { UNITS } = await import('../../src/shared/constants.ts');
  const { BOSSES } = await import('../../src/shared/look.ts');
  for (const [index, phase, speaker, gesture] of [
    [2, 'supper', 'quartermaster', 'sit'],
    [7, 'play', 'herald', 'talk'],
    [9, 'trial', 'pilgrimCaptain', 'sit'],
    [14, 'king/guard', 'king', 'guard'],
  ] as const) {
    const m = missions[index],
      s = snapshot(m, 'Scene', phase);
    Object.assign(s.soldiers, {
      count: 1,
      unit: Uint8Array.of(UNITS.indexOf('boss')),
      id: Uint16Array.of(9),
      look: Uint16Array.of(BOSSES.indexOf(speaker)),
    });
    const t = new Timeline();
    assert.equal(direction(t.read(m, s), 0), gesture);
    assert.equal(direction(t.read(m, { ...s, bossPhase: 'cases' }), 0), undefined);
  }
});

test('patients drape over the actual carrier and stop following on drop', async () => {
  const m = missions[5],
    s = snapshot(m, 'Carry him to the lockers');
  s.players = [{ id: 3, carrying: 'hurt', position: [2, 3, 4], yaw: 0 } as Snapshot['players'][number]];
  s.people = [{ id: 'hurt', mode: 'carry', kind: 'wounded', player: 3, position: [0, 0, 0] }];
  const t = new Timeline(),
    pose = read(t, m, s).notes.find((n) => n.key === 'person:hurt')!;
  assert.equal(pose.carrier, 3);
  assert.equal(pose.roll, undefined);
  await wardrobe(
    Uint8Array.from(readFileSync(new URL('../../src/client/stage/company.bin.gz', import.meta.url))).buffer,
  );
  const { mesh, animate } = performer('prisoner');
  animate('wait', 1, false, true);
  mesh.updateMatrixWorld(true);
  const hip = mesh.skeleton.bones[0].matrixWorld.elements,
    ankle = mesh.skeleton.bones[22].matrixWorld.elements,
    head = mesh.skeleton.bones[5].matrixWorld.elements;
  assert.ok(ankle[13] < hip[13] - 0.66 && head[14] < hip[14] - 0.45);
  mesh.skeleton.dispose();
  s.people[0].mode = 'wait';
  assert.equal(read(t, m, s).notes.find((n) => n.key === 'person:hurt')?.carrier, undefined);
});

test('dam warning, thermos, collapsed tower and north-facing trial use authored marks', () => {
  const river = missions[6],
    tower = missions[8],
    square = missions[9];
  assert.ok(keys(read(new Timeline(), river, snapshot(river, 'Get off the riverbed'))).includes('flock0'));
  assert.ok(keys(read(new Timeline(), tower, snapshot(tower, 'Wait for his keys'))).includes('flask'));
  // The building still stands on entry. The last collapse now happens 2.5 s later.
  assert.ok(!keys(read(new Timeline(), tower, snapshot(tower, 'Look back'))).includes('mound0'));
  const ruin = read(new Timeline(), tower, snapshot(tower, 'Look back', '', 0.5));
  assert.equal(ruin.notes.filter((n) => n.model === 'scree').length, 4);
  assert.ok(!keys(ruin).includes('guild'));
  const trial = read(new Timeline(), square, snapshot(square, 'Hear the trial', 'trial'));
  assert.ok(trial.notes.find((n) => n.key === 'bench')!.position[2] < square.areas.bench.center[2]);
  assert.ok(!keys(trial).includes('herald'));
});

test('the downward view removes only the packed canopy and restores the same draw', async () => {
  const [T, { Canopy }, { vehicles }] = await Promise.all([
    import('three/webgpu'),
    import('../../src/client/stage/canopy.ts'),
    import('../../src/client/vehicles/api.ts'),
  ]);
  const scene = new T.Scene(),
    group = new T.Group(),
    g = new T.InstancedBufferGeometry();
  const points = new T.BufferAttribute(
    new Int16Array([0, 0, 0, 1, 256, 0, 0, 1, 0, 256, 0, 1, 0, 5000, 0, 1, 256, 5000, 0, 1, 0, 5300, 0, 1]),
    4,
    true,
  );
  g.setAttribute('position', points);
  g.setIndex([0, 1, 2, 3, 4, 5]);
  g.setDrawRange(0, 6);
  g.setAttribute('slot', new T.InstancedBufferAttribute(Float32Array.of(0, 1), 1));
  g.instanceCount = 1;
  const mesh = new T.Mesh(g);
  group.name = 'Vehicles';
  group.add(mesh);
  scene.add(group);
  const ctx = {
    scene,
    local: { state: { vehicle: 7 }, pitch: -0.16 },
  } as unknown as import('../../src/client/core/context.ts').ClientContext;
  const canopy = new Canopy();
  vehicles.cars.set(7, {
    kind: 'glassBoat',
    row: 0,
    model: { attributes: { position: points } },
  } as unknown as import('../../src/client/vehicles/car.ts').Car);
  try {
    canopy.update(ctx);
    assert.equal(mesh.geometry.index?.count, 3);
    assert.equal(g.index?.count, 6);
    ctx.local!.pitch = 0;
    canopy.update(ctx);
    assert.equal(mesh.geometry, g);
    g.instanceCount = 2;
    ctx.local!.pitch = -0.9;
    canopy.update(ctx);
    assert.equal(mesh.geometry, g);
  } finally {
    canopy.reset();
    vehicles.cars.delete(7);
  }
});

test('court and theatre performances progress from the objective clock and stop on player action', () => {
  for (const [index, id, phase, pairs] of [
    [
      5,
      'Watch the roll call',
      '',
      [
        [0, 'soup0'],
        [28, 'westDoor'],
      ],
    ],
    [
      7,
      'Watch the play',
      'play',
      [
        [0, 'script'],
        [15, 'truck'],
        [32, 'rim'],
      ],
    ],
    [
      8,
      'Wait for his keys',
      '',
      [
        [0, 'flask'],
        [4, 'stream'],
        [13, 'ring'],
      ],
    ],
    [
      9,
      'Hear the trial',
      'trial',
      [
        [0, 'judge'],
        [13, 'exhibit'],
      ],
    ],
  ] as const) {
    const m = missions[index],
      s = snapshot(m, id, phase),
      t = new Timeline();
    const before = s.tick;
    for (const [seconds, key] of pairs) {
      s.tick = before + seconds * 30;
      const f = read(t, m, s);
      assert.ok(keys(f).includes(key), id + ' ' + key);
      if (key === 'rim') {
        assert.ok(!keys(f).includes('truck'));
        assert.equal(f.notes.filter((n) => n.fall).length, 2);
      }
      if (key === 'ring') assert.ok(!keys(f).includes('stream'));
    }
    const next = snapshot(m, m.objectives[m.objectives.findIndex((o) => o.id === id) + 1].id);
    next.tick = s.tick + 1;
    const after = keys(read(t, m, next));
    for (const [, key] of pairs) assert.ok(!after.includes(key), id + ' stale ' + key);
  }
});

test('north scaffold uses a single awning and resets the fallen cloth', () => {
  const m = missions[9],
    t = new Timeline(),
    s = snapshot(m, 'Hear the trial', 'trial');
  const built = (events: SimEvent[] = []) => {
    const f = t.read(m, s, events);
    f.courtHeight = -25;
    common(f, null, 1);
    scores[m.id](f);
    return f;
  };
  const initial = built();
  assert.equal(initial.notes.find((n) => n.key === 'seat')!.position[1], -25);
  assert.ok(!keys(initial).includes('awning'));
  built([cue(m, 'awning/fall')]);
  s.tick += 30;
  assert.ok(keys(built()).includes('awning'));
  t.reset();
  assert.ok(!keys(built()).includes('awning'));
});

test('the boat reveals the bow and two branches of the split at a shallow downward pitch', () => {
  const m = missions[4],
    s = snapshot(m, 'Look through the glass');
  s.vehicles = [{ kind: 'glassBoat', position: [0, 0, 0], rotation: [0, 0, 0, 1] } as Snapshot['vehicles'][number]];
  const f = read(new Timeline(), m, s);
  assert.equal(f.notes.filter((n) => n.key.startsWith('split') && Math.abs(n.position[0]) > 2).length, 2);
  const st = snapshot(m, 'Let the shadow pass'),
    t = new Timeline();
  st.vehicles = s.vehicles;
  read(t, m, st);
  st.tick += 90;
  const crossing = read(t, m, st).notes.filter((n) => n.model === 'lakeShadow');
  assert.equal(crossing.length, 1);
  assert.ok(Math.abs(crossing[0].position[0]) > 3);
});

test('Alkek pull swings about one fixed point and the cut restores without a second bell', () => {
  const m = missions[11],
    s = snapshot(m, 'Cut the bell rope'),
    t = new Timeline();
  const base = read(t, m, s);
  const rope = base.notes.find((n) => n.key === 'rope')!;
  assert.ok(rope);
  const top = [rope.position[0] - 1.96 * Math.sin(rope.roll!), rope.position[1] + 1.96 * Math.cos(rope.roll!)];
  assert.ok(Math.abs(top[0] - m.areas.bell.center[0]) < 1e-5);
  assert.ok(Math.abs(top[1] - m.areas.bell.center[1] - 2.43) < 1e-5);
  assert.equal(base.notes.filter((n) => n.model === 'bronze').length, 1);
  s.props!.find((p) => p.id === 'silence')!.active = false;
  const late = read(new Timeline(), m, s);
  assert.ok(!keys(late).includes('rope') && !keys(late).includes('bellChain'));
  assert.ok(keys(late).includes('bronze'));
  assert.deepEqual(read(t, m, s, [cue(m, 'restore')]).notes, late.notes);
});

test('a flag cannot cover the chase camera at the reported west stand position', () => {
  const m = missions[3],
    s = snapshot(m, 'Keep the flag upright');
  const standard = read(new Timeline(), m, s).notes.find((n) => n.key === 'standard')!;
  assert.ok(Math.hypot(standard.position[0] - 1298.22, standard.position[2] + 208.65) > 2.4);
});

test('the dressing room restores the released jacket on the floor', () => {
  const m = missions[7],
    s = snapshot(m, 'Hold the dressing rooms'),
    t = new Timeline();
  const f = read(t, m, s);
  const jacket = f.notes.find((n) => n.key === 'jacket')!;
  assert.ok(jacket.position[1] - m.areas.dressingB.center[1] < 0.3);
  assert.equal(f.notes.filter((n) => n.key.startsWith('captive')).length, 3);
  assert.ok(!keys(f).includes('binding'));
});

test('set visibility follows wire edits and survives a reused map, omitted packet and checkpoint', async () => {
  const { SetState } = await import('../../src/client/stage/sets.ts');
  const state = new SetState(),
    calls: string[] = [];
  const host = {
    showSet: (slug: string, name: string) => calls.push('+' + slug + '/' + name),
    hideSet: (slug: string, name: string) => calls.push('-' + slug + '/' + name),
  };
  const map = { strahan: { prison: false, bleachers: true }, alkek: { monks: false }, other: { newSet: true } };
  state.applySets(map, host);
  assert.deepEqual(calls, ['-strahan/prison', '+strahan/bleachers', '-alkek/monks', '+other/newSet']);
  calls.length = 0;
  state.applySets(structuredClone(map), host);
  assert.equal(state.applySets(undefined, host).alkek.monks, false);
  assert.deepEqual(calls, []);
  map.strahan.prison = true;
  map.strahan.bleachers = false;
  state.applySets(map, host);
  assert.deepEqual(calls, ['+strahan/prison', '-strahan/bleachers']);
  state.reset();
  calls.length = 0;
  state.applySets(undefined, host);
  assert.deepEqual(calls, []);
  state.applySets(map, host);
  assert.deepEqual(calls, ['+strahan/prison', '-strahan/bleachers', '-alkek/monks', '+other/newSet']);
});

test('dressing is removed and restored by the same set booleans as the architecture', () => {
  for (const [index, id, phase, slug, set, key] of [
    [3, 'Keep the flag upright', '', 'stadium', 'tournament', 'standard'],
    [5, 'Watch the roll call', '', 'strahan', 'prison', 'soup0'],
    [6, 'Look at the dam', '', 'river-center', 'span-2', 'pin2'],
    [9, 'Hear the trial', 'trial', 'courthouse', 'trial', 'bench'],
    [9, 'Hear the trial', 'trial', 'courthouse', 'awning', 'stay'],
    [11, 'Slip past the bell', '', 'alkek', 'monks', 'scribe-14-21'],
    [13, 'Turn the trebuchets', '', 'quad-grounds', 'wall', 'wallwest0'],
  ] as const) {
    const m = missions[index],
      s = snapshot(m, id, phase);
    for (const visible of [true, false, true]) {
      s.heroSets = { [slug]: { [set]: visible } };
      assert.equal(keys(read(new Timeline(), m, s)).includes(key), visible, key);
    }
  }
});

test('late joins reacquire an in-progress script from dialogue or a timed signal without replaying speech', () => {
  const [theatre, square] = [missions[7], missions[9]];
  for (const [m, id, phase, second, signal] of [
    [theatre, 'Watch the play', 'play', 30, 'play/deaths'],
    [square, 'Hear the trial', 'trial', 19, 'trial/lamp'],
  ] as const) {
    const s = snapshot(m, id, phase),
      clock = new Timeline();
    read(clock, m, s);
    s.tick += 30;
    const action = m.objectives
      .find((o) => o.id === id)!
      .triggers!.find((t) => t.after === second)!
      .actions.find((a) => 'line' in a)!;
    assert.ok('line' in action);
    const aligned = read(clock, m, s, [{ type: 'line', speaker: action.speaker, id: action.line }]);
    assert.equal(aligned.elapsed, second);
    assert.equal(aligned.age(signal), second - (phase === 'play' ? 30 : 12));
    assert.ok(!keys(aligned).includes('truck'));
    s.tick += 45;
    assert.equal(read(clock, m, s).elapsed, second + 1.5);
    clock.reset();
    assert.ok(!read(clock, m, s, [cue(m, 'restore')]).has(signal));
  }
});

test('the civilian wrist solves for a world grip on a rotated character without stretching', async () => {
  const { reach } = await import('../../src/client/stage/reach.ts');
  const T = await import('three/webgpu');
  await wardrobe(
    Uint8Array.from(readFileSync(new URL('../../src/client/stage/company.bin.gz', import.meta.url))).buffer,
  );
  const a = performer('owner'),
    mesh = a.mesh;
  mesh.position.set(136, -3.73, 67);
  mesh.rotation.y = -1.16;
  a.animate('read', 4.61, false);
  for (const side of [-1, 1] as const) {
    const target = mesh.localToWorld(new T.Vector3(side * 0.21, 1.29, -0.397));
    reach(mesh, side, target.toArray());
    const wrist = mesh.skeleton.bones[side === 1 ? 16 : 9],
      finger = wrist.children[0];
    const grip = wrist.localToWorld(finger.position.clone().setLength(0.07));
    assert.ok(grip.distanceTo(target) < 0.005, grip.distanceTo(target).toFixed(3));
    const before = wrist.position.length();
    reach(mesh, side, [1000, 1000, 1000]);
    assert.equal(wrist.position.length(), before);
    assert.ok(wrist.quaternion.toArray().every(Number.isFinite));
  }
  mesh.skeleton.dispose();
});

test('leaving the pub on the lamp tick keeps the lit bulb, then restores it with the hand lowered', () => {
  const m = missions[9],
    t = new Timeline(),
    s = snapshot(m, 'Read the charges');
  const exit = read(t, m, s, [cue(m, 'pub/lamp')]);
  assert.ok(exit.notes.find((n) => n.key === 'witness')?.rightHand);
  assert.equal(exit.notes.find((n) => n.key === 'bulb')?.model, 'headlamp');
  const join = read(new Timeline(), m, s);
  assert.equal(join.notes.find((n) => n.key === 'bulb')?.model, 'headlamp');
  assert.equal(join.notes.find((n) => n.key === 'witness')?.rightHand, undefined);
});

test('delivery opens the hatch on the replacement vehicle at the live catch', () => {
  const m = missions[10],
    s = snapshot(m, 'Open the trunk');
  const point = s.props!.find((p) => p.id === 'latch')!.position;
  s.vehicles = [
    { id: 7, kind: 'sedan', position: [0, 0, 0], health: 0, occupants: [] },
    { id: 8, kind: 'suburban', position: point, rotation: [0, 0, 0, 1], health: 100, occupants: [] },
  ] as unknown as Snapshot['vehicles'];
  assert.equal(read(new Timeline(), m, s).cargo?.id, 8);
});
