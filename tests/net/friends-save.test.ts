import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { journal } from '../../server/friends-save.ts';
import { hosted } from '../../server/host-sim.ts';
import { Game } from '../../src/sim/index.ts';
import { Room } from '../../server/room.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { arena, config } from '../sim/arenas.ts';

test('a fresh host can restore the checkpoint, crew gear, mission memory and subsequent wipes', t => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-friends-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const disk = journal(dir), setup = config(246, 2);
  assert.equal(disk.load(), null);
  const game = new Game(setup, { mission: arena() });
  game.s.counters.crane = 4;
  game.s.players[1].reserve = 13;
  game.s.kit[1].grenades = 1;
  game.s.checkpoint = true;
  const sim = hosted(game);
  sim.tick();
  const checkpoint = sim.savedCheckpoint!()!;
  assert.ok(checkpoint);
  disk.save({ ...setup, checkpoint, campaign: { bus: 'relief' }, difficulty: 'hard', told: [{ signal: 'sky/thread', tick: 1 }] });
  const saved = journal(dir).load()!;
  assert.equal(saved.campaign.bus, 'relief');
  assert.equal(saved.told[0].signal, 'sky/thread');
  assert.deepEqual(saved.checkpoint!.state.hp, checkpoint.state.hp);
  const second = new Game(setup, { mission: arena() });
  hosted(second).loadCheckpoint!(saved.checkpoint!);
  assert.equal(second.s.counters.crane, 4);
  assert.equal(second.s.players[1].reserve, 13);
  assert.equal(second.s.kit[1].grenades, 1);
  second.s.counters.crane = 55;
  second.restore();
  assert.equal(second.s.counters.crane, 4);
  disk.save({ ...saved, mission: 'another', checkpoint: undefined });
  assert.equal(journal(dir).load()!.mission, 'another');
  assert.equal(journal(dir).load()!.checkpoint, undefined);
});

async function quiet<T>(run: () => Promise<T> | T): Promise<T> {
  const { error } = console;
  console.error = () => {};
  try { return await run(); } finally { console.error = error; }
}

test('half a file on the disk: the save before it counts, and without any a new game begins', t => quiet(() => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-friends-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { players, seed } = config(1, 2), one = { players, seed, campaign: {}, difficulty: 'hard' as const, told: [] }, file = join(dir, 'friends-v1.bin');
  journal(dir).save({ ...one, mission: 'first' });
  journal(dir).save({ ...one, mission: 'second' });
  writeFileSync(file, readFileSync(file).subarray(0, 40));
  assert.equal(journal(dir).load()!.mission, 'first');
  // The broken one is not what the next save keeps.
  journal(dir).save({ ...one, mission: 'third' });
  writeFileSync(file, 'x');
  assert.equal(journal(dir).load()!.mission, 'first');
  writeFileSync(join(dir, 'friends-v1.before.bin'), '');
  assert.equal(journal(dir).load(), null);
}));

test('friends go on with their act when the checkpoint is of another version or broken, and the host hears when nothing can be saved', t => quiet(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-friends-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // Not by the rights of the folder: whoever runs this as root may write everywhere.
  let full = false;
  const disk = journal(dir), saves = { load: disk.load, save(p: Parameters<typeof disk.save>[0]) { if (full) throw new Error('No space left on the disk'); disk.save(p); } };
  const areas = { here: { center: [0, 0, 0] as [number, number, number], radius: 60, height: 20 } }, act = (id: string) => ({ id, region: ['here'], beacon: 'here', enter: 'done' as const, quiet: true as const, done: () => false });
  const open = async (build: string, continueGame: boolean) => {
    let game!: Game;
    const texts: string[] = [];
    const room = new Room({ code: 'ABCDE', mission: CAMPAIGN[0], journal: saves, build,
      createSim: async (config) => hosted(game = new Game(config, { mission: arena({ id: config.mission, areas, acts: [act('one'), act('two'), act('three')] }) })),
      out: { send(_, data) { if (typeof data === 'string') texts.push(JSON.parse(data).t); }, close() {} } });
    await room.join(1, { t: 'hello', protocol: '', action: 'create', lobby: true, continueGame });
    room.message(1, JSON.stringify({ t: 'begin' }));
    for (let n = 0; n < 500 && !texts.includes('welcome'); n++) await new Promise((r) => setTimeout(r, 20));
    await new Promise((r) => setTimeout(r, 20));
    return { room, texts, game: () => game, run: (n: number) => { while (n--) room.step(); } };
  };
  const first = await open('a', false);
  first.run(5); first.game().s.next = 'two'; first.run(5);
  first.game().s.players[0].position = [4, 0, 4]; first.game().s.checkpoint = true; first.run(2);
  first.room.close('room-closed');
  const same = await open('a', true);
  assert.deepEqual(same.game().s.players[0].position.map(Math.round), [4, 0, 4]);
  same.room.close('room-closed');
  const newer = await open('b', true);
  assert.equal(newer.game().s.objective?.id, 'two');
  newer.run(20);
  assert.equal(newer.game().s.objective?.id, 'two');
  assert.equal(newer.room.closed, false);
  newer.room.close('room-closed');
  const saved = journal(dir).load()!;
  journal(dir).save({ ...saved, checkpoint: undefined, told: [{ signal: 'stacks/lost', tick: 92 }] });
  const onlyName = await open('b', true);
  assert.equal(onlyName.game().s.objective?.id, 'two');
  assert.deepEqual(journal(dir).load()!.told, [{ signal: 'stacks/lost', tick: 0 }]);
  onlyName.game().mission.acts![1].beats = [{ id: 'count', when: () => true, actions: [{ signal: 'stacks/safe' }] }];
  onlyName.game().s.next = 'complete';
  onlyName.run(2);
  assert.equal(journal(dir).load()!.campaign.freed?.binder, false, 'a replayed count overwrote the old loss');
  onlyName.room.close('room-closed');
  journal(dir).save({ ...saved, checkpoint: { ...saved.checkpoint!, state: { ...saved.checkpoint!.state, kit: undefined } as never } });
  const broken = await open('b', true);
  assert.equal(broken.game().s.objective?.id, 'two');
  full = true;
  broken.game().s.checkpoint = true; broken.run(2); broken.game().s.checkpoint = true; broken.run(2);
  assert.equal(broken.texts.filter((t) => t === 'unsaved').length, 1);
  assert.equal(broken.room.closed, false);
}));
