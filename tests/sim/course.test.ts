import { MOST_MISSED } from '../../src/shared/constants.ts';
import { gait } from '../../src/shared/gait.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explode } from '../../src/sim/combat.ts';
import { Predictor } from '../../src/client/core/predict.ts';
import { quantizeInput } from '../../src/shared/codec.ts';
import { Course, type CourseDef, type CourseState } from '../../src/shared/course.ts';
import { HANG } from '../../src/shared/stunts.ts';
import { Button as B, type InputFrame, type PlayerState, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { Game, type Mission } from '../../src/sim/index.ts';
import { World } from '../../src/sim/world.ts';
import { arena, building, config, wall } from './arenas.ts';
import { wired } from './wire.ts';

const still: InputFrame = { seq: 0, buttons: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 };
type Hand = (tick: number, g: Game) => Partial<InputFrame>;

/**
 * The first player as he plays online: his own machine predicts, his frames take 75 ms to the host and the answer 75 ms
 * back, all through the real codec. Returns the largest correction, once everything has settled.
 */
function online(course: CourseDef, start: Vec3, ticks: number, hand: Hand, mission: Partial<Mission> = {}, others: Record<number, Hand> = {}) {
  const g = new Game(config(5, 1 + Object.keys(others).length), { mission: arena({ start, course, ...mission }) }),
    step = wired(g), mirror = new World(), predictor = new Predictor(mirror);
  mirror.course = new Course(course);
  const up: InputFrame[] = [], down: { me: PlayerState; course: CourseState }[] = [], log: SimEvent[] = [], kinds = new Set<string>(), path: Vec3[] = [];
  let worst = 0, worstAt = 0;
  for (let t = 1; t <= ticks; t++) {
    const frame = quantizeInput({ ...still, ...hand(t, g), seq: t });
    predictor.step(frame);
    up.push(frame);
    if (up.length > 2) g.input(0, up.shift()!);
    for (const [id, other] of Object.entries(others)) g.input(Number(id), { ...still, ...other(t, g), seq: t });
    const packet = step();
    log.push(...structuredClone(packet.events));
    down.push(structuredClone({ me: packet.players[0], course: packet.world.course! }));
    if (down.length > 2) {
      const { me, course: state } = down.shift()!;
      mirror.course.state = state;
      predictor.answer(me);
      // His own machine lets a man fall on until it hears that he is dead.
      if (t > 8 && me.stance !== 'dead' && predictor.lastError > worst) [worst, worstAt] = [predictor.lastError, t];
    }
    if (predictor.current?.stunt) kinds.add(predictor.current.stunt.kind);
    path.push([...g.s.players[0].position]);
  }
  if (process.env.SHOW) console.log('# worst', worst.toFixed(3), 'at', worstAt);
  return { g, me: g.s.players[0], guess: predictor.current!, worst, worstAt, log, kinds, path };
}
/** A slab as a floor at height 0, 10 m wide, over nothing. */
const floor = (keys: CourseDef['pieces'] extends (infer P)[] | undefined ? P extends { keys: infer K } ? K : never : never) =>
  ({ id: 'floor', at: [0, 20, 0] as Vec3, blocks: [{ at: [0, -0.2, 0] as Vec3, half: [5, 0.2, 8] as Vec3 }], keys });
/** A tower 6 m deep whose roof is at 20 m, and a second one 4 m further on. Its lips face each other. */
const gap: CourseDef = {
  pieces: [
    { id: 'here', at: [0, 20, 5], blocks: [{ at: [0, -5, 0], half: [4, 5, 5] }], keys: [] },
    { id: 'there', at: [0, 20, -8], blocks: [{ at: [0, -5, 0], half: [4, 5, 4] }], keys: [] },
  ],
  edges: [
    { id: 'near', a: [-4, 20, 0], b: [4, 20, 0], out: [0, -1] },
    { id: 'far', a: [-4, 20, -4], b: [4, 20, -4], out: [0, 1] },
  ],
};

test('a piece is where its definition says, at any tick, and a carried point keeps its place on it', () => {
  const c = new Course({ pieces: [{ ...floor([{ t: 2, turn: [0.3, 0.5, 0], move: [1, -2, 0], ease: 'fall' }]) }] });
  c.state.starts[0] = 10;
  assert.deepEqual(c.pose(0, 5).p, [0, 20, 0]);
  const at: Vec3 = [2, 20, -3];
  for (c.now = 11; c.now <= 80; c.now++) c.carry(0, at);
  const end = c.pose(0, 80), want = [end.r[0] * 2 + end.r[6] * -3 + end.p[0], end.r[1] * 2 + end.r[7] * -3 + end.p[1], end.r[2] * 2 + end.r[8] * -3 + end.p[2]];
  at.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-6));
  assert.ok(end.p[1] === 18 && at[1] > 18, 'positive pitch lifts the end at -z');
  c.now = 80;
  assert.ok(Math.abs(c.top(at[0], at[2], 99) - at[1]) < 1e-6);
  assert.equal(c.ray(at[0], 30, at[2], 0, -1, 0, 50), 0);
  assert.ok(Math.abs(30 - c.distance - at[1]) < 1e-6);
});

test('he jumps short, catches the far lip, hangs, moves along and pulls himself up', () => {
  // By where he is and not by ticks, so that it holds for any walk: a run-up, off a metre too early, and when he hangs a second to the side.
  let hung = 0;
  const run = online(gap, [0, 20, 7], 260, (t, g) => {
    const p = g.s.players[0], z = p.position[2];
    if (p.stunt?.kind === 'hang' && !hung) hung = t;
    // The old walk was so fast that a jog is enough for that.
    if (!hung) return { moveY: z > -4 ? 1 : 0, buttons: gait.on ? B.sprint | (z < 1.9 && z > 1 ? B.jump : 0) : z < 1 && z > 0.2 ? B.jump : 0 };
    return t < hung + 30 ? { moveX: 1 } : { moveY: p.stunt || z > -4.6 ? 1 : 0 };
  });
  assert.ok(run.kinds.has('hang') || run.kinds.has('pull'), [...run.kinds].join());
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
  assert.ok(run.me.position[1] === 20 && run.me.position[2] < -4, run.me.position.join());
  assert.equal(run.me.stunt, undefined);
});

/** Hangs from the near lip, with his face to the wall at +z. */
const hanging = (t: number, g?: Game): Partial<InputFrame> => (t < 40 && (g ? g.s.players[0].position[2] > -0.12 && !g.s.players[0].stunt : t < 14) ? { yaw: 0, moveY: 0.4 } : { yaw: Math.PI });
const wide: CourseDef = { ...gap, edges: gap.edges!.map((e) => (e.id === 'near' ? { ...e, reach: 2.5 } : e)) };

test('stepping off he catches the lip behind him, stays 2 m below it, shoots with one hand and drops', () => {
  const run = online(wide, [0, 20, 0.4], 200, (t, g) =>
    t < 60 ? hanging(t, g) : t < 120 ? { yaw: 0, weaponSlot: 1, buttons: t % 8 < 4 ? B.fire : 0 } : t === 125 ? { yaw: Math.PI, buttons: B.crouch } : { yaw: Math.PI });
  const [x, y, z] = run.path[110];
  assert.ok(Math.abs(y - 20 + HANG) < 0.01 && Math.abs(z + 0.34) < 0.01, [x, y, z].join());
  const shots = run.log.filter((e) => e.type === 'shot');
  assert.ok(shots.length >= 4 && shots.every((e) => e.type === 'shot' && e.weapon === 'pistol'), String(shots.length));
  const aims = shots.map((e) => (e.type === 'shot' ? Math.atan2(-e.direction[0], -e.direction[2]) : 0));
  assert.ok(Math.max(...aims) - Math.min(...aims) > 0.01, 'his aim swings');
  assert.ok(run.me.position[1] < 10, 'he let go');
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('where hanging has no use he pulls himself up unasked, even while he aims', () => {
  const climbs: CourseDef = { ...wide, edges: wide.edges!.map((e) => ({ ...e, climbs: 0.9 })) };
  const run = online(climbs, [0, 20, 0.4], 130, (t, g) => (t < 45 ? hanging(t, g) : { yaw: 0, weaponSlot: 1, buttons: B.aim }));
  assert.ok(run.kinds.has('hang') && run.kinds.has('pull'), [...run.kinds].join());
  assert.ok(run.me.position[1] === 20 && run.me.position[2] > 0 && !run.me.stunt, run.me.position.join());
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('and if something stands above him, he goes on hand over hand to where there is room', () => {
  const desk = { id: 'desk', at: [0.3, 20, 0.5] as Vec3, late: true as const, blocks: [{ at: [0, 0.6, 0] as Vec3, half: [0.8, 0.6, 0.45] as Vec3 }], keys: [] };
  const blocked: CourseDef = { ...wide, pieces: [...wide.pieces!, desk], edges: wide.edges!.map((e) => ({ ...e, climbs: 0.9 })) };
  const run = online(blocked, [0, 20, 0.4], 220, (t, g) => (t < 45 ? hanging(t, g) : { yaw: 0, weaponSlot: 1, buttons: B.aim }), { setup: [{ piece: 'desk', do: 'start', in: 1 }] });
  assert.ok(run.kinds.has('hang') && run.kinds.has('pull'), [...run.kinds].join());
  assert.ok(run.me.position[1] === 20 && run.me.position[0] < -0.6 && !run.me.stunt, 'the nearer side: ' + run.me.position.join());
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('he jumps from one lip to the next, and up again', () => {
  const run = online(wide, [0, 20, 0.4], 170, (t, g) =>
    t < 60 ? hanging(t, g) : t < 100 ? { yaw: 0, moveY: 1, buttons: t === 62 ? B.jump : 0 } : { yaw: 0, moveY: t < 130 ? 1 : 0 });
  assert.ok(run.kinds.has('leap') && run.kinds.has('pull'), [...run.kinds].join());
  assert.ok(run.me.position[1] === 20 && run.me.position[2] < -4, run.me.position.join());
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('a floor tips: he slides and shoots, scrambles up again, and men and desks go down', () => {
  const course: CourseDef = {
    pit: 0,
    pieces: [{ ...floor([{ t: 1.5, turn: [0, -0.25, 0] }, { t: 3, turn: [0, -0.62, 0] }]), loose: [{ model: 'desk', at: [2, 0, 2], half: [0.8, 0.4, 0.4] }] }],
  };
  const mission: Partial<Mission> = { setup: [{ spawn: { unit: 'levy', at: [-3, 20, -3], count: 3, fixed: true } }, { piece: 'floor', do: 'start' }] };
  const run = online(course, [0, 20, 3], 260, (t) => {
    return t < 130 ? { buttons: t > 60 && t % 6 < 3 ? B.fire : 0, weaponSlot: 1 } : { yaw: Math.PI, moveY: 1, buttons: B.sprint };
  }, mission);
  // The last of them may still be on his way down.
  for (let t = 0; t < 60; t++) run.log.push(...run.g.tick().events);
  assert.ok(run.kinds.has('skid'), [...run.kinds].join());
  assert.ok(run.log.some((e) => e.type === 'shot' && e.weapon === 'pumpShotgun'), 'with any weapon');
  assert.ok(run.path[129][2] < 0.5, 'he slid towards -z: ' + run.path[129].join());
  assert.ok(run.path[259][2] > run.path[135][2] + 2, 'and climbed again: ' + run.path[259].join());
  assert.ok(run.log.filter((e) => e.type === 'soldierDeath' && e.cause === 'fall').length >= 2, 'the men fell, but for one who may hold on');
  assert.ok(run.g.world.course!.loose(0, run.g.s.time)[0].off > 0, 'so did the desk');
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('loose things that slide into a corner lie beside each other, not in each other', () => {
  const half: Vec3 = [0.8, 0.4, 0.4], piece = floor([{ t: 1.5, turn: [0, -0.6, 0] }]);
  // Three desks in a row down the slope, a chair under the last one, and a wall that stops the first.
  const loose = [0.5, 2, 3.5].map((z) => ({ model: 'desk', at: [2, 0, z] as Vec3, half })), chair = { model: 'chair', at: [2, 0, 3.1] as Vec3, half: [0.25, 0.5, 0.25] as Vec3, grip: 0.14 };
  const course = new Course({ pieces: [{ ...piece, blocks: [...piece.blocks, { at: [2, 0.5, -2], half: [2, 0.5, 0.1] }], loose: [...loose, chair] }] });
  course.state.starts[0] = 1;
  for (let t = 1; t < 240; t++) {
    const now = course.loose(0, t);
    for (let a = 0; a < 3; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(now[a].at[0] - now[b].at[0], now[a].at[2] - now[b].at[2]) > 1, `desks ${a} and ${b} in each other at tick ${t}`);
  }
  assert.ok(course.loose(0, 239)[2].at[2] < 2.5, 'and they did slide');
});

test('he jumps from a sinking slab to one that rises, and takes its speed with him', () => {
  const slab = (id: string, z: number, move: Vec3) => ({ id, at: [0, 20, z] as Vec3, blocks: [{ at: [0, -0.2, 0] as Vec3, half: [2, 0.2, 2] as Vec3 }], keys: [{ t: 4, move, ease: 'linear' as const }] });
  const run = online({ pieces: [slab('a', 0, [0, -3, 0]), slab('b', -6, [0, -2, 0])] }, [0, 20, 1.7], 120,
    (t, g) => { const z = g.s.players[0].position[2]; return t < 45 ? {} : { moveY: z > -5 ? 1 : 0, buttons: B.sprint | (z < -1.2 && z > -2 ? B.jump : 0) }; },
    { setup: [{ piece: 'a', do: 'start' }, { piece: 'b', do: 'start' }] });
  const c = run.g.world.course!;
  assert.equal(c.under(run.me.position, run.g.s.time), 1, run.me.position.join());
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('a wave carries him off, he steers a little, and comes up at the end', () => {
  const course: CourseDef = { lines: [{ id: 'wave', kind: 'sweep', points: [[0, 0, 0], [0, 0, -20], [15, 0, -30]], speed: 8 }] };
  const run = online(course, [0, 0, 1], 200, (t) => (t > 40 && t < 80 ? { moveX: 1 } : {}), { objectives: [{ id: 'o', kind: 'survive', seconds: 999, triggers: [{ after: 1, actions: [{ sweep: 'wave' }] }] }] });
  // It lets go of him at its end, and he gets up like anybody who lies there (bodies.ts).
  assert.ok(run.kinds.has('swept') && !run.kinds.has('rise'));
  assert.ok(Math.hypot(run.me.position[0] - 15, run.me.position[2] + 30) < 2.6, run.me.position.join());
  assert.equal(run.me.stunt, undefined);
  assert.ok(run.worst < 0.1, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('whoever climbs down a ladder walks away from its foot, whichever way he goes, and whoever falls past it still catches it', () => {
  // The way of the watch tower in mission 4: it begins a step before the wall and a hand above the ground.
  const climb: CourseDef = {
    pieces: [{ id: 'wall', at: [0, 0, -6], blocks: [{ at: [0, 3, -2], half: [4, 3, 2] }], keys: [] }],
    lines: [{ id: 'rungs', kind: 'climb', out: [0, 1], speed: 2.5, points: [[0, 0.2, -5.1], [0, 0.2, -5.6], [0, 6, -5.6], [0, 6, -6.8]] }],
  };
  const ways: Record<string, (t: number) => Partial<InputFrame>> = {
    'backwards': () => ({ moveY: -1 }),
    'turned round': () => ({ yaw: Math.PI, moveY: 1 }),
    'turned round, sprinting': () => ({ yaw: Math.PI, moveY: 1, buttons: B.sprint }),
    'backwards and to the side': () => ({ moveY: -0.7, moveX: 0.7 }),
    'jumping': (t) => ({ moveY: -1, buttons: t % 10 < 2 && t < 220 ? B.jump : 0 }),
  };
  for (const [name, way] of Object.entries(ways)) {
    const run = online(climb, [0, 0, -4], 260, (t) => (t < 80 ? { moveY: 1 } : t < 160 && name !== 'jumping' ? { moveY: -1 } : way(t)));
    assert.ok(run.path.some((p) => p[1] > 2), name + ': was up there');
    assert.ok(!run.me.stunt && run.me.position[1] < 0.05 && Math.hypot(run.me.position[0], run.me.position[2] + 5.1) > 1.2, `${name}: ${run.me.position.join()} ${run.me.stunt?.kind}`);
    assert.ok(run.worst < 0.05, `${name}: corrected by ${run.worst} m at ${run.worstAt}`);
  }
  const falls = online(climb, [0, 4, -5.2], 40, () => ({ moveY: 1 }));
  assert.ok(falls.kinds.has('climb'), 'pressing towards it he catches it in the air');
});
test('climbing a wall and squeezing through a gap', () => {
  const climb: CourseDef = {
    pieces: [{ id: 'wall', at: [0, 0, -6], blocks: [{ at: [0, 3, -2], half: [4, 3, 2] }], keys: [] }],
    lines: [{ id: 'pipe', kind: 'climb', out: [0, 1], points: [[0, 0, -5.6], [0, 5.9, -5.6], [0, 6, -6.6]] }],
  };
  const up = online(climb, [0, 0, -4], 260, (_, g) => ({ moveY: g.s.players[0].position[2] > -6.8 ? 1 : 0 }));
  assert.ok(up.kinds.has('climb') && up.me.position[1] === 6, up.me.position.join());
  assert.ok(up.worst < 0.05, `corrected by ${up.worst} m at ${up.worstAt}`);
  const slot = online({ lines: [{ id: 'gap', kind: 'squeeze', points: [[0, 0, -2], [0, 0, -5]] }] }, [0, 0, 0], 220, () => ({ moveY: 1 }));
  assert.ok(slot.kinds.has('squeeze') && slot.me.position[2] < -5);
  assert.ok(slot.path.findIndex((p) => p[2] < -5) - slot.path.findIndex((p) => p[2] < -2) > 90, 'slowly');
  assert.ok(slot.worst < 0.05, `corrected by ${slot.worst} m at ${slot.worstAt}`);
});

test('a gap that begins beside him draws him in at a quick step, not in one pull', () => {
  const slot = online({ lines: [{ id: 'gap', kind: 'squeeze', points: [[0, 0, -2], [0, 0, -5]] }] }, [0.5, 0, 0], 220, () => ({ moveY: 1 }));
  assert.ok(slot.kinds.has('squeeze') && slot.me.position[2] < -5);
  const most = Math.max(...slot.path.slice(1).map((p, i) => Math.hypot(p[0] - slot.path[i][0], p[2] - slot.path[i][2])));
  assert.ok(most < 0.17, `${most} m in one tick`);
  assert.ok(slot.worst < 0.05, `corrected by ${slot.worst} m at ${slot.worstAt}`);
});

test('whoever catches a lip is braked by his arms and drawn up to it, he is not there in one tick', () => {
  for (const [name, start, how] of [['stepping off', [0, 20, 0.4], hanging], ['falling past it', [0, 22, -1], () => ({})]] as [string, Vec3, typeof hanging][]) {
    let was: Vec3 | null = null, v: Vec3 | null = null, hard = 0, fast = 0, deep = 0, took = -1; const told: string[] = [];
    const run = online(wide, start, 90, (t, g) => {
      const p = g.s.players[0], now = [...p.position] as Vec3, h = p.stunt?.kind === 'hang' ? p.stunt.t : -1;
      if (was) { const w = now.map((q, i) => (q - was![i]) * 30) as Vec3; if (v && h >= 1) { const c = Math.hypot(...w.map((q, i) => q - v![i])); if (h > 1) hard = Math.max(hard, c); fast = Math.max(fast, Math.hypot(...w)); deep = Math.max(deep, 20 - HANG - now[1]); if (h < 40) told.push(Math.hypot(...w).toFixed(1)); if (took < 0 && Math.abs(now[1] - 20 + HANG) < 0.02 && Math.abs(now[2] + 0.34) < 0.02) took = h; } v = w; } was = now;
      return how(t, g);
    });
    const n = `${name}: ${fast.toFixed(1)} m/s, changes by ${hard.toFixed(1)} a tick, ${deep.toFixed(2)} m too deep, there after ${took} ticks; ${told.slice(0, 22).join(' ')}`; if (process.env.SAY) console.log(n);
    assert.ok(run.kinds.has('hang') && took > 0 && took < 24, n); assert.ok(hard < 4 && fast < 8 && deep < 0.2, n); assert.ok(run.worst < 0.1, `${n}: corrected by ${run.worst} m`);
  }
});
test('held and lifted: feet on what is there, two heaves of two metres a second at most, a moment for the knee', () => {
  for (const [name, ground] of [['over nothing', 0], ['over a heap, 2 m under the lip', 18]] as const) {
    const heap = ground ? [{ id: 'heap', at: [0, ground, -2], blocks: [{ at: [0, -1, 0], half: [4, 1, 1.99] }], keys: [] }] as CourseDef['pieces'] : [];
    const course: CourseDef = { ...gap, pieces: [gap.pieces![0], ...heap!], edges: [{ ...gap.edges![0], hand: 'lee', alone: false }] };
    let fast = 0, low = 99, still = 0, ticks = 0, was = 0;
    const run = online(course, [0, 20, 0.4], 220, (t, g) => {
      const p = g.s.players[0], y = p.position[1], k = p.stunt?.kind;
      if (k === 'held' || k === 'lift') low = Math.min(low, y);
      if (k === 'lift' && p.stunt!.t > 1) { ticks++; const v = (y - was) * 30; fast = Math.max(fast, v); if (v < 0.3 && y > 18.5 && y < 19.6) still++; }
      was = y; return hanging(t, g);
    }, { setup: [{ person: 'lee', kind: 'neighbour', at: [2, 20, 4] }] });
    const n = `${name}: ${fast.toFixed(2)} m/s, lowest ${low.toFixed(2)}, ${still} ticks still, ${ticks} in all`;
    assert.ok(run.kinds.has('held') && run.kinds.has('lift'), [...run.kinds].join()); assert.ok(fast < 2.2 && still >= 3 && ticks < 48, n);
    assert.ok(low >= ground - 0.01 && low < 18.01, n); assert.ok(run.me.position[1] === 20 && !run.me.stunt, n + run.me.position.join()); assert.ok(run.worst < 0.3, `${n}: corrected by ${run.worst} m`);
  }
});
test('alone, a neighbour takes his wrist and pulls him up, though he needs a hand', () => {
  const course: CourseDef = { ...gap, edges: [{ ...gap.edges![0], hand: 'lee', alone: false }] };
  const run = online(course, [0, 20, 0.4], 150, hanging, { setup: [{ person: 'lee', kind: 'neighbour', at: [2, 20, 4] }] });
  assert.ok(run.kinds.has('held') && run.kinds.has('lift'), [...run.kinds].join());
  assert.ok(run.me.position[1] === 20 && run.me.position[2] > 0, run.me.position.join());
  assert.equal(run.g.s.people[0].grip, undefined);
  assert.ok(run.log.some((e) => e.type === 'mission' && e.phase === 'hand/near'));
  assert.ok(run.worst < 0.4, `corrected by ${run.worst} m at ${run.worstAt}`);
});

test('a friend does the same, and may let go', () => {
  const course: CourseDef = { ...wide, edges: [{ ...wide.edges![0], alone: false }] };
  const beside = (g: Game) => (g.s.players[1].position = [0, 20, 0.5]);
  const run = online(course, [0, 20, 0.4], 130, hanging, {}, { 1: (t, g) => (t < 50 ? (beside(g), {}) : { buttons: B.use }) });
  assert.ok(run.kinds.has('held') && run.kinds.has('lift'), [...run.kinds].join());
  assert.equal(run.me.position[1], 20);
  assert.equal(run.g.s.players[1].stunt, undefined);
  const loose = online(course, [0, 20, 0.4], 90, hanging, {}, { 1: (t, g) => (t < 50 ? (beside(g), {}) : t < 62 ? { buttons: B.use } : {}) });
  assert.equal(loose.me.stunt?.kind, 'hang');
});

test('whoever helps walks up to the lip, he is not there in one tick', () => {
  const rolls: CourseDef = { ...wide, pieces: wide.pieces!.map((p) => ({ ...p, keys: [{ t: 0, at: p.at }, { t: 20, at: [p.at[0] + 120, p.at[1], p.at[2]] }] })), edges: [{ ...wide.edges![0], on: 'here', a: [-4, 0, -5], b: [4, 0, -5], alone: false }] };
  for (const [name, course, start] of [['still', { ...wide, edges: [{ ...wide.edges![0], alone: false }] }, false], ['it drives', rolls, true]] as [string, CourseDef, boolean][]) {
    let last: Vec3 | undefined, most = 0, far = 0, near = 9, grips = 0;
    const run = online(course, [0, 20, 0.4], 150, hanging, {}, { 1: (t, g) => {
      const q = g.s.players[1], c = g.world.course!, on = c.pose(c.piece('here')).p, own = q.position.map((v, i) => v - on[i]) as Vec3;
      if (start && t === 44) g.runtime.act({ piece: 'here', do: 'start' });
      if (t < 60) { q.position = [on[0] + 1.2, 20, on[2] - 3.65]; return {}; }
      if (q.stunt?.kind === 'grip') {
        const e = c.edge(q.stunt.on), off = (q.position[0] - e.a[0]) * e.ox + (q.position[2] - e.a[2]) * e.oz;
        grips++;
        near = Math.min(near, Math.abs(off + 0.35));
        if (last) { most = Math.max(most, Math.hypot(...own.map((v, i) => v - last![i]))); far = Math.max(far, Math.abs(q.velocity[0] - c.speedAt(c.piece('here'), q.position)[0])); }
      }
      last = own;
      return { buttons: B.use };
    } });
    assert.ok(grips > 20 && near < 0.1, `${name}: he gets there: ${grips} ticks, ${near.toFixed(2)} m off`);
    assert.ok(most < 0.16 && far < 5, `${name}: ${most.toFixed(3)} m in one tick, ${far.toFixed(1)} m/s against the floor`);
    assert.ok(run.kinds.has('lift') && run.me.position[1] > 19.9, `${name}: ${[...run.kinds].join()} ${run.me.position.join()}`);
  }
});

test('somebody of the story hangs there, and a player saves him', () => {
  const g = new Game(config(), { mission: arena({ start: [0, 20, 0.6], course: gap, setup: [{ person: 'lee', kind: 'neighbour', at: [0, 20, 3] }, { person: 'lee', hang: 'near' }] }) });
  g.tick();
  assert.ok(g.s.people[0].position[1] < 18.1);
  assert.equal(g.s.players[0].use, 'help');
  const phases: string[] = [];
  for (let t = 0; t < 60; t++) {
    g.input(0, { ...still, buttons: B.use });
    for (const e of g.tick().events) if (e.type === 'mission') phases.push(e.phase);
  }
  assert.ok(g.s.people[0].position[1] === 20 && !g.s.people[0].hang, 'he is up');
  assert.ok(phases.includes('hand/near'));
});

test('he ducks before a beam, a slab that has come down and a low door, but not before a table', () => {
  const box = (at: Vec3, half: Vec3): CourseDef => ({ pieces: [{ id: 'box', at, blocks: [{ at: [0, 0, 0], half }], keys: [{ t: 1, move: [0, -1.5, 0] }] }] });
  const setup: Mission['setup'] = [{ piece: 'box', do: 'start' }];
  const beam = online(box([0, 3.17, -4], [2, 0.3, 0.6]), [0, 0, 1], 150, (t) => (t < 50 ? {} : { moveY: 1, moveX: 0.6, buttons: B.sprint }), { setup });
  assert.ok(beam.me.position[2] < -6, 'under 1.37 m: ' + beam.me.position);
  assert.equal(beam.me.stance, 'stand', 'and upright again behind it');
  assert.ok(beam.worst < 0.05, `corrected by ${beam.worst} m`);
  const table = online(box([0, 2.1, -4], [2, 0.3, 0.6]), [0, 0, 1], 150, (t) => (t < 50 ? {} : { moveY: 1 }), { setup });
  assert.ok(table.me.position[2] > -3.2 && table.me.stance === 'stand', table.me.position.join() + table.me.stance);
  const low = new Game(config(), { mission: arena({ start: [0, 0, 2] }), buildings: [building(wall([0, 1.5, 0], [3, 1.5, 0.09], { opening: [-0.5, -1.5, 0.5, 0] }))] });
  for (let t = 0; t < 60; t++) { low.input(0, { ...still, moveY: 1 }); low.tick(); }
  assert.ok(low.s.players[0].position[2] < -2, 'a door 1.5 m high: ' + low.s.players[0].position);
  const slab = new Game(config(), { mission: arena({ course: box([0, 5, -4], [1, 1, 1]), start: [0, 0, 9] }) }), before = slab.world.revision;
  slab.runtime.act({ piece: 'box', do: 'remove' });
  for (let t = 0; t < 13; t++) slab.tick();
  assert.ok(slab.world.revision > before, 'and plans are made anew');
});

test('shot while he hangs he falls, and below the pit he is dead', () => {
  const g = new Game(config(5, 2), { mission: arena({ start: [0, 20, 0.4], course: { ...wide, pit: 5 } }) }), p = g.s.players[0];
  for (let t = 1; t < 50; t++) { g.input(0, { ...still, ...hanging(t, g) }); g.tick(); }
  assert.equal(p.stunt?.kind, 'hang');
  p.health = 0;
  p.stance = 'downed';
  for (let t = 0; t < 60; t++) g.tick();
  assert.equal(p.stunt, undefined);
  assert.equal(p.stance, 'dead');
});

test('whatever anybody presses on moving ground, both machines agree and nobody is stuck in a slab', () => {
  const course: CourseDef = {
    pit: 2,
    pieces: [
      { id: 'a', at: [0, 20, 4], blocks: [{ at: [0, -0.3, 0], half: [5, 0.3, 4] }, { at: [3, 1, 0], half: [0.4, 1, 2] }], keys: [{ t: 3, turn: [0, -0.5, 0.2], move: [0, -1, 0] }, { t: 6, turn: [0.4, 0.3, -0.3], move: [1, 1, 0], ease: 'fall' }, { t: 9 }] },
      { id: 'b', at: [0, 20, -6], blocks: [{ at: [0, -0.3, 0], half: [5, 0.3, 4] }], keys: [{ t: 4, turn: [0, 0.6, 0], move: [0, 2, 0] }, { t: 9, turn: [0, 0, 0] }] },
      { id: 'roof', at: [0, 26, 4], blocks: [{ at: [0, 0, 0], half: [5, 0.5, 4] }], keys: [{ t: 5, move: [0, -5.6, 0] }, { t: 7 }] },
    ],
    edges: [
      { id: 'ea', on: 'a', a: [-5, 0, -4], b: [5, 0, -4], out: [0, -1], reach: 1.4 },
      { id: 'eb', on: 'b', a: [-5, 0, 4], b: [5, 0, 4], out: [0, 1], reach: 1.4 },
    ],
  };
  for (let seed = 1; seed <= 12; seed++) {
    let n = seed * 7919, hold: Partial<InputFrame> = {};
    const random = () => ((n = (Math.imul(n, 48271) >>> 0) % 2147483647) / 2147483647);
    const run = online(course, [-1, 20, 4], 300, (t) => {
      if (t % 9 === 1) hold = { moveX: random() * 2 - 1, moveY: random() * 2 - 0.6, yaw: random() * 6.2 - 3.1, buttons: (random() < 0.4 ? B.jump : 0) | (random() < 0.5 ? B.sprint : 0) | (random() < 0.1 ? B.crouch : 0) | (random() < 0.3 ? B.aim : 0) | (random() < 0.1 ? B.dive : 0) };
      return hold;
    }, { setup: ['a', 'b', 'roof'].map((piece) => ({ piece, do: 'start' as const })) });
    assert.ok(run.path.flat().every(Number.isFinite));
    assert.ok(run.worst < 0.8, `seed ${seed}: corrected by ${run.worst} m at ${run.worstAt}`);
    const c = run.g.world.course!, [x, y, z] = run.me.position;
    c.now = run.g.s.time;
    assert.ok(run.me.stunt || run.me.stance === 'dead' || c.overlap(x, y, z, 0.31, 1.29) < 0.1, `seed ${seed}: stuck at ${run.me.position}`);
  }
});

test('the dead slide with the floor they lie on, and do not stay in the air when it is gone', () => {
  const g = new Game(config(), { mission: arena({ start: [0, 20, 6], course: { pieces: [{ ...floor([{ t: 1, turn: [0, -0.7, 0] }]), then: { keys: [{ t: 1, turn: [0, -0.7, 0] }], cues: [{ t: 1, what: 'break' }] } }] }, setup: [{ spawn: { unit: 'levy', at: [0, 20, 2], count: 2, fixed: true } }] }) }), b = g.s.army.view;
  g.tick();
  g.s.army.hp.fill(0, 0, 2);
  g.runtime.act({ piece: 'floor', do: 'start' });
  for (let t = 0; t < 45; t++) g.tick();
  assert.ok(b.z[0] < 1 && b.y[0] < 20.2 && b.y[0] > 10, `${b.y[0]}, ${b.z[0]}`);
  g.runtime.act({ piece: 'floor', do: 'then' });
  for (let t = 0; t < 200; t++) g.tick();
  assert.ok(Math.abs(b.y[0]) < 0.01 && Math.abs(b.y[1]) < 0.01, 'on the ground');
});

test('a man at rest whom the floor throws off gets up again, and whoever was made passive on purpose stays so', () => {
  const g = new Game(config(), { mission: arena({ start: [0, 0, 60], course: { pieces: [floor([{ t: 1.5, turn: [0, -0.7, 0] }])] }, setup: [
    { spawn: { unit: 'levy', at: [-2, 20, 2], count: 1, fixed: true, pose: 'sit' } }, { spawn: { unit: 'levy', at: [2, 20, 2], count: 1, fixed: true, passive: true } }] }) }), a = g.s.army, b = a.view;
  g.tick();
  assert.ok(b.pose[0] && a.passive[0] && !b.pose[1] && a.passive[1], 'one sits, one is only passive');
  g.runtime.act({ piece: 'floor', do: 'start' });
  let slid = -1;
  for (let t = 0; t < 60 && slid < 0; t++) { g.tick(); if (!b.pose[0]) slid = t; }
  assert.ok(slid >= 0, 'he slides');
  assert.equal(a.passive[0], 0, 'without his pose nobody else would ever move him again');
  assert.equal(a.passive[1], 1);
});

test('whoever is stuck on a bad line is not crushed by a floor that has moved on without him', () => {
  for (const stall of [50, MOST_MISSED + 25]) {
    const g = new Game(config(), { mission: arena({ start: [0, 20, 0], course: { pieces: [floor([{ t: 3, move: [0, 6, 0] }])] } }) }), p = g.s.players[0], k = g.s.kit[0];
    for (let t = 0; t < 5; t++) g.tick();
    g.runtime.act({ piece: 'floor', do: 'start' });
    for (let t = 0; t < 30; t++) g.tick();
    // For so long nothing arrives from him, then all of it at once: within what the room makes up for, and far beyond.
    for (let t = 0; t < stall; t++) { k.moves = []; g.tick(); }
    assert.equal(p.health, 100, 'nothing touches him where he was');
    k.moves = Array.from({ length: stall + 1 }, () => ({ ...k.frame }));
    g.tick();
    delete k.moves;
    for (let t = 0; t < 40; t++) g.tick();
    assert.equal(p.health, 100);
    assert.ok(Math.abs(p.position[1] - 26) < 0.3, `after ${stall} he stands on it again, at ${p.position[1]}`);
  }
});

test('up a tipping floor: a jog carries him to about 24 degrees, a sprint past 30, with either walk', () => {
  const up = (degrees: number, buttons: number) => {
    const g = new Game(config(), { mission: arena({ start: [0, 30, 0], course: { pieces: [{ id: 'floor', at: [0, 30, 0], blocks: [{ at: [0, -0.2, 0], half: [6, 0.2, 60] }], keys: [{ t: 0.1, turn: [0, (degrees * Math.PI) / 180, 0] }] }] } }) }), p = g.s.players[0];
    g.tick();
    g.runtime.act({ piece: 'floor', do: 'start' });
    const go = (n: number, f: Partial<InputFrame>) => { for (let t = 0; t < n; t++) { g.input(0, { ...still, seq: g.s.time + 1, ...f }); g.tick(); } };
    go(20, {});
    go(60, { moveY: 1, buttons });
    const from = p.position[2];
    go(60, { moveY: 1, buttons });
    return (from - p.position[2]) / 2;
  };
  const was = gait.on;
  try {
    for (const on of [false, true]) {
      gait.on = on;
      const said = (d: number, v: number) => `${on ? 'new' : 'old'} walk, ${d} degrees: ${v.toFixed(1)} m/s`;
      for (const [d, buttons, least] of [[16, 0, 2.4], [22, 0, 1.2], [20, B.sprint, 4], [24, B.sprint, 2.8], [28, B.sprint, 1.4], [32, B.sprint, 0.8]] as const) { const v = up(d, buttons); assert.ok(v > least, said(d, v)); }
      const v = up(32, 0);
      assert.ok(v < 0.3 && v > -2.5, 'at a jog he loses ground there, but does not fly down: ' + said(32, v));
    }
  } finally { gait.on = was; }
});

test('a wave takes everybody whose steps are late, whatever happens to their clocks', () => {
  const lines = [{ id: 'away', kind: 'sweep' as const, points: [[0, 0, 0], [0, 0, 25]] as Vec3[] }];
  // So many of his steps are lost for good, before the wave is announced or just after. In every tick of a second once.
  for (const [before, after] of [[0, 0], [12, 0], [20, 0], [0, 12], [0, 45], [0, MOST_MISSED + 25]]) for (let phase = 0; phase < 30; phase++) {
    const g = new Game(config(), { mission: arena({ course: { lines } }) }), p = g.s.players[0], k = g.s.kit[0], step = () => { delete k.moves; g.tick(); };
    const lose = (n: number) => { for (let t = 0; t < n; t++) { k.moves = []; g.tick(); } };
    for (let t = 0; t < 40 + phase; t++) step();
    lose(before);
    g.runtime.act({ sweep: 'away' });
    lose(after);
    let taken = false;
    for (let t = 0; t < 60 && !taken; t++) { step(); taken = p.stunt?.kind === 'swept'; }
    assert.ok(taken, `${before} steps lost before and ${after} after, begun at ${phase}`);
  }
});

test('whoever has pulled a friend up steps back, and the two do not stand in one another', () => {
  const course: CourseDef = { ...wide, edges: [{ ...wide.edges![0], alone: false }] };
  const beside = (g: Game) => (g.s.players[1].position = [0, 20, 0.5]), pull = (more: Partial<CourseDef> = {}) => {
    let last: Vec3 = [0, 0, 0], biggest = 0;
    const run = online({ ...course, ...more }, [0, 20, 0.4], 140, hanging, {}, { 1: (t, g) => {
      const q = g.s.players[1];
      if (t > 60 && last[1]) biggest = Math.max(biggest, Math.hypot(...q.position.map((v, i) => v - last[i])));
      last = [...q.position];
      return t < 50 ? (beside(g), {}) : { buttons: q.stunt?.n ? 0 : B.use };
    } });
    const [a, b] = run.g.s.players;
    assert.ok(run.kinds.has('lift') && !a.stunt && !b.stunt && Math.abs(a.position[1] - 20) < 0.02 && Math.abs(b.position[1] - 20) < 0.02, 'both stand up there, also if he lets go of the key meanwhile');
    return { apart: Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]), biggest };
  };
  const free = pull();
  assert.ok(free.apart > 0.8 && free.apart < 1.3, `${free.apart.toFixed(2)} m apart`);
  assert.ok(free.biggest < 0.12, `he walks, and does not jump: ${free.biggest.toFixed(2)} m in a tick`);
  const wall = pull({ pieces: [...course.pieces!, { id: 'wall', at: [0, 21, 1.45], keys: [], blocks: [{ at: [0, 0, 0], half: [2, 1, 0.1] }] }] });
  assert.ok(wall.apart < 0.8, 'with a wall behind him he goes as far as there is room: ' + wall.apart.toFixed(2));
});

test('a floor that breaks is announced, and everybody falls in the same tick, also with a late step', () => {
  for (const how of ['remove', 'break'] as const) {
    const g = new Game(config(), { mission: arena({ start: [0, 20, 0], course: { pieces: [{ ...floor([]), ...(how === 'break' && { cues: [{ t: 1, what: 'break' as const }] }) }] } }) }), c = g.world.course!, p = g.s.players[0];
    for (let t = 0; t < 5; t++) g.tick();
    g.runtime.act(how === 'remove' ? { piece: 'floor', do: 'remove', in: 1 } : { piece: 'floor', do: 'start' });
    let told = 0, broke = 0, gone = 0;
    for (let t = 0; t < 60 && !gone; t++) {
      const { events } = g.tick();
      if (c.state.ends?.length) told ||= g.s.time;
      if (events.some((e) => e.type === 'heave' && e.what === 'break')) broke = g.s.time;
      if (c.state.gone.length) gone = g.s.time;
    }
    assert.ok(told && gone - told >= 11, `told ${gone - told} ticks ahead`);
    if (how === 'break') assert.equal(broke, gone, 'the rubble comes in the tick in which it goes');
    c.now = gone - 1;
    assert.ok(c.top(0, 0, 20.4) > 19.9, 'for a step that belongs to the tick before, it is still there');
    c.now = gone;
    assert.equal(c.top(0, 0, 20.4), -Infinity);
    for (let t = 0; t < 10; t++) g.tick();
    assert.ok(p.position[1] < 19.8, 'he falls');
  }
});

test('a hand does not hold for ever: under a desk they go along the edge to where there is room, and without any it does not take him', () => {
  const start = (half: number) => {
    const { pieces, edges } = wide, g = new Game(config(), { mission: arena({ start: [0, 20, 0.4], setup: [{ person: 'lee', kind: 'neighbour', at: [0, 20, 3] }], course: { ...wide, edges: [{ ...edges![0], hand: 'lee' }], pieces: [...pieces!, { id: 'desk', at: [0, 20.6, 0.6], keys: [], blocks: [{ at: [0, 0, 0], half: [half, 0.6, 0.5] }] }] } }) });
    const p = g.s.players[0], c = g.world.course!, kinds = new Set<string>();
    p.position = [0, 18, -0.34];
    p.stance = 'mantle';
    const e = c.edge(0);
    p.stunt = { kind: 'hang', on: 0, u: (0 - e.a[0]) * e.tx + (0 - e.a[2]) * e.tz, t: 0, n: 0, face: Math.atan2(e.ox, e.oz) };
    for (let t = 0; t < 300 && p.stunt; t++) { g.input(0, { ...still, seq: g.s.time + 1, yaw: Math.PI }); g.tick(); if (p.stunt) kinds.add((p.stunt as { kind: string }).kind); }
    return { p, kinds };
  };
  const some = start(1.2);
  assert.ok(some.kinds.has('held') && some.kinds.has('lift'), [...some.kinds].join());
  assert.ok(Math.abs(some.p.position[1] - 20) < 0.05 && Math.abs(some.p.position[0]) > 1.4, 'he is up beside the desk, at ' + some.p.position);
  const none = start(20);
  assert.equal(none.p.stunt?.kind, 'hang', 'he hangs by his own hands and can still drop or climb along');
  assert.ok(!none.kinds.has('held'), [...none.kinds].join());
});

test('a checkpoint brings the ground back too', () => {
  const g = new Game(config(), { mission: arena({ start: [0, 20, 0], course: { pieces: [floor([{ t: 1, move: [0, -9, 0] }])] } }) });
  const saved = g.save();
  g.runtime.act({ piece: 'floor', do: 'start' });
  for (let t = 0; t < 60; t++) g.tick();
  assert.equal(g.s.players[0].position[1], 11);
  g.restore(saved);
  g.tick();
  assert.equal(g.s.players[0].position[1], 20);
});

/** A deck 12 m wide and 40 m long, 20 m up. */
const deck = (keys: NonNullable<CourseDef['pieces']>[number]['keys']): CourseDef => ({ pit: 2, pieces: [{ id: 'deck', at: [0, 20, 0], blocks: [{ at: [0, -0.5, 0], half: [6, 0.5, 20], surface: 'asphalt' }], keys }] });

test('a truck stands on a deck that sinks, turns and tips, and then rolls off it', () => {
  const g = new Game(config(), { mission: arena({ start: [4, 20, 0], course: deck([{ t: 2, move: [1, -3, 0], turn: [0.4, 0, 0] }, { t: 4, move: [1, -3, 0], turn: [0.4, 0, 0] }, { t: 6, move: [1, -4, 0], turn: [0.4, -0.5, 0] }]), setup: [{ vehicle: 'pickup', at: [0, 20, -6], tag: 'truck' }, { piece: 'deck', do: 'start' }] }) });
  const v = g.s.vehicles[0];
  for (let t = 0; t < 100; t++) g.tick();
  assert.ok(Math.abs(v.position[1] - 17) < 0.02, v.position.join());
  assert.ok(Math.abs(v.yaw - 0.4) < 0.02, String(v.yaw));
  assert.ok(Math.hypot(v.position[0] - (1 - 6 * Math.sin(0.4)), v.position[2] + 6 * Math.cos(0.4)) < 0.1, 'in its place: ' + v.position);
  for (let t = 0; t < 300; t++) g.tick();
  assert.equal(v.health, 0);
  assert.ok(v.position[1] < 5, v.position.join());
});

test('somebody drives on a moving deck, and his own machine agrees', async () => {
  const { DrivePredictor } = await import('../../src/client/core/predict.ts');
  const course = deck([{ t: 3, turn: [0, 0.12, 0], move: [0, -2, 0] }, { t: 6, turn: [0.2, -0.12, 0.05] }]);
  const g = new Game(config(), { mission: arena({ start: [0, 20, 14], course, setup: [{ vehicle: 'pickup', at: [0, 20, 12], tag: 'truck' }, { piece: 'deck', do: 'start' }] }) }), step = wired(g), mirror = new World(), drive = new DrivePredictor(mirror);
  mirror.course = new Course(course);
  g.input(0, { ...still, buttons: B.use });
  step();
  assert.equal(g.s.players[0].vehicle, 0);
  const up: InputFrame[] = [], down: ReturnType<typeof step>[] = [];
  let worst = 0;
  for (let t = 2; t < 150; t++) {
    const f = quantizeInput({ ...still, seq: t, moveY: t < 60 ? 0.5 : t < 100 ? -0.6 : 0.4, moveX: Math.sin(t / 15) * 0.5 });
    const before = drive.shown && [...drive.shown.position];
    drive.step(f);
    up.push(f);
    if (up.length > 2) g.input(0, up.shift()!);
    down.push(structuredClone(step()));
    if (down.length > 2) {
      const d = down.shift()!;
      mirror.course.state = d.world.course!;
      drive.answer(d.vehicles[0], d.players[0].ackSeq);
    }
    // What is on the screen never jumps: a tick of driving and a little correction.
    const now = drive.show(1 / 30, 1);
    if (t > 12 && before && now) worst = Math.max(worst, Math.hypot(...now.position.map((v, i) => v - before[i])) - Math.hypot(...now.velocity) / 30);
  }
  assert.ok(worst < 0.12, `jumped ${worst} m`);
  assert.ok(g.world.course!.under(g.s.vehicles[0].position, g.s.time) === 0, 'still on it');
});

/** A house of four walls with a floor on top. The piece takes the corner at +x, +z: one wall and half the floor. */
const corner = () => building(
  wall([0, 1.5, 3]), wall([3, 1.5, 0], [3, 1.5, 0.09], { yaw: Math.PI / 2 }), wall([-3, 1.5, 0], [3, 1.5, 0.09], { yaw: Math.PI / 2 }), wall([0, 1.5, -3]),
  wall([1.5, 3.1, 0], [1.5, 0.1, 3], { kind: 'floor', supports: [1], need: 1 }), wall([-1.5, 3.1, 0], [1.5, 0.1, 3], { kind: 'floor', supports: [2], need: 1 }),
  wall([1.5, 4.2, 2.9], [1.5, 1, 0.09], { supports: [4], need: 1 }),
);
const falling: CourseDef = { pieces: [{ id: 'corner', at: [3, 0, 0], from: { building: 6, boxes: [{ at: [2, 2, 0], half: [1.5, 1.7, 1] }] }, blocks: [{ at: [-1.5, 3.1, 0], half: [1.5, 0.1, 3], look: 'none' }], keys: [{ t: 1, move: [0, -1.5, 0], ease: 'linear' }] }] };

test('asked all at once or one by one, the pieces give the same answers, at any tick and after going back', () => {
  let n = 4711;
  const random = () => (n = (Math.imul(n, 48271) >>> 0) % 2147483647) / 2147483647, some = (k: number) => (random() * 2 - 1) * k;
  const pieces: NonNullable<CourseDef['pieces']> = Array.from({ length: 9 }, (_, i) => ({
    id: 'p' + i, at: [some(12), some(5), some(12)], yaw: some(3), blocks: [{ at: [some(2), 0, some(2)], half: [0.5 + random() * 3, 0.2 + random(), 0.5 + random() * 3], yaw: some(1) }],
    keys: i % 3 ? [{ t: 0.5 + random() * 2, move: [some(4), some(4), some(4)], turn: [some(1), some(1), some(1)], ease: 'slam' }] : [],
    ...(i % 4 === 1 && { then: { keys: [{ t: 1, move: [some(6), some(6), some(6)] }] } }),
  }));
  const all = new Course({ pieces }), alone = pieces.map((p) => new Course({ pieces: [p] }));
  const starts = pieces.map((_, i) => (i % 3 ? 5 + i * 4 : 0)), thens = pieces.map((_, i) => (i % 4 === 1 ? 60 + i : 0));
  all.state = { ...all.state, starts, thens };
  alone.forEach((c, i) => (c.state = { ...c.state, starts: [starts[i]], thens: [thens[i]] }));
  let hits = 0;
  for (let q = 0; q < 12000; q++) {
    // Mostly forwards, sometimes a few ticks back as in a replay, sometimes long after everything has come to rest.
    const now = q % 40 === 39 ? 4000 : Math.max(1, Math.floor(q / 80) - (q % 7 === 0 ? 4 : 0));
    for (const c of [all, ...alone]) c.now = now;
    const [x, y, z] = [some(22), some(14), some(22)], tick = q % 5 ? now : now - 1;
    const tops = alone.map((c) => c.top(x, z, y, tick));
    assert.equal(all.top(x, z, y, tick), Math.max(...tops));
    assert.equal(all.overlap(x, y, z, 0.31, 1.75), Math.max(...alone.map((c) => c.overlap(x, y, z, 0.31, 1.75))));
    const d = [some(1), some(1), some(1)], l = Math.hypot(...d), [a, b, c] = d.map((v) => v / l), hit = all.ray(x, y, z, a, b, c, 30), own = alone.map((o) => (o.ray(x, y, z, a, b, c, 30) < 0 ? Infinity : o.distance));
    assert.equal(hit < 0 ? Infinity : all.distance, Math.min(...own));
    if (hit >= 0) hits++;
  }
  assert.ok(hits > 400, `only ${hits} rays met anything`);
});

test('ruins at rest cost next to nothing', () => {
  const c = new Course({ pieces: Array.from({ length: 11 }, (_, i) => ({ id: 'r' + i, at: [i * 4, 0, 0], blocks: Array.from({ length: 6 }, (_, k) => ({ at: [0, k, 0] as Vec3, half: [2, 0.4, 2] as Vec3 })), keys: [{ t: 1, move: [0, -1, 0] }] })) });
  c.state.starts.fill(1);
  const ask = (x: number) => {
    // The best of many short rounds: whatever else runs on the processor can only make one slower.
    let best = Infinity;
    for (let round = 0; round < 40; round++) {
      const from = performance.now();
      for (let q = 0; q < 5000; q++) {
        c.now = 500 + Math.floor(q / 50) + round * 100;
        c.top(x + (q % 7), 0, 9);
        c.under([x, 0, 0], c.now - 1);
        c.overlap(x, 0, 3, 0.3, 1.7);
      }
      best = Math.min(best, ((performance.now() - from) * 1e6) / 15000);
    }
    return best;
  };
  ask(900);
  const far = ask(900);
  // About 35 ns on an M1 Max, and 1,800 before there was one box around everything. Generous, because other work may share the processor.
  assert.ok(far < 250, `${far.toFixed(0)} ns for a question far away`);
});

test('a piece takes panels out of a building at its start, silently, and a checkpoint puts them back', () => {
  const g = new Game(config(), { buildings: [corner()], mission: arena({ start: [1.5, 3.2, 0], course: falling }) }), c = g.world.course!, p = g.s.players[0];
  assert.deepEqual(c.taken, [[1, 4]]);
  g.tick();
  assert.ok(Math.abs(p.position[1] - 3.2) < 1e-3 && c.under(p.position, g.s.time) < 0, 'before, he stands on the building');
  const saved = g.save(), log: SimEvent[] = [];
  g.runtime.act({ piece: 'corner', do: 'start' });
  while (g.s.time < c.state.starts[0] - 1) g.tick();
  assert.ok(g.world.covered(0, 1, 1, 6, 1, 1), 'the wall still stops a bullet');
  for (let t = 0; t < 40; t++) log.push(...structuredClone(g.tick().events));
  assert.ok(!g.world.covered(0, 1, 1, 6, 1, 1), 'and then it is gone');
  assert.ok(Math.abs(p.position[1] - 1.7) < 0.01, 'he went down with the floor: ' + p.position);
  assert.ok(!log.some((e) => e.type === 'panelBreak' || e.type === 'collapse' || e.type === 'collapseWarning'), 'silently');
  assert.ok(g.world.hp[6] > 0, 'what stood on it is the author\'s business');
  assert.ok(!g.world.broken(1) && g.world.hp[1] < 0);
  g.restore(saved);
  g.tick();
  assert.ok(g.world.hp[1] > 0 && g.world.covered(0, 1, 1, 6, 1, 1));
  assert.throws(() => new Game(config(), { buildings: [corner()], mission: arena({ course: { pieces: [{ ...falling.pieces![0], from: { building: 6, boxes: [{ at: [90, 0, 0], half: [1, 1, 1] }] } }] } }) }), /takes no panel/);
});

test('his own machine loses the panels at the same tick', () => {
  const g = new Game(config(), { buildings: [corner()], mission: arena({ start: [1.5, 3.2, 1], course: falling, setup: [{ piece: 'corner', do: 'start' }] }) }), step = wired(g), mirror = new World([corner()]), predictor = new Predictor(mirror);
  mirror.install(new Course(falling));
  const up: InputFrame[] = [], down: { me: PlayerState; course: CourseState }[] = [];
  let worst = 0;
  for (let t = 1; t <= 70; t++) {
    const f = quantizeInput({ ...still, seq: t, moveY: t > 8 ? 0.2 : 0, yaw: Math.sin(t / 9) });
    predictor.step(f);
    up.push(f);
    if (up.length > 2) g.input(0, up.shift()!);
    const packet = step();
    down.push(structuredClone({ me: packet.players[0], course: packet.world.course! }));
    if (down.length > 2) { const d = down.shift()!; mirror.course!.state = d.course; predictor.answer(d.me); if (t > 8) worst = Math.max(worst, predictor.lastError); }
  }
  assert.ok(g.s.players[0].position[1] < 1.8);
  assert.ok(worst < 0.03, `corrected by ${worst} m`);
});

/** A road whose end tips down with a truck on it. The cab line leads to the slab line, and that to the lip. */
const road: CourseDef = {
  pit: 2,
  pieces: [
    { id: 'near', at: [0, 20, 0], blocks: [{ at: [0, -0.5, 15], half: [5, 0.5, 15] }], keys: [] },
    { id: 'span', at: [0, 20, 0], blocks: [{ at: [0, -0.5, -8], half: [5, 0.5, 8] }], keys: [{ t: 1, turn: [0, -1, 0], ease: 'slam' }], then: { keys: [{ t: 1, turn: [0, -1, 0], move: [0, -15, 0], ease: 'fall' }], cues: [{ t: 1, what: 'break' }] } },
    { id: 'truck', on: 'span', vehicle: 'truck', aboard: 'cab', at: [0, 0, -9], blocks: [], keys: [{ t: 1.5, move: [0, 0, -1] }] },
  ],
  edges: [{ id: 'lip', on: 'near', a: [-4, 0, 0], b: [4, 0, 0], out: [0, -1] }],
  lines: [
    { id: 'cab', kind: 'climb', on: 'truck', out: [0, -1], points: [[0, 0.5, 0], [0, 0.5, 2.8]], next: 'slab' },
    { id: 'slab', kind: 'climb', on: 'span', out: [0, -1], points: [[0, 0.3, -7], [0, 0.3, -2.4]], next: 'lip' },
  ],
};
test('a truck is taken by a piece, tips over with the road, and he climbs out over it, line after line', () => {
  let taken = 0;
  const run = online(road, [1.6, 20, 0.5], 420, (t, g) => {
    const p = g.s.players[0], v = g.s.vehicles[0];
    if (v.held !== undefined) taken ||= t;
    if (t < 6) return { buttons: t < 3 ? B.use : 0 };
    if (p.vehicle !== null) return v.position[2] > -6 ? { moveY: 0.5 } : { buttons: B.crouch };
    // He is still on the gas when the road goes.
    if (taken && t < taken + 25) return { moveY: 1 };
    return p.stunt || p.position[2] < 0 ? { yaw: Math.PI, moveY: 1 } : {};
  }, { setup: [{ vehicle: 'pickup', at: [0, 20, 0], tag: 'truck' }], objectives: [{ id: 'o', kind: 'survive', seconds: 999, triggers: [{ after: 2, actions: [{ piece: 'span', do: 'start' }, { piece: 'truck', do: 'start' }] }] }] });
  assert.ok(taken > 0 && run.kinds.has('climb') && run.kinds.has('hang') && run.kinds.has('pull'), [...run.kinds].join());
  assert.ok(run.me.position[1] === 20 && run.me.position[2] > 0, run.me.position.join());
  const v = run.g.s.vehicles[0], pose = run.g.world.course!.pose(2, run.g.s.time);
  assert.ok(Math.hypot(...v.position.map((n, i) => n - pose.p[i])) < 1e-6 && v.position[1] < 13, 'the truck hangs where the piece says');
  // Its own axes: the nose points down.
  const [x, y, z, w] = v.rotation;
  assert.ok(Math.abs(2 * (y * z - w * x) * -1 - -Math.sin(1)) < 0.02 || Math.abs(2 * (y * z - w * x) - Math.sin(1)) < 0.02, v.rotation.join());
  assert.equal(v.occupants.length, 0);
  // The moment the truck is taken is known to the host alone, and nobody on foot is near it.
  assert.ok(run.worst < 2.5, `corrected by ${run.worst} m at ${run.worstAt}`);
  run.g.runtime.act({ piece: 'span', do: 'then' });
  let broke = false;
  for (let t = 0; t < 60; t++) broke ||= run.g.tick().events.some((e) => e.type === 'heave' && e.what === 'break' && e.piece === 'span');
  assert.ok(broke && run.g.world.course!.state.gone.includes(1));
});

test('a grenade throws him over an edge as well, but not into a pit, nor where the mission has closed it', () => {
  const deck = (high: number, more: Partial<CourseDef> = {}): CourseDef => ({ pieces: [{ id: 'deck', at: [0, high, 0], blocks: [{ at: [0, -0.25, 0], half: [2, 0.25, 6] }], keys: [] }], ...more });
  const ends = (course: CourseDef, high: number) => {
    const g = new Game(config(), { mission: arena({ start: [1.2, high, 0], course }) }), p = g.s.players[0]; for (let t = 0; t < 10; t++) g.tick();
    explode(g, [p.position[0] - 1, high + 0.1, p.position[2]], 6, 'grenade' as never, 1, false, -1); let last = p.position[1], fast = 0;
    for (let t = 0; t < 120; t++) { g.tick(); fast = Math.max(fast, last - p.position[1]); last = p.position[1]; } return { y: p.position[1], x: p.position[0], up: !p.floored && p.health > 0, fast: fast * 30 };
  };
  const over = ends(deck(3), 3); assert.ok(over.y < 0.05 && over.x > 2 && over.up, 'down there, and up again: ' + JSON.stringify(over)); assert.ok(over.fast > 5 && over.fast < 8.5, 'he falls and is not led: ' + over.fast);
  for (const [name, course, high] of [['a pit', deck(3, { pit: 1 }), 3], ['closed', deck(3, { closed: [{ at: [2.2, 3, 0], radius: 3 }] }), 3], ['nine metres', deck(9), 9]] as [string, CourseDef, number][]) { const kept = ends(course, high); assert.ok(kept.y > high - 0.05 && kept.up, `${name}: he stays up there: ${JSON.stringify(kept)}`); }
});

test('running into the low side of a moving bed cannot walk him up over it', () => {
  const bed: CourseDef = { pieces: [{ id: 'bed', at: [0, 1, 0], blocks: [
    { at: [0, -0.1, 0], half: [1.6, 0.1, 3] },
    { at: [-1.6, 0.25, 0], half: [0.05, 0.25, 3] },
  ], keys: [{ t: 4, move: [0, 0, -10], ease: 'linear' }] }] };
  const setup = [{ piece: 'bed', do: 'start' as const }];
  for (const buttons of [0, B.sprint]) {
    const run = online(bed, [0, 1, 0], 55, (t) => ({ moveX: -1, yaw: t < 22 ? 0 : -1, buttons }), { setup });
    // It takes him along, and he stands against its side: along something that moves nobody slides.
    assert.ok(run.me.position[0] < -1 && run.me.position[2] < -3.3, run.me.position.join());
    for (const [x, y] of run.path) assert.ok(x > -1.55 && Math.abs(y - 1) < 0.002, `x=${x} y=${y}`);
  }
  const jump = online(bed, [0, 1, 0], 55, (t) => ({ moveX: -1, buttons: B.sprint | (t === 9 ? B.jump : 0) }), { setup });
  assert.ok(jump.me.position[0] < -2 && jump.me.position[1] < 1, jump.me.position.join());
});

test('a batch finds the same moving floor, wall and first ray hit, preserving piece numbers and ties', () => {
  const slab = (): NonNullable<CourseDef['pieces']>[number] => ({
    id: 'slab', at: [0, 0, 0], blocks: [{ at: [0, 0, 0], half: [2, 0.5, 2] }],
    keys: [{ t: 0, move: [0, 0, 0] }, { t: 1, move: [0, 3, 0] }],
  });
  const c = new Course({ pieces: [{ ...slab(), id: 'later', late: true }, slab(), { ...slab(), id: 'twin' }] });
  c.state.starts[1] = c.state.starts[2] = 1;
  c.now = 16;
  const query = () => [
    c.top(0, 0, 8), c.found, c.overlap(0, 0, 0, 0.31, 1.75), c.found,
    c.ray(0, 8, 0, 0, -1, 0, 12), c.distance, c.top(0, 0, 8, 1), c.found,
  ];
  const expected = query();
  assert.equal(expected[1], 1);
  assert.equal(expected[4], 1);
  assert.throws(() => c.sampleTops(() => {
    c.sampleTops(() => assert.deepEqual(query(), expected));
    throw Error('leave the batch');
  }), /leave the batch/);
  c.state.gone.push(1);
  assert.equal(c.top(0, 0, 8), expected[0]);
  assert.equal(c.found, 2);
  c.now = 31;
  const next = query();
  assert.notEqual(next[0], expected[0]);
  c.sampleTops(() => assert.deepEqual(query(), next));
});
