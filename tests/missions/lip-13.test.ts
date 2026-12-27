// The bridge of the siege tower lies over a part of the edge somebody catches as he falls. He was held under it and drawn up through its planks.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { edge } from '../../content/missions/13-bus-loop/bridge.ts';

const level = await levelFor('13-bus-loop'), KEEP = 1, BODY = 0.31;
const along = (p: readonly number[]) => -0.704 * (p[0] + 600) - 0.71 * (p[2] + 36.1);
/** He falls past the edge `a` metres along it, the bridge lies there (`docked`) or hangs tilted as before the tower's fall. What the next nine seconds bring. */
function falls(a: number, tilted: boolean, follow = false) {
  const g = new Game({ seed: 3, mission: '13-bus-loop', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], c = g.world.course!;
  g.runtime.act({ director: false }); g.runtime.act({ goto: 'tower' });
  g.tick(); g.tick();
  g.runtime.act({ director: false });
  c.state.gone = [0]; c.state.shut = c.state.shut.filter((id) => id !== 'lip');
  c.state.starts[KEEP] = g.s.time - 900; if (tilted) c.state.thens[KEEP] = g.s.time - 144;
  // The parapet it came down on is gone.
  const w = g.world; for (const x of [15.8, 10.5]) w.boxes.forEach(({ panel, b }, j) => { if (panel.kind === 'wall' && Math.hypot(...panel.center.map((v, k) => v - edge(x, 0, 25.3)[k])) < 1.2) g.runtime.act({ collapse: b, panels: [j - w.panelBase(b)!], alone: true }); });
  let lee = g.s.people.find((h) => h.id === 'lee');
  if (!lee) { g.runtime.act({ person: 'lee', kind: 'student', at: [-615.8, 24.91, -36.9] }); lee = g.s.people.find((h) => h.id === 'lee'); }
  const out = { a, tilted, caught: false, up: false, at: a, him: 9, held: 9, lee: 9 }, near = (q: number[], heights: number[]) => Math.min(...heights.map((h) => c.near(KEEP, q[0], q[1] + h, q[2]))) - BODY;
  p.position = edge(a, 0.7, 23.6); p.velocity = [0, -4, 0]; p.stance = 'air'; p.health = 100;
  for (let t = 0; t < 270; t++) {
    if (tilted) { c.state.starts[KEEP]++; c.state.thens[KEEP]++; }
    p.health = 100; g.tick();
    const kind = p.stunt?.kind; c.now = g.s.time;
    if (!kind) { if (out.caught && (p.stance as string) === 'stand' && p.position[1] > 24.5) { out.up = true; break; } continue; }
    out.caught = true; out.at = along(p.position); out.him = Math.min(out.him, near(p.position, [BODY, 0.7, 1.1, 1.45]));
    out.lee = Math.min(out.lee, near(g.s.people.find((h) => h.id === 'lee')!.position, [BODY, 0.7, 1.1, 1.45]));
    if (kind !== 'hang') out.held = Math.min(out.held, near(p.position, [BODY, 0.7, 1.1, 1.45]));
  }
  if (follow) {
    assert.ok(out.up && lee);
    const inward = (x: number, z: number) => -0.71 * x + 0.704 * z;
    const [x, y, z] = lee.position;
    let last = lee.position, jump = 0;
    for (let t = 0; t < 30; t++) {
      if (tilted) { c.state.starts[KEEP]++; c.state.thens[KEEP]++; }
      g.tick();
      const q = lee.position;
      jump = Math.max(jump, Math.hypot(q[0] - last[0], q[1] - last[1], q[2] - last[2]));
      assert.ok(Math.abs(q[1] - y) < 0.1 && near(q, [BODY, 1, 1.5]) > 0);
      last = q;
    }
    const back = inward(last[0] - x, last[2] - z);
    console.log('Lee after release', a, 'back', back, 'longest step in a tick', jump);
    assert.ok(back > 0.45 && back < 0.85 && jump < 0.08, 'he has to take a step back under his own feet');
  }
  return out;
}
const say = (r: ReturnType<typeof falls>) => `${r.tilted ? 'tilted' : 'docked'} ${r.a.toFixed(1)}>${r.at.toFixed(1)} caught ${r.caught} up ${r.up} him ${r.him.toFixed(2)} held ${r.held.toFixed(2)} Lee ${r.lee.toFixed(2)}`;
for (const [name, tilted, places] of [['lies on the deck', false, [8.6, 10, 11.5, 12.4, 12.9, 13.6, 14.4, 15, 15.6, 16.4, 17, 17.5, 18]], ['hangs tilted', true, [9, 11, 12.4, 13.2, 14, 14.6, 15.2, 15.8, 16.4, 17, 17.6, 18.2]]] as const)
  test(`while the bridge ${name} nobody is held or drawn up within a metre and a fifth of it, and whoever is caught comes up`, () => {
    const rows = places.map((a) => falls(a, tilted)); for (const r of rows) console.log(say(r));
    for (const r of rows.filter((q) => q.caught)) { assert.ok(r.up, 'does not come up: ' + say(r)); assert.ok(r.held >= 1.2 - BODY - 0.02 && r.lee > 0.3 && r.him > 0, 'in or under the bridge: ' + say(r)); }
    assert.ok(rows.filter((r) => r.caught).length >= 5, 'hardly anybody is caught');
    // Beside it, where one falls off it to the left, he is caught.
    for (const r of rows.filter((q) => q.a < (tilted ? 16 : 13.2))) assert.ok(r.caught, 'not caught: ' + say(r));
  });

test('Lee makes room after he releases the wrist, on the roof and clear of the bridge', () => {
  falls(10, false, true);
  falls(14.4, true, true);
});
