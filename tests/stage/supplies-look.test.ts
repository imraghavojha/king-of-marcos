import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { common } from '../../src/client/stage/common.ts';
import { SCORES } from '../../src/client/stage/missions.ts';
import { Frame, Timeline, type Model, type Note } from '../../src/client/stage/score.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { levelFor } from '../../tools/lab/level.ts';

// A bag, a chest or a toolbox that helps has no key and no mark, only its look. So whatever looks like that has to help: it lies
// there as a supply, or the key says something at it. ONLY=09,14 looks at some missions, LIST=1 says what stands where.
const LOOKS: Model[] = ['aid', 'ammo', 'tools'], TWINS = ['satchel', 'woodChest', 'greyToolbox'] as Model[];
const skip = existsSync('assets/built/city') ? false : 'the city is not built here: tools/cloud/setup.sh';
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('what a mission only puts there looks like nothing one can take, and what lies there to be taken keeps its look', () => {
  const m = { id: 'x', objectives: [], areas: {} } as unknown as Mission;
  const f = new Frame(m, { tick: 0, players: [{ position: [0, 0, 0] }], props: [], pickups: [{ reward: 'heal', position: [0, 0, 0] }, { reward: 'ammo', position: [1, 0, 0] }, { reward: 'repair', position: [2, 0, 0] }] } as unknown as Snapshot, new Map(), 'a', 0);
  common(f, null, 1);
  assert.deepEqual(f.notes.filter((n) => LOOKS.includes(n.model)).map((n) => n.model), LOOKS);
  f.notes.length = 0;
  for (const look of LOOKS) f.put('here/' + look, look, [0, 0, 0]);
  assert.deepEqual(f.notes.map((n) => n.model), TWINS);
});

const only = process.env.ONLY?.split(',');
for (const id of Object.keys(SCORES).filter((k) => !only || only.some((o) => k.startsWith(o))))
  test(`${id}: whatever looks like a supply is one, in every act`, { skip }, async () => {
    const level = await levelFor(id), score = await SCORES[id](), wrong = new Set<string>(), list = new Set<string>();
    const look = (g: Game, act: string, n: Note) => {
      const at = n.position.map((v) => Math.round(v * 10) / 10).join(', ');
      if (TWINS.includes(n.model)) list.add(`decoration  ${n.model}  ${n.key}  ${at}`);
      if (!LOOKS.includes(n.model)) return;
      const near = g.s.props.filter((p) => p.active && flat(p.position, n.position) < 1.5 && Math.abs(p.position[1] - n.position[1]) < 2).map((p) => p.id);
      list.add(`real        ${n.model}  ${n.key}  ${at}  key: ${near.join(' ') || 'none'}`);
      if (!near.length) wrong.add(`${act}: ${n.key} at ${at} looks like a supply, and nobody can take it`);
    };
    for (const { id: act } of level().mission.acts ?? level().mission.objectives) {
      const l = level(), g = new Game({ mission: id, seed: 4, players: [{ id: 0, character: 'raghav', name: '' }] }, l), line = new Timeline();
      startAt(g, act);
      for (let i = 0; i < 90; i++) {
        g.s.players[0].health = 100;
        const { snapshot, events } = g.tick() as { snapshot: Snapshot; events: SimEvent[] };
        const f = line.read(g.mission, snapshot, events);
        if (i % 30 !== 29) continue;
        // Small scenes are drawn only for somebody near them: in the last picture he stands at every usable thing in turn.
        const here = snapshot.players[0].position, from = i < 89 ? [here] : [here, ...g.s.props.map((p) => p.position)];
        for (const position of from) {
          f.notes.length = 0;
          f.s = { ...snapshot, players: [{ ...snapshot.players[0], position }] };
          score(f);
          for (const n of f.notes) look(g, act, n);
        }
      }
    }
    if (process.env.LIST) for (const s of list) console.log(`${id.slice(0, 2)}  ${s}`);
    assert.deepEqual([...wrong], []);
  });
