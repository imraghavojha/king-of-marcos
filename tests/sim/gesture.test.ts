import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { gesture, gestureOf, gestures, GESTURES, shownAs, slowness, type Cue, type Gesture, type Gestured } from '../../src/sim/gesture.ts';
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
function yard(count = 1, extra: object = {}, players = 1) {
  const g = new Game(config(3, players), {
    capacity: 60,
    mission: arena({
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
  const up = Object.fromEntries(GESTURES.map((k) => [k, woken(k)])) as Record<Gesture, number>;
  assert.ok(up.chat < up.pray, JSON.stringify(up));
  assert.ok(up.pray < up.write && up.pray < up.mend, JSON.stringify(up));
  for (const k of GESTURES) if (k !== 'sleep' && k !== 'nap') assert.ok(up[k] < up.nap && up[k] < up.sleep, k + JSON.stringify(up));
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
