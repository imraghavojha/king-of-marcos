import assert from 'node:assert/strict';
import test from 'node:test';
import { building, levels, spot, STOREYS, UPPER } from '../../content/missions/09-top-down/places.ts';
import { built, M, member } from './tower.ts';

// The owner's words: the house hung in the air for three seconds, and then it was eaten away high up in the sky.
test('at the end the house comes down in one piece: nothing above the ground floor breaks where it stood', built, async () => {
  const { startAt } = await import('../../src/sim/start-at.ts'), { levelFor } = await import('../../tools/lab/level.ts'), { Game } = await import('../../src/sim/index.ts');
  const g = new Game({ mission: M.id, seed: 5, players: [member(0)] } as never, (await levelFor(M.id))() as never);
  startAt(g, 'look');
  const w = g.world, c = w.course!, base = w.panelBase(building)!, pieces = [...STOREYS, ...UPPER].map((id) => c.piece(id)), high: number[] = [];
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
  for (const id of ['things', 'stub', 'car']) assert.ok(c.state.gone.includes(c.piece(id)), id + ' goes with it');
  // And nothing of ours carries anybody, or a box, up there: the men at the feast sat here.
  assert.ok(w.groundHeight(...spot(11, -3, 7).filter((_, k) => k !== 1) as [number, number], levels[10] + 0.3) < levels[2], 'no floor is left on eleven');
  assert.equal(high.filter((i) => w.hp[i] > 0).length, 0, 'and nothing of it stays up there');
});
