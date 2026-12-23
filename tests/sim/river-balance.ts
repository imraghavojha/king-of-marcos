// In-memory authored alternatives. The mission on disk is never edited.
import { readFileSync } from 'node:fs';
import { city, ground } from '../missions/b-places.ts';
import { pilot } from '../missions/b-pilot.ts';
import { plans } from '../missions/b-plans.ts';
import { loadMission } from '../../content/missions/index.ts';
import { Game } from '../../src/sim/index.ts';
import { PARKED_PATH } from '../../src/shared/parked.ts';
import { config } from './arenas.ts';
import type { Action } from '../../src/sim/mission.ts';
const original = await loadMission('07-high-water');
const buildings = city([original.start, ...Object.values(original.areas).map((a) => a.center)], 90);
const parked = JSON.parse(readFileSync('assets/built/' + PARKED_PATH, 'utf8'));
for (const change of process.argv.length > 2 ? process.argv.slice(2) : ['base', 'pin']) {
  const mission = {
    ...original,
    objectives: original.objectives.map((o) => {
      function tune(action: Action): Action {
        if (!('spawn' in action)) return action;
        const q = action.spawn;
        if (change.includes('pin') && o.id === 'Pull the first pin' && q.unit === 'crossbowman')
          return { spawn: { ...q, unit: 'hookman' } };
        if (change.includes('bank') && o.id === 'Hold the west bank' && q.unit === 'longbowman')
          return { spawn: { ...q, unit: 'spearman', at: 'westLawn' } };
        if (change.includes('bridge') && o.id === 'Clear the lower bridge' && q.unit === 'firePot')
          return { spawn: { ...q, unit: 'netter', at: 'westLawn' } };
        if (change.includes('finish') && o.id === 'Finish the bridgehead' && q.unit === 'pavise')
          return { spawn: { ...q, count: 1 } };
        return action;
      }
      const triggers = o.triggers?.map((t) => ({ ...t, actions: t.actions.map(tune) }));
      if (change.includes('rush') && o.id === 'Hold the west bank')
        triggers?.push({
          after: 36,
          actions: [
            { spawn: { at: 'westLawn', unit: 'dog', fixed: true } },
            { spawn: { at: 'westLawn', unit: 'netter', fixed: true } },
          ],
        });
      if (change.includes('shield') && o.id === 'Finish the bridgehead')
        triggers?.push({ after: 22, actions: [{ spawn: { at: 'eastSteps', unit: 'pavise', fixed: true } }] });
      return { ...o, start: o.start?.map(tune), triggers };
    }),
  };
  for (const skill of [0, 1]) {
    let wins = 0,
      downs = 0,
      retries = 0;
    const failures = [];
    for (let seed = 1; seed <= 4; seed++) {
      const g = new Game({ ...config(seed), mission: mission.id }, { mission, buildings, ground: ground(), parked });
      const bot = pilot(mission, plans[7], skill, seed, g.world);
      let { snapshot: s } = g.tick(),
        last = '',
        since = 0,
        retry = 0;
      for (let t = 0; t < 45000 && s.objective && retry < 4; t++) {
        if (last !== s.objective.id) {
          last = s.objective.id;
          since = t;
        }
        if (t - since > 6000) break;
        g.input(0, bot(s, 0));
        const result = g.tick();
        s = result.snapshot;
        for (const e of result.events) {
          if (e.type === 'playerDowned') downs++;
          if (e.type === 'mission' && e.phase === 'restore') retry++;
        }
      }
      retries += retry;
      if (!s.objective) wins++;
      else failures.push(s.objective.id);
    }
    console.log({ change, skill, wins, downs, retries, failures });
  }
}
