// What is hung up on the floors of the tower has a wall behind it. The list of places was made from an older plan: on most of them only the end of a wall is left, and a red curtain
// hung in the middle of the room (the blind player's picture 0294).
import assert from 'node:assert/strict';
import test from 'node:test';
import { WALLED } from '../../src/client/stage/missions/09-floors.ts';
import data from '../../src/client/stage/missions/09-floors.json' with { type: 'json' };
import { windlass } from '../../content/missions/09-top-down/below.ts';
import { inTower, levels, SHAFT, spot } from '../../content/missions/09-top-down/places.ts';
import set from '../../content/missions/09-top-down/set.json' with { type: 'json' };
import { built, crownless, tower } from './tower.ts';

const floorY = (level: number) => spot(level, 0, 0)[1];

test('a cloth on the wall has the whole wall behind it', built, async () => {
  const { g } = await tower(1), w = g.world;
  for (const [level, spots] of Object.entries(WALLED)) for (const i of spots) {
    const [x, h, z, yaw] = (data as unknown as Record<string, { spots: number[][] }>)[level].spots[i], s = Math.sin(yaw), c = Math.cos(yaw);
    for (const side of [-0.85, 0, 0.85]) for (const up of [0.6, 1.9]) {
      let d = 0; while (d < 2 && !w.blocked(x + side * c + s * d, h + up, z - side * s + c * d, 0.02, 0.05)) d += 0.02;
      // It hangs 0.66 m behind the spot.
      assert.ok(d > 0.66 && d < 0.84, `floor ${level}, place ${i}, ${side} m aside, ${up} m up: the wall is ${d.toFixed(2)} m behind it`);
    }
  }
});

test('the two at the windlass stand where it stands, also when the front has been hit', built, async () => {
  const t = await tower(1), { g } = t, v = g.s.army.view;
  t.step();
  g.runtime.act({ goto: 'cloth' });
  t.step();
  g.s.counters['took/front'] = g.s.time;
  g.runtime.act({ signal: 'cloth/took/front' });
  for (let k = 0; k < 60; k++) t.step();
  const at = windlass(), code = g.s.army.groups.indexOf('windlass'), men = Array.from({ length: v.count }, (_, i) => i).filter((i) => g.s.army.group[i] === code && g.s.army.hp[i] > 0);
  assert.equal(men.length, 2);
  for (const i of men) assert.ok(Math.abs(Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) - 1.4) < 0.25, `he is ${Math.hypot(v.x[i] - at[0], v.z[i] - at[2]).toFixed(1)} m from it`);
});

test('nobody in the tower or on the bridge sits on nothing', built, async () => {
  const seen = new Map<string, number>();
  for (const act of ['knocking', 'cloth', 'last']) {
    const t = await tower(1), { g } = t, a = g.s.army, v = a.view, n = g.s.counters;
    t.step();
    crownless(t);
    for (const id of ['fell/3', 'lean/skip', ...(act === 'last' ? ['cloth/done', 'stairs/gone', 'lift/go', 'lift/down'] : [])]) n[id] = g.s.time;
    g.runtime.act({ goto: act });
    for (let k = 0; k < 90; k++) {
      t.step();
      for (let i = 0; i < v.count; i++) {
        const [x, y] = inTower(v.x[i], v.z[i]);
        if (!(a.hp[i] > 0) || v.y[i] < floorY(2) - 0.5 || Math.abs(x) > 40 || Math.abs(y) > 18) continue;
        const group = a.groups[a.group[i]];
        seen.set(group, (seen.get(group) ?? 0) + 1);
        // The onlooker of the stands. Under a roof the picture takes it that he has his seat.
        if (k > 30) assert.notEqual(v.pose[i], 6, `${act}: one of ${group} sits on nothing at ${x.toFixed(1)}, ${y.toFixed(1)}`);
      }
    }
  }
  for (const group of ['sleepers', 'bridge', 'racks']) assert.ok(seen.get(group), `${group} was not there`);
});

test('the grilles of the lift hold whoever stands on it, but nothing lies on their edge and shots go through', built, async () => {
  const { g, put, step } = await tower(1), w = g.world, p = g.s.players[0];
  step();
  for (const piece of ['car', 'gate']) g.runtime.act({ piece, do: 'start' });
  step();
  const roof = spot(5, SHAFT.x, (SHAFT.front + SHAFT.middle) / 2);
  // Towards the basket and towards the landing. Loose rubble lay up there, 2.2 m over the roof, and rode down beside the player (0342 to 0346).
  for (const y of [SHAFT.middle, SHAFT.front]) {
    const sign = Math.sign(y - (SHAFT.front + SHAFT.middle) / 2);
    for (let d = -0.4; d <= 0.4; d += 0.05) {
      const [x, h, z] = spot(5, SHAFT.x, y + d);
      assert.ok(w.groundHeight(x, z, h + 3) < h + 0.5, `something lies ${(w.groundHeight(x, z, h + 3) - h).toFixed(1)} m up, ${d.toFixed(2)} m from the edge`);
    }
    const out = spot(5, SHAFT.x, y + sign), far = Math.hypot(out[0] - roof[0], out[2] - roof[2]);
    assert.equal(w.course!.ray(roof[0], roof[1] + 1.2, roof[2], (out[0] - roof[0]) / far, 0, (out[2] - roof[2]) / far, far), -1, 'a shot stops in the empty air');
    put(p, [roof[0], roof[1] + 0.02, roof[2]]);
    const to = spot(5, SHAFT.x, y + sign * 3);
    for (let k = 0; k < 45; k++) step(() => ({ yaw: Math.atan2(to[0] - roof[0], to[2] - roof[2]), walk: 1 }));
    const at = inTower(p.position[0], p.position[2])[1];
    assert.ok(sign * (at - y) < 0.2, `he walked off it: ${at.toFixed(2)}, edge ${y}`);
    assert.ok(p.position[1] > roof[1] - 0.6, 'he fell off it');
  }
});

// Two of four people came to hang on crates of floor four while the lift went on down without them: top-down-way, "the lift with 4".
test('nothing that belongs to a floor stands in the shaft of the lift', () => {
  const inside: string[] = [];
  for (const { key, boxes } of set.things as unknown as { key: string; boxes: number[][] }[]) {
    // The gate rides along, and the stones of the counterweight go up behind the lift.
    if (key === 'ways/gate' || key.startsWith('ways/stone')) continue;
    for (const [x, y, z, a, h, b, yaw] of boxes) {
      if (y + h < levels[2] + 0.1 || y - h > levels[4] + 2) continue;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
        const [X, Y] = inTower(x + u * a * c + v * b * s, z - u * a * s + v * b * c);
        if (Math.abs(X - SHAFT.x) < SHAFT.half - 0.06 && Y < SHAFT.front - 0.1 && Y > SHAFT.back) inside.push(key);
      }
    }
  }
  assert.deepEqual([...new Set(inside)], []);
});
