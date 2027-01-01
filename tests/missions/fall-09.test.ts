import assert from 'node:assert/strict';
import test from 'node:test';
import { airOf, building, HEAP, levels, LOW, spot, STOREYS, UPPER } from '../../content/missions/09-top-down/places.ts';
import { toWorld } from '../../src/shared/course.ts';
import { built, M, member } from './tower.ts';

// The owner's words: the house hung in the air for three seconds, and then it was eaten away high up in the sky.
test('at the end the house comes down in one piece: nothing above the ground floor breaks where it stood', built, async () => {
  const { startAt } = await import('../../src/sim/start-at.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { Game } = await import('../../src/sim/index.ts');
  const g = new Game({ mission: M.id, seed: 5, players: [member(0)] } as never, (await levelFor(M.id))() as never);
  startAt(g, 'look');
  const w = g.world, c = w.course!, base = w.panelBase(building)!, pieces = [...STOREYS, ...UPPER, ...HEAP].map((id) => c.piece(id)), high: number[] = [];
  for (let i = base; w.boxes[i]?.b === building; i++) if (w.boxes[i].owner === i && w.boxes[i].panel.center[1] > levels[2]) high.push(i);
  assert.ok(high.length > 800, 'the house is there: ' + high.length);
  let begun = 0;
  const broke: string[] = [], order: string[] = [];
  for (let k = 0; k < 30 * 16; k++) {
    g.input(1, { seq: k + 1, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
    for (const e of g.tick().events) {
      if (e.type === 'collapse' && e.building === building) for (const p of e.panels) if (w.boxes[base + p].panel.center[1] > levels[2]) broke.push(`${p} at ${k}`);
      if (e.type === 'heave' && e.what === 'break' && STOREYS.includes(e.piece)) order.push(e.piece);
    }
    if (!begun && c.begun(pieces[0])) begun = g.s.time;
  }
  assert.ok(begun, 'it falls');
  assert.deepEqual([...new Set(pieces.map((i) => c.state.starts[i]))].length, 1, 'all of it at once');
  assert.deepEqual(broke, [], 'these broke in the air');
  assert.deepEqual(order, STOREYS, 'every storey when it gets to the ground, the lowest first');
  // Afterwards there is a heap: the roof in parts, each leaning its own way, between the height of a man and two storeys above the ground.
  const lies = HEAP.map((id) => { const i = c.piece(id), b = c.def.pieces![i].blocks[0], top = toWorld(c.pose(i), [b.at[0], b.at[1] + b.half[1], b.at[2]]); assert.ok(!c.state.gone.includes(i) && !c.moving(i, c.now), id + ' lies there'); return top[1] - levels[0]; });
  assert.ok(Math.min(...lies) > 1.7 && Math.max(...lies) > 5 && Math.max(...lies) < 9, 'heights ' + lies.map((y) => y.toFixed(1)));
  for (const id of ['things', 'stub', 'car']) assert.ok(c.state.gone.includes(c.piece(id)), id + ' goes with it');
  // And nothing of ours carries anybody, or a box, up there: the men at the feast sat here.
  assert.ok(w.groundHeight(...spot(11, -3, 7).filter((_, k) => k !== 1) as [number, number], levels[10] + 0.3) < levels[2], 'no floor is left on eleven');
  assert.equal(high.filter((i) => w.hp[i] > 0).length, 0, 'and nothing of it stays up there');
});

// Played from the beginning the stones have taken six storeys by then. Only four and the shafts are left to fall.
test('when the stones have taken everything above five, the fifth storey lies there in parts at the end, and dust comes only out of what still stood', built, async () => {
  const { startAt } = await import('../../src/sim/start-at.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { Game } = await import('../../src/sim/index.ts'), { drop } = await import('../../content/missions/09-top-down/tower.ts'), { stages } = await import('../../content/missions/09-top-down/stages.ts');
  const g = new Game({ mission: M.id, seed: 5, players: [member(0)] } as never, (await levelFor(M.id))() as never);
  startAt(g, 'look');
  const w = g.world, c = w.course!, base = w.panelBase(building)!;
  for (let n = 0; n < 6; n++) { drop(g.runtime as never, stages[n], false); g.s.counters['fell/' + n] = g.s.time; }
  for (let k = 0; k < 30 * 16; k++) { g.input(1, { seq: k + 1, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); }
  assert.ok(!c.begun(c.piece('storey5')), 'it goes in parts');
  assert.deepEqual(STOREYS.map((_, i) => i + 2).filter((n) => c.begun(c.piece(airOf(n)))), [2, 3, 4, 5], 'these still stood');
  const tops = LOW.map((id) => { const i = c.piece(id), b = c.def.pieces![i].blocks[0]; assert.ok(c.begun(i) && !c.state.gone.includes(i) && !c.moving(i, c.now), id + ' lies there'); return toWorld(c.pose(i), [b.at[0], b.at[1] + b.half[1], b.at[2]])[1] - levels[0]; });
  assert.ok(Math.min(...tops) > 1.2 && Math.max(...tops) > 4 && Math.max(...tops) < 8, 'heights ' + tops.map((y) => y.toFixed(1)));
  for (let i = base; w.boxes[i]?.b === building; i++) if (w.boxes[i].owner === i && w.boxes[i].panel.center[1] > levels[2]) assert.ok(!(w.hp[i] > 0), 'panel ' + (i - base) + ' stays up there');
});
