import assert from 'node:assert/strict';
import test from 'node:test';
import { Game, type Act } from '../../src/sim/index.ts';
import { startAt } from '../../src/sim/start-at.ts';
import { arena, config } from './arenas.ts';

const act = (id: string): Act => ({ id, region: ['yard'], beacon: null, quiet: true, done: () => false });
const scene = (...acts: Act[]) => new Game(config(1, 2), { mission: arena({
  acts, areas: { yard: { center: [0, 0, 0], radius: 60 } },
  props: ['lock', 'bell'].map(id => ({ id, via: 'use', at: 'yard', actions: [] })),
}) });

test('the entrance comes from the preceding act in its settled world, before the next arrival', () => {
  const asked: string[] = [];
  const g = scene(
    { ...act('street'), settle: [{ setProp: 'bell', active: false }] },
    { ...act('yard'), arrive: [{ setProp: 'lock', active: false }, { signal: 'film/yard' }],
      settle: [{ moveProp: 'bell', at: [20, 0, 0] }, { signal: 'sky/closes' }],
      beacon: c => {
        asked.push(c.id);
        return c.id === 'yard' && !c.prop('lock')!.active && !c.prop('bell')!.active ? c.prop('bell')!.position : 'yard';
      } },
    { ...act('gate'), arrive: [{ setProp: 'bell', active: true }, { signal: 'film/gate' }] });
  const applied: string[] = [], run = g.runtime.act.bind(g.runtime);
  g.runtime.act = a => { if ('setProp' in a || 'moveProp' in a) applied.push(g.runtime.id); run(a); };
  startAt(g, 'gate');
  assert.deepEqual(applied, ['street', 'yard', 'yard', 'gate']);
  assert.deepEqual(asked, ['yard']);
  assert.ok(g.s.players.every(p => Math.abs(p.position[0] - 20) < 2));
  assert.equal(g.runtime.prop('bell')?.active, true);
  assert.deepEqual(g.events.flatMap(e => e.type === 'mission' ? e.phase : []), ['gate', 'film/gate']);
});

test('an authored entrance never calls a bypassed moving beacon with the wrong context', () => {
  const g = scene(act('home'), { ...act('out'), beacon: () => { throw Error('no journey'); } },
    { ...act('field'), resumeAt: [12, 0, 0] }, { ...act('shed'), resumeAt: [22, 0, 0] });
  startAt(g, 'shed');
  assert.ok(g.s.players.every(p => Math.abs(p.position[0] - 22) < 2));
});

test('a required set piece leaves its pickups, but its alternate path and scene do not run', () => {
  const g = scene({ ...act('hall'), big: { place: 'yard', steps: [
    { id:'quiet', matters:{at:'yard'}, actions:[{signal:'film/break'}, {reward:'huntingRifle',at:'yard'}] },
    { id:'fight', matters:{at:'yard'}, onlyDrawn:true, actions:[{reward:'pistol',at:'yard'}] },
  ] } }, act('armed'));
  startAt(g,'armed');
  assert.deepEqual(g.s.pickups.map(q => q.reward), ['huntingRifle']);
  assert.deepEqual(g.events.flatMap(e => e.type === 'mission' ? e.phase : []), ['armed']);
});
