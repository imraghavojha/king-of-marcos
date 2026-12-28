import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { kingVeil } from '../../src/client/characters/army/king.ts';
import { firstDay } from '../../content/missions/16-first-day/index.ts';
import { areas } from '../../content/missions/16-first-day/places.ts';
import { ALL } from '../../content/missions/16-first-day/king.ts';

test('the king walks into the light without leaving a fallen body on the boards', () => {
  const mission = firstDay(), g = new Game({ seed: 1, mission: mission.id, players: [
    { id: 0, name: '', character: 'raghav' },
  ] }, { mission, capacity: 2400 });
  g.s.next = 'king';
  const step = () => {
    g.s.players[0].position = [...areas.rope.center];
    g.s.players[0].velocity = [0, 0, 0];
    return g.tick().snapshot;
  };
  for (let t = 0; t < 5; t++) step();
  const c = g.s.counters, a = g.s.army, v = a.view, crack = areas.crack.center;
  const i = a.group.indexOf(a.groups.indexOf('king'));
  assert.ok(i >= 0);
  c.met = g.s.time - 27 * 30;
  for (let t = 0; t < 5; t++) step();
  c.sits = g.s.time;
  c.pull = ALL;
  let previous = 0, partial = 0, retired = 0;
  for (let t = 0; t < 270; t++) {
    const snap = step(), alive = v.anim[i] !== anim.death;
    const fade = kingVeil([v.x[i], v.y[i], v.z[i]], crack, alive, snap.told);
    assert.ok(fade >= previous && fade - previous < 0.15, `jump in silhouette on tick ${t}: ${previous} to ${fade}`);
    if (fade > 0 && fade < 1) partial++;
    if (!alive) { assert.equal(fade, 1); retired++; }
    previous = fade;
  }
  assert.ok(partial >= 10 && retired > 10);
  assert.equal(kingVeil(crack, crack, true, []), 0, 'still climbing to the roof');
  assert.equal(kingVeil(crack, crack, false, [{ id: 'king/dead', at: 1 }]), 0, 'killed by a player');
});
