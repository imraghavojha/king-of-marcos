// Right of the bridge nobody could be caught: there the parapet stood again only a metre and a half further on, and whoever stepped into the gap fell to the street.
// The end of the parapet stands on now (`RUIN`). And left of it, where the parapet breaks too, something is left to hide behind.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import { Button } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { edge, RUIN } from '../../content/missions/13-bus-loop/bridge.ts';
import { structures } from '../../content/missions/13-bus-loop/places.ts';

const level = await levelFor('13-bus-loop'), KEEP = 1;
type Way = [from: [number, number], to: [number, number], how: 'walks' | 'runs'];
const WAYS = [17.1, 17.7, 18.25].flatMap((a) => (['walks', 'runs'] as const).flatMap((how): Way[] => [[[a, -2.2], [a, 3], how], [[15.5, -2.5], [a + 0.6, 1.5], how], [[15.8, 0.6], [a + 0.6, 1.6], how]]));
/** One after another he goes straight from one place to the next, in the same game. How far down he gets each time. */
function all(tilted: boolean, ruin = true) {
  const g = new Game({ seed: 2, mission: '13-bus-loop', players: [{ id: 0, name: '', character: 'raghav' }] }, level()), p = g.s.players[0], w = g.world, c = w.course!;
  g.runtime.act({ director: false }); g.runtime.act({ goto: 'tower' }); g.tick(); g.tick(); g.runtime.act({ director: false });
  c.state.gone = [0]; c.state.shut = c.state.shut.filter((id) => id !== 'lip'); c.state.starts[KEEP] = g.s.time - 900; if (tilted) c.state.thens[KEEP] = g.s.time - 144;
  for (const x of [15.8, 10.5]) w.boxes.forEach(({ panel, b }, j) => { if (panel.kind === 'wall' && Math.hypot(...panel.center.map((v, k) => v - edge(x, 0, 25.3)[k])) < 1.2) g.runtime.act({ collapse: b, panels: [j - w.panelBase(b)!], alone: true }); });
  if (!ruin) g.runtime.act({ collapse: 130005 });
  return WAYS.map(([from, to, how]) => {
    p.position = edge(...from, from[1] > 0 ? 25.6 : 24.91); p.velocity = [0, 0, 0]; p.stance = from[1] > 0 ? 'air' : 'stand'; delete p.stunt;
    const goal = edge(...to); let low = 99, a = 0;
    for (let t = 0; t < 110 && low > 22; t++) {
      // Held where it is, lying on the deck or as it hangs before it falls.
      c.state.starts[KEEP]++; if (tilted) c.state.thens[KEEP]++;
      p.health = 100;
      g.input(0, { ...g.s.kit[0].frame, seq: g.s.time + 1, moveX: 0, moveY: 1, yaw: Math.atan2(-(goal[0] - p.position[0]), -(goal[2] - p.position[2])), pitch: 0, buttons: how === 'walks' ? 0 : Button.sprint });
      g.tick();
      if (p.position[1] < low) { low = p.position[1]; a = -0.704 * (p.position[0] + 600) - 0.71 * (p.position[2] + 36.1); }
    }
    return { from, to, how, tilted, low, a };
  });
}
// Whoever is caught hangs at 22.6.
const say = (r: ReturnType<typeof all>[number]) => `${r.from}>${r.to} ${r.how}${r.tilted ? ' tilted' : ''}: down to ${r.low.toFixed(1)} at ${r.a.toFixed(1)}`;
/** Whoever leaps over it on purpose falls as he does over the whole parapet. */
test('nobody walks or runs the right side of the bridge down to the street while it lies there', () => {
  const none = all(false, false).filter((r) => r.low < 22); console.log('without the ruin', none.length, 'fall');
  assert.ok(none.length > 5, 'the test finds no gap');
  for (const tilted of [false, true]) { const rows = all(tilted).filter((r) => r.low < 22); rows.forEach((r) => console.log(say(r))); console.log(tilted ? 'tilted' : 'lies', rows.length, 'fall'); assert.equal(rows.length, 0); }
});
test('a waist-high piece of cover at least two metres long is left within six metres of where the parapet broke', () => {
  const near = structures.find((b) => b.id === 130003)!.panels.filter((p) => Math.hypot(p.center[0] - edge(10.5, 0)[0], p.center[2] - edge(10.5, 0)[2]) < 6 && p.half[0] >= 1 && p.half[1] >= 0.4 && p.half[1] < 0.65);
  assert.ok(near.length); assert.ok(RUIN[1] - RUIN[0] > 1);
});
