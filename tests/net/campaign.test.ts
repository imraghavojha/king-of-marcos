import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanCampaign } from '../../content/missions/campaign.ts';
import { parseText } from '../../server/guard.ts';
import { Room } from '../../server/room.ts';
import type { Welcome } from '../../src/client/core/net-protocol.ts';
import { PROTOCOL } from '../../src/shared/codec.ts';
import type { SessionConfig, SimEvent } from '../../src/shared/types.ts';
import { createHostedSim } from './battle.ts';

async function open(campaign?: SessionConfig['campaign']) {
  const configs: SessionConfig[] = [], sent: { connection: number; text: Welcome }[] = [];
  let say: string[] = [], time = 0, sim = 0;
  const room = new Room({
    code: 'ABCDE', mission: 'battle-10', campaign, now: () => time, out: { send: (connection, data) => { if (typeof data === 'string' && data.includes('"welcome"')) sent.push({ connection, text: JSON.parse(data) }); }, close: () => assert.fail('thrown out') },
    createSim: async (config) => {
      configs.push(structuredClone(config));
      const real = await createHostedSim(config);
      return { input: real.input, leave: real.leave, join: real.join, broken: () => ({}), tick() { const r = real.tick(), events: SimEvent[] = say.map((phase) => ({ type: 'mission', id: 'battle-10', phase })); say = []; return { snapshot: { ...r.snapshot, tick: sim++ }, events }; } };
    },
  });
  await room.join(1, { t: 'hello', protocol: PROTOCOL, action: 'join' });
  await room.join(2, { t: 'hello', protocol: PROTOCOL, action: 'join' });
  return { room, configs, sent, step(...phases: string[]) { say = phases; time += 34; room.step(); }, back(tick: number) { sim = tick; }, async next(id: string) { room.message(1, JSON.stringify({ t: 'mission', id })); await new Promise((r) => setTimeout(r, 20)); } };
}

test('what a mission decides goes into the next one of the room, and everybody is told', async () => {
  const r = await open({ freed: { kitchen: true } });
  assert.deepEqual(r.configs[0].campaign, { freed: { kitchen: true } });
  r.step('sky/closes'); r.step('car/home', 'complete');
  await r.next('battle-50');
  const want = { freed: { kitchen: true }, sky: 'closed', car: 'home' };
  assert.deepEqual(r.configs.at(-1)!.campaign, want);
  for (const who of [1, 2]) assert.deepEqual(r.sent.filter((s) => s.connection === who).at(-1)!.text.campaign, want);
});
test('what a checkpoint takes back, or a mission that is not finished, decides nothing', async () => {
  const r = await open();
  r.step(); r.step('orsola/dead'); r.back(1); r.step('restore'); r.step('orsola/paroled', 'complete');
  await r.next('battle-50');
  assert.deepEqual(r.configs.at(-1)!.campaign, { captains: { orsola: 'paroled' } });
  r.step('bus/relief');
  await r.next('battle-10');
  assert.deepEqual(r.configs.at(-1)!.campaign, { captains: { orsola: 'paroled' } });
});
test('a campaign from the net holds only what a campaign can hold, and fits into the greeting', () => {
  assert.deepEqual(cleanCampaign({ freed: { kitchen: true, moon: true, square: 'x' }, captains: { guild: 'dead', orsola: 'king' }, bus: 3, car: 'lost', sky: 'thread', __proto__: { a: 1 } }), { freed: { kitchen: true }, captains: { guild: 'dead' }, car: 'lost', sky: 'thread' });
  for (const v of [null, 4, 'x', [], { freed: [], captains: null }]) assert.deepEqual(cleanCampaign(v), {});
  const full = { freed: Object.fromEntries(['kitchen', 'stadium', 'square', 'court', 'theatre', 'river', 'binder'].map((s) => [s, true])), captains: { pilgrims: 'paroled', redBoar: 'paroled', orsola: 'paroled', guild: 'paroled' }, bus: 'relief', car: 'home', sky: 'closed' };
  const hello = JSON.stringify({ t: 'hello', protocol: PROTOCOL, build: 'x'.repeat(40), action: 'create', name: 'W'.repeat(16), character: 'raghav', mission: '08-command-performance', difficulty: 'regular', habits: Array(8).fill(100), campaign: full });
  const read = parseText(hello);
  assert.ok(read?.t === 'hello'); assert.deepEqual(read.campaign, full);
});
test('a friend who comes in after something was decided takes it home, and nothing of what the host decided before', async () => {
  const r = await open({ freed: { kitchen: true } });
  r.step('orsola/dead');
  await r.room.join(3, { t: 'hello', protocol: PROTOCOL, action: 'join' });
  r.step('complete');
  // And one who comes back when the mission is over.
  await r.room.join(4, { t: 'hello', protocol: PROTOCOL, action: 'join' });
  const last = r.sent.filter((s) => s.connection === 4).at(-1)!.text;
  assert.ok(last.completed);
  assert.deepEqual(last.decided, { captains: { orsola: 'dead' } });
  assert.deepEqual(last.campaign, { freed: { kitchen: true }, captains: { orsola: 'dead' } });
  await r.next('battle-50');
  assert.equal(r.sent.at(-1)!.text.decided, undefined);
});
