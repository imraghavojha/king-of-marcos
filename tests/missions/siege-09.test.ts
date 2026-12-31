import assert from 'node:assert/strict';
import test from 'node:test';
import { EDGES, HOLD } from '../../content/missions/09-top-down/siege.ts';
import { levels, spot, storey } from '../../content/missions/09-top-down/places.ts';
import { Button } from '../../src/shared/types.ts';
import { anim } from '../../src/sim/state.ts';
import { built, tower } from './tower.ts';

test('a stone on the roof is called before it lands, throws whoever stands there off his feet and leaves a hole that stays', built, async () => {
  const { warnedStone, hole } = await import('../../content/missions/09-top-down/siege.ts');
  const t = await tower(), { g } = t, p = g.s.players[0], at = spot(12, 2, 11, 0.1), c = g.runtime as never;
  t.put(p, spot(12, 3.2, 11, 0.05)); t.wait(0.5);
  const alive = () => g.world.boxes.filter((b) => b.panel.kind === 'roof' && Math.abs(b.panel.center[1] - levels[11]) < 0.7 && Math.hypot(b.panel.center[0] - at[0], b.panel.center[2] - at[2]) < 3 && g.world.hp[b.owner] > 0).length;
  const before = alive(), foot = [...p.position]; assert.ok(before > 0);
  warnedStone(c, at, 'engineSouth');
  t.wait(1); assert.ok(!p.floored, 'thrown before it is there');
  let down = false; for (let i = 0; i < 60; i++) { if (i === 42) hole(c, at); t.step(); down ||= !!p.floored || Math.hypot(p.position[0] - foot[0], p.position[2] - foot[2]) > 0.8; }
  assert.ok(down, 'he stands there as if nothing had happened');
  assert.ok(alive() < before, 'no hole');
  const left = alive(); t.wait(2); assert.equal(alive(), left);
});

test('they come up ropes over two edges at the same time, hand over hand and never out of nothing', built, async () => {
  const t = await tower(), { g } = t, p = g.s.players[0], a = g.s.army, v = a.view;
  const last = new Map<number, number[]>(), used = new Set<number>(); let both = 0, inside = 0, jump = 0;
  t.put(p, spot(12, 1, 4, 0.05));
  for (let i = 0; i < 70 * 30; i++) {
    if (i % 60 === 0 && storey(p.position[1]) < 11) t.put(p, spot(12, 1, 4, 0.05));
    t.step();
    const own = a.groups.indexOf('edges'); if (own < 0) continue;
    const at = new Set<number>();
    for (let k = 0; k < v.count; k++) if (a.group[k] === own && a.hp[k] > 0) {
      const now = [v.x[k], v.y[k], v.z[k]], was = last.get(v.id[k]), e = (g.s.counters['edge/' + v.id[k]] ?? 0) - 1;
      if (e >= 0 && now[1] > levels[11] + 0.1)
        assert.equal(v.anim[k], anim.climb, 'walking above the coping at ' + now);
      if (!was) assert.ok(now[1] < levels[11] - 3, 'appears in sight at ' + (now[1] - levels[11]));
      else if (e >= 0) jump = Math.max(jump, Math.hypot(...now.map((x, n) => x - was[n])));
      last.set(v.id[k], now); if (e >= 0) { at.add(e); used.add(e); } else inside++;
    }
    if (at.size > 1) both++;
  }
  assert.ok(both > 30, 'ticks with two edges: ' + both); assert.ok(used.size > 1 && used.size <= EDGES.length); assert.ok(inside > 0, 'nobody gets over'); assert.ok(jump < 0.3, 'jumps ' + jump);
});

test('the mast is in his hands for as long as he holds the key, and lets go of him with it', built, async () => {
  const t = await tower(), { g, heard } = t, p = g.s.players[0], foot = spot(12, 1.1, -5.4, 2.83);
  // The radio has been used, and the first stone has taken the mast down.
  g.s.used.push('radio'); Object.assign(g.s.counters, { 'radio/on': g.s.time, 'throw/0': g.s.time - 90 });
  t.put(p, spot(12, 0.1, -5.4, 2.88)); t.wait(0.4);
  assert.ok(Math.abs(p.position[1] - foot[1]) < 0.3, 'no floor under him: ' + (p.position[1] - foot[1]));
  const use = () => ({ buttons: Button.use }), on = g.world.course!.def.lines!.findIndex((l) => l.id === HOLD);
  t.wait(1.2); assert.ok(heard.includes('mast/down')); t.wait(1.5, use);
  assert.equal(p.stunt?.kind === 'climb' && p.stunt.on, on); assert.ok(heard.includes('mast/shoulder'), heard.join());
  assert.ok(Math.abs(p.position[1] - foot[1]) < 0.35, 'he hangs in the air ' + (p.position[1] - foot[1]));
  t.wait(0.4); assert.equal(p.stunt, undefined); assert.ok(heard.includes('mast/lets'));
  t.wait(0.5); assert.ok(p.health > 0 && Math.abs(p.position[1] - foot[1]) < 0.3);
});

test('the mast lies until somebody has it on his shoulder, comes up as he pushes, sinks when he lets go, and is never up in a moment', built, async () => {
  const { Stage } = await import('../../tools/lab/witness.ts'), { topDown } = await import('../../src/client/stage/missions/09.ts');
  const t = await tower(), { g } = t, p = g.s.players[0], stage = new Stage(topDown);
  g.s.used.push('radio'); Object.assign(g.s.counters, { 'radio/on': g.s.time, 'throw/0': g.s.time - 90 });
  t.put(p, spot(12, 0.1, -5.4, 2.88));
  let last = NaN, most = 0;
  const lean = (seconds: number, use: boolean) => {
    for (let i = 0; i < seconds * 30; i++) {
      p.health = 100; g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: use ? Button.use : 0 });
      const { snapshot, events } = g.tick(), n = stage.read(g, snapshot, events).notes.find((q) => q.key === 'ways/mast'); if (!n) continue;
      const now = -(n.pitch ?? 0); if (use && last === last) most = Math.max(most, Math.abs(now - last)); last = now;
    }
    return last;
  };
  assert.ok(lean(2.5, false) > 1.2, 'it lies'); const early = lean(1.6, true), late = lean(1.6, true);
  assert.ok(early < 0.75 && late < early - 0.05 && late > 0.15, `${early} then ${late}`);
  assert.ok(lean(1.5, false) > 1, 'it stays up by itself');
  lean(6.5, true); assert.ok(g.s.used.includes('mast') && last < 0.12, 'up at last: ' + last);
  assert.ok(most < 0.12, 'too fast: ' + most);
});
