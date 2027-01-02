import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { Game } from '../../src/sim/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';

// settle() of src/sim/structures.ts takes a wall a mission has brought along out of the world while the prop of the same name is not active. It runs in every mission, so
// a wall that merely happens to be called like a prop would be gone without anybody having opened it. Here stands every one that may go, with its panels, and what opens it.
// A new one turns this red: look at the place without it, then write it down.
const MAY_GO: Record<string, Record<string, number>> = {
  '04-new-year': { bars: 1, back: 1, farBars: 1, farBack: 1, mouth: 1, grilleA: 1, grilleB: 1, grilleS: 1 },
  '05-still-water': { bandstand: 21, door: 2, boards: 1, stone: 8 },
  '06-home-court': { gateBar: 1 },
  '07-high-water': { dam: 6 },
  '09-top-down': { nineShut: 1 },
  '10-epiphany': { waitingShut: 1 },
  '12-quiet-floor': { exitShut: 1 },
  '15-open-gym': { gateFront: 1 },
};
const missions = async () => Promise.all(readdirSync('content/missions').filter((d) => /^\d\d-/.test(d)).map(async (d) => Object.values(await import(`../../content/missions/${d}/index.ts`)).find((m) => !!(m as Mission)?.acts) as Mission));
const named = (m: Mission) => (m.structures ?? []).filter((s) => m.props?.some((p) => p.id === s.name));

test('the walls that go with a prop are these and no others, in all sixteen missions', async () => {
  const all = await missions();
  assert.equal(all.length, 16);
  for (const m of all) assert.deepEqual(Object.fromEntries(named(m).map((s) => [s.name, s.panels.length])), MAY_GO[m.id] ?? {}, m.id);
});

const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh';
for (const id of Object.keys(MAY_GO)) test(`${id}: at the start of every act each of them stands exactly while its prop does`, { skip }, async () => {
  const mission = (await missions()).find((m) => m.id === id)!, level = await levelFor(id);
  for (const act of mission.acts ?? []) {
    const g = new Game({ mission: id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
    startAt(g, act.id); for (let t = 0; t < 10; t++) g.tick();
    for (const s of named(mission)) {
      const base = g.world.panelBase(s.id)!, active = g.s.props.find((p) => p.id === s.name)!.active, away = s.panels.filter((_, i) => g.world.hiddenHp.has(base + i)).length;
      assert.equal(away, active ? 0 : s.panels.length, `${act.id}: ${s.name} is ${active ? 'there' : 'open'}`);
    }
  }
});
