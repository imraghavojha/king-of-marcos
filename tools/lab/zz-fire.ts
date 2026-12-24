import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import mission from '../../content/missions/12-quiet-floor/index.ts';
import { climbs } from '../../content/missions/12-quiet-floor/fire.ts';
import { fireCourse, FIVE, FOUR, SEVEN, SIX } from '../../content/missions/12-quiet-floor/well.ts';
import { led } from '../../src/lab/adapter.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import { quietFloor } from '../../src/client/stage/missions/12.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { person } from '../../tools/lab/person.ts';

// The fire climbs: the big moment of mission 12, in the real house. That nobody can miss it is measured by `npm run lab -- moments 12`.
const M = mission as unknown as Mission, built = { skip: !existsSync('assets/built/' + INDEX_PATH) }, STEPS = climbs.steps.map((s) => s.id);
const { levelFor } = await import('../../tools/lab/level.ts');
const { Session } = await import('../../src/lab/session.ts');
const level = built.skip ? null : await levelFor(M.id);

interface How { act?: string; crew?: number; seed?: number; bell?: boolean; blind?: boolean; until?: (p: Play) => boolean; each?: (p: Play) => void; seconds?: number }
interface Play { g: InstanceType<typeof Session>['game']; s: Snapshot; events: SimEvent[]; heard: string[]; steps: [string, number][]; t: number; low: number }
/** Somebody plays it who does nothing wrong. */
function play({ act = 'fire', crew = 1, seed = 1, bell = false, blind = true, until = (p) => p.heard.includes('big/over'), each, seconds = 200 }: How = {}): Play {
  const names = ['raghav', 'aadin', 'mohit', 'dhruv'] as const, players = names.slice(0, crew).map((character, id) => ({ id, character, name: '' }));
  const session = new Session({ mission: M.id, seed, players, act }, level!()), g = session.game, who = players.map((_, i) => person(g, seed + 31 * i, i));
  const p: Play = { g, s: { tick: 0, players: g.s.players, soldiers: g.s.army.view, vehicles: g.s.vehicles, objective: g.s.objective, props: g.s.props, people: g.s.people, pickups: g.s.pickups }, events: [], heard: [], steps: [], t: 0, low: 100 };
  if (bell) g.runtime.act({ signal: 'alkek/dark' });
  for (; p.t < seconds * 30 && !until(p); p.t++) {
    ({ snapshot: p.s, events: p.events } = session.step(who.map((w) => w.play(led(g, p.s))), ...who.map((w) => w.look)));
    for (const e of p.events) {
      if (e.type === 'brought') who[g.s.players.findIndex((q) => q.id === e.player)]?.brought(e.yaw);
      if (e.type === 'mission' && e.phase) { p.heard.push(e.phase); if (e.phase.startsWith('big/')) p.steps.push([e.phase.slice(4), p.t / 30]); }
    }
    for (const q of g.s.players) p.low = Math.min(p.low, q.health);
    if (!blind && p.t === 2) { const a = g.s.army; for (let i = 0; i < a.view.count; i++) if (a.boss[i]) a.hp[i] = 0; }
    each?.(p);
  }
  return p;
}

// Scratch of mission 12: where he is in every second from the jump on, in the game that failed.
for (const how of [{ blind: false, seed: 3 }, { bell: true, seed: 2 }, { seed: 4 }, { seed: 5 }] as How[]) {
  const out: string[] = []; let last = 0, from = -1;
  play({ ...how, each: (q) => {
    const p = q.g.s.players[0], step = q.steps.at(-1)?.[0];
    if (step === 'caught' || step === 'sheet' || step === 'bell') from = from < 0 ? q.t : from;
    if (from < 0) return;
    const fell = last - p.position[1]; last = p.position[1];
    if ((q.t - from) % 30 === 0 || (fell > 0.25 && (q.t % 4 === 0)) || p.position[1] < 12.4 && (q.t - from) % 10 === 0) out.push(`${((q.t - from) / 30).toFixed(1)}s ${step} [${p.position.map((n) => n.toFixed(1)).join()}] vy ${p.velocity[1].toFixed(1)} hp ${Math.round(p.health)} ${p.stance}${p.stunt ? ' ' + p.stunt.kind : ''} goal ${q.g.s.objective?.target?.map((n) => n.toFixed(0)).join()}`);
  } });
  console.log(JSON.stringify(how) + '\n  ' + out.slice(0, 70).join('\n  '));
}
