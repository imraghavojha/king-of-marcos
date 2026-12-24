import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { carries, gesture, gestureOf, gestures, GESTURES, together, shownAs, slowness, type Carrier, type Cue, type Gesture, type Gestured } from '../../src/sim/gesture.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame, writeSoldier, ROW, type StatePacket } from '../../src/shared/codec.ts';
import { Button as B } from '../../src/shared/types.ts';
import { arena, config } from './arenas.ts';

const DESK: [number, number, number] = [0, 0, -9];
/** What the others' machines make of a packet. */
function soldiers(p: StatePacket): Gestured {
  const n = p.ids.length,
    f = () => new Float32Array(n),
    view = { count: n, id: new Uint16Array(n), unit: new Uint8Array(n), anim: new Uint8Array(n), phase: f(), x: f(), y: f(), z: f(), yaw: f(), look: new Uint16Array(n), flags: new Uint8Array(n) };
  p.ids.forEach((id, i) => writeSoldier(view, i, id, p.rows, i * ROW, p.channels));
  return view;
}
/** Men who stand at places 3 m apart, the first at the desk. */
function yard(count = 1, extra: object = {}, players = 1, away = 0) {
  const g = new Game(config(3, players), {
    capacity: 60,
    mission: arena({
      start: [0, 0, away],
      weapons: ['pistol'],
      areas: { desk: { points: [], y: [0, 3], at: DESK } as never },
      setup: Array.from({ length: count }, (_, k) => ({ spawn: { unit: 'levy' as const, at: [k * 3, 0, -9] as [number, number, number], count: 1, fixed: true, pose: 'guard' as const, group: 'm' + k, ...extra } })),
    }),
  });
  g.tick();
  return g;
}
const seen = (g: Game, i = 0) => (g.s.army.view as Gestured).gesture?.[i] ?? 0;
function run(g: Game, ticks: number, cues: readonly Cue[] = [], each?: (t: number) => void) {
  for (let t = 0; t < ticks; t++) {
    g.tick();
    gestures(g, cues);
    each?.(t);
  }
}
function shoot(g: Game, cues: readonly Cue[] = []) {
  Object.assign(g.s.kit[0].frame, { buttons: B.fire, pitch: 1.4 });
  run(g, 1, cues);
  g.s.kit[0].frame.buttons = 0;
}

test('whoever idles at a place writes there, and nobody else does', () => {
  const g = yard(3),
    cues: Cue[] = [{ at: DESK, does: 'write' }];
  run(g, 30, cues);
  assert.deepEqual([0, 1, 2].map((i) => gestureOf(g, i)), ['write', '', '']);
  assert.deepEqual([0, 1, 2].map((i) => seen(g, i)), [shownAs('write'), 0, 0]);
  assert.equal(g.s.army.view.pose[0], 3, 'to the rest of the army he is a man at his post');
});

test('a signal begins it, another ends it in peace, and the first may be given again', () => {
  const g = yard(),
    cues: Cue[] = [{ at: DESK, does: 'mend', from: 'evening', until: 'supper' }];
  run(g, 20, cues);
  assert.equal(gestureOf(g, 0), '');
  g.runtime.act({ signal: 'evening' });
  run(g, 15, cues);
  assert.equal(gestureOf(g, 0), 'mend');
  g.runtime.act({ signal: 'supper' });
  run(g, 5, cues);
  assert.equal(gestureOf(g, 0), '');
  assert.notEqual(seen(g), 0, 'he does not jump to his feet');
  run(g, slowness('mend')[1], cues);
  assert.equal(seen(g), 0);
  g.runtime.act({ signal: 'evening' });
  run(g, 15, cues);
  assert.equal(gestureOf(g, 0), 'mend');
});

test('by hand, and for so many seconds', () => {
  const g = yard(2);
  assert.ok(gesture(g, 0, 'pray'));
  run(g, 30);
  assert.equal(gestureOf(g, 0), 'pray');
  gesture(g, 0, null);
  run(g, 60);
  assert.equal(seen(g), 0);
  assert.ok(gesture(g, 0, 'stare'), 'he is free for something else');
  const cues: Cue[] = [{ group: 'm1', does: 'chat', from: 'go', seconds: 2 }];
  g.runtime.act({ signal: 'go' });
  run(g, 40, cues);
  assert.equal(gestureOf(g, 1), 'chat');
  run(g, 60, cues);
  assert.equal(seen(g, 1), 0);
});

/** Ticks from a shot until he has nothing in his hands and is on his feet, and until he fights. */
function woken(does: Gesture) {
  const g = yard();
  gesture(g, 0, does);
  run(g, 30);
  shoot(g);
  let up = 0,
    fights = 0,
    early = 0;
  run(g, 200, [], (t) => {
    if (!up && !seen(g)) up = t;
    if (!fights && !g.s.army.view.pose[0]) fights = t;
    if (!up && !g.s.army.view.pose[0]) early++;
  });
  assert.equal(early, 0, does + ' fights before he is up');
  assert.ok(up > 0, does + ' never gets up');
  assert.ok(fights >= up, does + ' ' + fights + ' ' + up);
  assert.equal(gestureOf(g, 0), '', 'he does not sit down again as if nothing had happened');
  return up;
}
test('a shot: empty hands are up first, then full ones, and the sleeper last', () => {
  const land = GESTURES.filter((k) => !['swim', 'float', 'hurt', 'back'].includes(k)),
    up = Object.fromEntries(land.map((k) => [k, woken(k)])) as Record<Gesture, number>;
  assert.ok(up.chat < up.pray, JSON.stringify(up));
  assert.ok(up.pray < up.write && up.pray < up.mend, JSON.stringify(up));
  assert.ok(up.chat < up.tray && up.ledge < up.hammer, JSON.stringify(up));
  for (const k of land) if (k !== 'sleep' && k !== 'nap') assert.ok(up[k] < up.nap && up[k] < up.sleep, k + JSON.stringify(up));
  assert.ok(up.chat < 40 && up.sleep > 90 && up.sleep < 170, JSON.stringify(up));
});

test('with a gesture he turns to the shot no earlier than without, and fights after it all the same', () => {
  const g = yard(2);
  gesture(g, 0, 'write');
  run(g, 20);
  shoot(g);
  const from: number[] = [];
  run(g, 260, [], (t) => {
    for (const i of [0, 1]) if (from[i] === undefined && !g.s.army.view.pose[i]) from[i] = t;
  });
  assert.ok(from[1] !== undefined && from[0] > from[1], String(from));
});

test('hurt or killed in the middle of it', () => {
  const g = yard(2);
  gesture(g, 0, 'sleep');
  gesture(g, 1, 'write');
  run(g, 20);
  g.s.army.hp[0] -= 5;
  g.s.army.hp[1] = 0;
  run(g, 2);
  assert.equal(seen(g, 1), 0, 'a dead man writes nothing');
  run(g, 200);
  assert.equal(seen(g, 0), 0);
  assert.equal(g.s.army.view.pose[0], 0);
});

test('saved in the middle and restored, everything goes the same way', () => {
  const g = yard(4),
    cues: Cue[] = [{ at: DESK, does: 'write' }, { group: 'm1', does: 'sleep' }, { group: 'm2', does: 'chat', from: 'go' }];
  run(g, 30, cues);
  shoot(g, cues);
  run(g, 12, cues);
  const saved = g.save(),
    after = () => {
      const all: number[][] = [];
      run(g, 220, cues, () => all.push([0, 1, 2, 3].flatMap((i) => [seen(g, i), g.s.army.view.pose[i], Math.round(g.s.army.view.yaw[i] * 1e4)])));
      return all;
    };
  assert.ok(JSON.stringify(saved).length > 0);
  const first = after();
  g.restore(saved);
  const again = after();
  assert.deepEqual(again, first);
});

test('back at a save from before the shot, he writes again', () => {
  const g = yard(),
    cues: Cue[] = [{ at: DESK, does: 'write' }];
  run(g, 30, cues);
  const saved = g.save();
  shoot(g, cues);
  run(g, 100, cues);
  assert.equal(gestureOf(g, 0), '');
  g.restore(saved);
  run(g, 30, cues);
  assert.equal(gestureOf(g, 0), 'write');
});

test('every friend sees it, also one who joins late, and it costs nothing in a mission without', () => {
  const g = yard(3, {}, 4),
    late = () => {
      const encoder = new SnapshotEncoder(1),
        decoder = new SnapshotDecoder(1),
        frame = new WorldFrame();
      frame.update(g.tick().snapshot);
      const bytes = encoder.encode(frame, { tolerance: new Float32Array(3).fill(0.04), budget: 1e5, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } });
      return { bytes: bytes.length, view: soldiers(decoder.decode(bytes)!) };
    };
  for (let t = 0; t < 5; t++) g.tick();
  const without = late();
  assert.equal('gesture' in g.s.army.view, false);
  assert.equal(without.view.gesture, undefined);
  gesture(g, 1, 'groom');
  run(g, 5);
  const got = late();
  const i = [...got.view.id].indexOf(g.s.army.view.id[1]);
  assert.equal(got.view.gesture?.[i], shownAs('groom'));
  assert.ok(got.bytes - without.bytes < 40, `${got.bytes} instead of ${without.bytes} bytes`);
});

test('two games with the same input are the same', () => {
  const play = () => {
    const g = yard(4),
      cues: Cue[] = [{ group: 'm0', does: 'mend' }, { group: 'm1', does: 'sleep' }];
    run(g, 40, cues);
    shoot(g, cues);
    run(g, 200, cues);
    const v = g.s.army.view;
    return [...v.x.slice(0, 4), ...v.yaw.slice(0, 4), ...v.pose.slice(0, 4)];
  };
  assert.deepEqual(play(), play());
});

test('two at a saw come to their places, saw face to face, and stop when one is startled', () => {
  const g = yard(2, {}, 1, 70),
    v = g.s.army.view,
    cues: Cue[] = [{ at: [1.5, 0, -9], does: 'saw' }];
  run(g, 120, cues);
  assert.deepEqual([gestureOf(g, 0), gestureOf(g, 1)].sort(), ['saw', 'sawn']);
  assert.deepEqual([seen(g, 0), seen(g, 1)].sort(), [shownAs('saw'), shownAs('sawn')]);
  const far = Math.hypot(v.x[0] - v.x[1], v.z[0] - v.z[1]);
  assert.ok(Math.abs(far - 2.1) < 0.12, `${far} m between them`);
  assert.ok(Math.cos(v.yaw[0] - v.yaw[1]) < -0.99, 'face to face');
  g.s.army.startle[0] = 2;
  run(g, 100, cues);
  assert.deepEqual([seen(g, 0), seen(g, 1)], [0, 0], 'nobody saws alone');
});

test('two who saw until a signal may saw again', () => {
  const g = yard(2, {}, 1, 70),
    cues: Cue[] = [{ at: [1.5, 0, -9], does: 'saw', from: 'on', until: 'off' }];
  for (let k = 0; k < 2; k++) {
    g.runtime.act({ signal: 'on' });
    run(g, 120, cues);
    assert.notEqual(seen(g, 0), 0, 'round ' + k);
    g.runtime.act({ signal: 'off' });
    run(g, 90, cues);
    assert.deepEqual([seen(g, 0), seen(g, 1)], [0, 0], 'round ' + k);
  }
});

test('one is carried over the shoulder wherever the other goes, and is let down beside him', () => {
  const g = yard(2, {}, 1, 70),
    v = g.s.army.view;
  together(g, 0, 1, 'shoulder');
  run(g, 60, [], () => {
    v.z[0] -= 0.03;
    v.anim[0] = 1;
  });
  assert.equal(seen(g, 0), shownAs('shoulder'));
  assert.equal(seen(g, 1), shownAs('slung'));
  assert.ok(Math.hypot(v.x[0] - v.x[1], v.z[0] - v.z[1]) < 0.04, 'at most one step behind');
  gesture(g, 0, null);
  // Looked at in the moment he is let down: afterwards the other walks back to his post, perhaps right past him.
  let beside = 0;
  run(g, 80, [], () => {
    if (!beside && seen(g, 1) !== shownAs('slung')) beside = Math.hypot(v.x[0] - v.x[1], v.z[0] - v.z[1]);
  });
  assert.deepEqual([seen(g, 0), seen(g, 1)], [0, 0]);
  assert.ok(beside > 0.6 && beside < 0.8, `${beside} m`);
});

test('a man on patrol carries a tray along, and has both hands full when he is startled', () => {
  const g = yard(1, { pose: 'patrol' }, 1, 70),
    v = g.s.army.view;
  assert.ok(gesture(g, 0, 'tray'));
  let way = 0;
  run(g, 150, [], () => {
    v.x[0] += 0.03;
    way += 0.03;
    assert.equal(seen(g), shownAs('tray'));
  });
  assert.ok(way > 4);
  assert.ok(slowness('tray')[0] > slowness('chat')[0] + 10);
});

test('who lies hurt stays down when it bangs, also with an open wound', () => {
  const g = yard(),
    a = g.s.army;
  assert.ok(gesture(g, 0, 'hurt'));
  a.hp[0] -= 6;
  run(g, 10);
  shoot(g);
  run(g, 200);
  assert.equal(gestureOf(g, 0), 'hurt');
  assert.ok(a.view.pose[0]);
  g.runtime.act({ pose: 'join', group: 'm0' });
  run(g, 1);
  run(g, 120);
  assert.equal(seen(g), 0, 'the mission may call him up');
  assert.equal(a.view.pose[0], 0);
});

test('a step back in fright: half a metre away from what he looks at, but not through a wall, and only once', () => {
  const g = yard(),
    v = g.s.army.view,
    [x, z, yaw] = [v.x[0], v.z[0], v.yaw[0]];
  assert.ok(gesture(g, 0, 'back'));
  run(g, 40);
  const back = (v.x[0] - x) * Math.sin(yaw) + (v.z[0] - z) * Math.cos(yaw);
  assert.ok(Math.abs(back - 0.5) < 0.03, String(back));
  assert.equal(seen(g), 0);
  run(g, 60);
  assert.ok(Math.abs((v.x[0] - x) * Math.sin(yaw) + (v.z[0] - z) * Math.cos(yaw) - back) < 0.01);
});

test('an old man with a bowl walks, slowly, and everybody sees the bowl', () => {
  const way = (what: 'bowl' | null) => {
    const g = yard(0, {}, 1, 70);
    g.runtime.act({ person: 'old', kind: 'neighbour', at: [5, 0, 20] });
    carries(g, 'old', 'bowl');
    if (!what) carries(g, 'old', null);
    g.s.errands.old = { way: [5, 0, 20, 5, 0, 60], done: 0, run: false };
    let most = 0;
    run(g, 150);
    g.restore(g.save());
    const from = g.runtime.person('old')!.position[2];
    run(g, 150, [], () => {
      most = Math.max(most, g.runtime.person('old')!.position[2]);
    });
    return { metres: (most - from) / 5, g };
  };
  const slow = way('bowl'),
    usual = way(null);
  assert.ok(Math.abs(slow.metres - 0.8) < 0.03, `${slow.metres} m/s`);
  assert.ok(usual.metres > 1.3, `${usual.metres} m/s`);
  assert.equal((slow.g.tick().snapshot.people!.find((p) => p.id === 'old') as Carrier).holds, 'bowl');
  const encoder = new SnapshotEncoder(1),
    decoder = new SnapshotDecoder(1),
    frame = new WorldFrame();
  frame.update(slow.g.tick().snapshot);
  const got = decoder.decode(encoder.encode(frame, { tolerance: new Float32Array(1).fill(0.04), budget: 1e5, events: [], ref: [0, 0, 0], stamp: 7, echo: { stamp: 9, held: 4 } }))!;
  assert.equal((got.world.people!.find((p) => p.id === 'old') as Carrier).holds, 'bowl', 'a friend who has just come');
});

test('a father with a parcel goes at the pace of everybody, and after a save he still has it', () => {
  const g = yard(0, {}, 1, 70);
  g.runtime.act({ person: 'father', kind: 'neighbour', at: [5, 0, 20] });
  carries(g, 'father', 'bowl');
  carries(g, 'father', 'parcel');
  g.s.errands.father = { way: [5, 0, 20, 5, 0, 60], done: 0, run: false };
  run(g, 60);
  g.restore(g.save());
  const from = g.runtime.person('father')!.position[2];
  run(g, 90);
  const metres = (g.runtime.person('father')!.position[2] - from) / 3;
  assert.ok(metres > 1.3 && metres < 1.5, `${metres} m/s`);
  assert.equal((g.tick().snapshot.people!.find((p) => p.id === 'father') as Carrier).holds, 'parcel');
  carries(g, 'father', null);
  assert.equal((g.tick().snapshot.people!.find((p) => p.id === 'father') as Carrier).holds, undefined);
});

test('a scene that leads its people itself can use it: he writes, gets up, and only then is walked on', () => {
  const g = yard(1, {}, 1, 70),
    v = g.s.army.view,
    from = v.x[0];
  let wrote = 0,
    waited = 0,
    slid = 0;
  // A timetable as in missions 3 and 10: said again in every tick, with their own pose under it.
  run(g, 260, [], (t) => {
    const x = v.x[0];
    v.pose[0] = 8;
    if (t < 100) {
      if (gesture(g, 0, 'write')) wrote++;
    } else if (!gesture(g, 0, null)) {
      waited++;
      slid = Math.max(slid, Math.abs(v.x[0] - x), Math.abs(v.x[0] - from));
    } else v.x[0] += 0.045;
  });
  assert.ok(wrote > 95, `${wrote} ticks`);
  assert.ok(waited >= 47 && waited < 60, `up from the ground, with a board to lay aside: ${waited} ticks`);
  assert.ok(slid < 1e-6, 'nobody is moved while he gets up');
  assert.ok(v.x[0] - from > 3, 'and then he goes on');
  // From one thing to the next.
  run(g, 1, [], () => gesture(g, 0, 'laces'));
  assert.equal(gestureOf(g, 0), 'laces');
  let up = 0;
  run(g, 60, [], () => { if (!gesture(g, 0, 'chat')) up++; });
  assert.equal(gestureOf(g, 0), 'chat');
  assert.ok(up > 20 && up < 32, `up from his knee first: ${up} ticks`);
});

test('whoever is told by hand to stop gets up, even if the mission never calls gestures()', () => {
  const g = yard();
  assert.equal(gesture(g, 0, 'pray'), true);
  for (let t = 0; t < 10; t++) g.tick();
  let free = false;
  for (let t = 0; t < 40 && !free; t++) {
    free = gesture(g, 0, null);
    g.tick();
  }
  assert.ok(free, 'he is on his knees for ever');
  assert.equal(seen(g), 0);
});
