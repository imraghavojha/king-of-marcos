import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { TALKS } from '../../content/missions/10-epiphany/market.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { living, locate, onStageCut, Speaking, type Speech } from '../../src/client/stage/lines.ts';
import { around, Mind } from '../../src/client/stage/folk/mind.ts';
import { Timeline, type Note } from '../../src/client/stage/score.ts';
import { ANIMS, CHARACTERS, UNITS } from '../../src/shared/constants.ts';
import { BOSSES } from '../../src/shared/look.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../src/shared/types.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { kinds, mouths, named } from '../../src/sim/voices.ts';
import { book } from '../../tools/lab/words.ts';

// Every line comes from somebody who is there, or from a thing or from off the screen on purpose. Never from where the goal is.
type Line = Extract<SimEvent, { type: 'line' }>;
interface Man { id: number; unit: (typeof UNITS)[number]; at: Vec3; dead?: boolean; group?: string }
const army = (men: Man[]) => ({ count: men.length, id: Uint16Array.from(men, (m) => m.id), unit: Uint8Array.from(men, (m) => UNITS.indexOf(m.unit)), anim: Uint8Array.from(men, (m) => (m.dead ? ANIMS.indexOf('death') : 0)),
  phase: new Float32Array(men.length), x: Float32Array.from(men, (m) => m.at[0]), y: Float32Array.from(men, (m) => m.at[1]), z: Float32Array.from(men, (m) => m.at[2]), yaw: new Float32Array(men.length), look: new Uint16Array(men.length), flags: new Uint8Array(men.length) });
const scene = (m: Mission, men: Man[] = [], target: Vec3 | null = null) => ({ tick: 6000, vehicles: [], soldiers: army(men), props: [], ladders: [], objective: { id: (m.acts ?? m.objectives)[0].id, target, progress: 0 },
  players: [{ id: 0, character: CHARACTERS[0], health: 100, position: [...m.start] }] }) as unknown as Snapshot;
const say = (speaker: string, id: string, by?: number[]): Line => ({ type: 'line', speaker, id, ...(by && { by }) });
const own = (who: string) => who === 'player' || who === 'phone' || (CHARACTERS as readonly string[]).includes(who);
const missions = await Promise.all(CAMPAIGN.map(async (id) => ({ id, m: (await loadMission(id)) as unknown as Mission, lines: [...(await book(id))].map(([text, who]) => ({ text, who })) })));

test('where nobody is, no line of any mission comes from the goal', () => {
  const wrong: string[] = [];
  for (const { id, m, lines } of missions) {
    const goal: Vec3 = [m.start[0] + 150, m.start[1], m.start[2]], f = new Timeline().read(m, scene(m, [], goal), []);
    for (const { text, who } of lines) {
      const at = locate(say(who, text), f);
      if (Math.hypot(at.position[0] - goal[0], at.position[2] - goal[2]) < 3) wrong.push(`${id}: ${who}: ${text}`);
      else if (at.source === 'party' && !own(who) && !at.quiet) wrong.push(`${id}: loud and from nobody, ${who}: ${text}`);
    }
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} lines`);
});

test('for every line of every mission somebody is known who says it, and the mission has him', () => {
  const wrong: string[] = [], dir = new URL('../../', import.meta.url);
  for (const { id, m, lines } of missions) {
    const read = (folder: string, yes: (f: string) => boolean) => readdirSync(new URL(folder, dir)).filter((f) => f.endsWith('.ts') && yes(f)).map((f) => readFileSync(new URL(folder + f, dir), 'utf8')).join('\n');
    const code = read(`content/missions/${id}/`, (f) => f !== 'lines.ts') + read('src/client/stage/missions/', (f) => f.startsWith(id.slice(0, 2))) + readFileSync(new URL('src/client/stage/common.ts', dir), 'utf8');
    // As it stands in the code: 'gate', `gate${n}`, 'gate' + n, 'person:mate', and `life/${id}/${k}` with the id somewhere beside it.
    const there = (name: string) => {
      const bare = name.split(':')[0].replace(/\*$/, ''), open = name.includes('*'), stem = bare.replace(/\d+$/, ''), q = (t: string) => t.replace(/[/.]/g, '\\$&'), [of, id] = bare.split('/');
      return new RegExp(`['"\`](person:)?${q(bare)}${open ? '' : '[\'"`]'}`).test(code) || (stem !== bare && new RegExp(`['\`]${q(stem)}('|\\$\\{)`).test(code)) || (!!id && new RegExp(`['\`]${of}/(\\$\\{|')`).test(code) && new RegExp(`\\b${id}\\b`).test(code));
    };
    const has = (name: string) => name === 'air' || (UNITS as readonly string[]).includes(name) || (name.startsWith('@') ? !!m.areas[name.slice(1)] || !!m.props?.some((p) => p.id === name.slice(1)) || there(name.slice(1)) : there(name));
    // The client knows no groups: whoever is only called like one needs a line in `voices`.
    const body = (name: string) => (BOSSES as readonly string[]).includes(name) || new RegExp(`(actor\\(|person: |who: |\\[|person:)['"\`]?(person:)?${name}['"\`]`).test(code);
    for (const [key, v] of Object.entries(m.voices ?? {})) {
      if (!lines.some((l) => l.who === key || l.text === key)) wrong.push(`${id}: nobody says "${key}"`);
      for (const name of [v].flat()) if (!has(name)) wrong.push(`${id}: there is no ${name}`);
    }
    for (const { text, who } of lines) if (!own(who) && !named(m.voices, who, text).length && !kinds(who).length && !body(who)) wrong.push(`${id}: who is ${who}? ${text}`);
  }
  assert.deepEqual(wrong.slice(0, 30), [], `${wrong.length} of them`);
});

const [first] = missions, at = (dx: number): Vec3 => [first.m.start[0] + dx, first.m.start[1], first.m.start[2]];
const frame = (s: Snapshot, notes: Partial<Note>[] = [], m = first.m) => { const f = new Timeline().read(m, s, []); f.notes.push(...(notes as Note[])); return f; };

test('the likeliest one alive says it, and one of the army does not speak through a neighbour', () => {
  const men: Man[] = [{ id: 7, unit: 'levy', at: at(5), dead: true }, { id: 8, unit: 'levy', at: at(9) }, { id: 9, unit: 'spearman', at: at(3) }], f = frame(scene(first.m, men, at(150)), [{ key: 'person:x', model: 'actor', role: 'resident', position: at(1), yaw: 0 }]);
  assert.equal(locate(say('levy', 'Halt.', [7, 8]), f).entity, 8);
  // Whoever could have said it is dead or was never there: the nearest of them, and he is no dog, no engine and no commander.
  assert.equal(locate(say('levy', 'Halt.', [7]), f).entity, 9);
  assert.equal(locate(say('stranger', 'Halt.'), f).entity, 'person:x');
  assert.equal(locate(say('phone', 'Halt.'), f).source, 'thing');
});

test('one of the stage under his own name, and the nearest of several', () => {
  const m = { ...first.m, voices: { student: ['far', 'runner*'], horn: '@horn', ghost: 'air' } } as Mission, s = scene(m, [], at(150)), note = (key: string, dx: number) => ({ key, model: 'actor' as const, role: 'resident', position: at(dx), yaw: 0 });
  s.props = [{ id: 'horn', position: at(12), active: true }];
  const f = frame(s, [note('person:far', 20), note('person:runner3', 8), note('person:runner1', 4), note('person:mate', 9)], m);
  assert.equal(locate(say('mate', 'Here.'), f).entity, 'person:mate');
  assert.equal(locate(say('student', 'Here.'), f).entity, 'person:runner1');
  assert.deepEqual([locate(say('horn', 'Here.'), f).source, locate(say('horn', 'Here.'), f).position[0]], ['thing', at(12)[0]]);
  assert.deepEqual([locate(say('ghost', 'Here.'), f).source, locate(say('ghost', 'Here.'), f).quiet], ['air', true]);
});

test('whoever dies in the middle of his sentence says no more', () => {
  const men: Man[] = [{ id: 8, unit: 'levy', at: at(9) }], s = scene(first.m, men), cut: (Speech | null)[] = [], off = onStageCut((l) => cut.push(l)), speaking = new Speaking();
  speaking.add(locate(say('levy', 'Halt. Who goes there?', [8]), frame(s)), 10);
  speaking.update(s, 10.5);
  assert.equal(cut.length, 0);
  s.soldiers.anim[0] = ANIMS.indexOf('death');
  assert.equal(living(s, 8), -1);
  speaking.update(s, 10.6);
  speaking.update(s, 10.7);
  off();
  assert.deepEqual(cut.map((l) => l?.id), ['Halt. Who goes there?']);
});

test('the simulation names the nearest of the group who can be seen, and writes nothing down', () => {
  const men: Man[] = [{ id: 1, unit: 'levy', at: at(4), group: 'camp' }, { id: 2, unit: 'levy', at: at(6), group: 'gate' }, { id: 3, unit: 'sergeant', at: at(9), group: 'gate' }, { id: 4, unit: 'levy', at: at(12), group: 'gate2' }, { id: 5, unit: 'dog', at: at(1), group: 'gate' }, { id: 6, unit: 'levy', at: at(2), group: 'gate' }];
  const groups = ['', 'camp', 'gate', 'gate2'], hidden = new Set([2]);
  const g = (voices?: Mission['voices']) => ({ mission: { voices }, s: { players: scene(first.m).players, army: { view: army(men), hp: men.map((m) => (m.id === 6 ? 0 : 100)), group: men.map((m) => groups.indexOf(m.group!)), groups } },
    world: { covered: (...p: number[]) => men.some((m) => hidden.has(m.id) && Math.abs(m.at[0] - p[3]) < 0.01) } }) as unknown as Parameters<typeof mouths>[0];
  assert.deepEqual(mouths(g(), 'levy', 'x'), [1, 4, 2]);
  assert.deepEqual(mouths(g({ levy: 'gate' }), 'levy', 'x'), [3, 2]);
  assert.deepEqual(mouths(g({ levy: 'gate*:levy' }), 'levy', 'x'), [4, 2]);
  assert.deepEqual(mouths(g({ levy: 'gate', x: 'camp' }), 'levy', 'x'), [1]);
  assert.deepEqual(mouths(g({ levy: 'nobody' }), 'levy', 'x'), []);
  assert.deepEqual(mouths(g(), 'mate', 'x'), []);
});

test('whoever speaks looks at the player beside him, and not at the fire behind him', () => {
  const clips = Object.fromEntries(['restR', 'restL', 'holdSelf', 'cold', 'mouth', 'handsHead', 'wrap', 'phoneFilm'].map((name) => [name, { seconds: 2, loop: true }]));
  const was = { ...around }, player: Vec3 = [-2, 0, 3];
  const share = (talk: boolean) => {
    const mind = new Mind({ id: 'nurse', age: 34 } as never, 7);
    let seen = 0;
    for (let n = 0; n < 300; n++) {
      around.time = n / 30;
      const { look } = mind.think('stand', [0, 0, 0], 0, 0, talk, 'person:her', { clips } as never);
      if (look && Math.hypot(look[0] - player[0], look[2] - player[2]) < 0.01) seen++;
    }
    return seen / 300;
  };
  Object.assign(around, { sights: [{ kind: 'fire', at: [12, 0, -9], pull: 1, fear: 0 }], people: [], players: [{ at: player, head: 1.6, vx: 0, vz: 0 }] });
  try {
    assert.equal(share(true), 1);
    assert.ok(share(false) < 0.5);
  } finally { Object.assign(around, was); }
});

test('two who talk to each other are two men', () => {
  const { voices } = missions.find((q) => q.id === '10-epiphany')!.m;
  for (const talk of TALKS) {
    const mouth = [0, 1].map((k) => [...new Set(talk.says.filter(([who]) => who === k).map(([, l]) => named(voices, l.speaker, l.line).join()))]);
    assert.deepEqual([mouth[0].length, mouth[1].length, mouth[0][0] !== mouth[1][0]], [1, 1, true], talk.id);
  }
});

for (const [mission, words] of [['05-still-water', 'You hear that? Out on the lake.'], ['06-home-court', 'Lights out. Listen.']]) {
  test(mission + ': a downed Dhruv sounds like an absent Dhruv, without using a friend’s mouth', () => {
    const { m, lines } = missions.find(q => q.id === mission)!;
    const s = scene(m), friend = s.players[0];
    s.players.push({ ...friend, id: 1, character: 'dhruv', health: 0, position: at(50) });
    const event = say(lines.find(q => q.text === words)!.who, words);
    assert.equal(event.speaker, 'dhruv');
    const voice = locate(event, frame(s, [], m));
    s.players.pop();
    assert.deepEqual(voice, locate(event, frame(s, [], m)));
    assert.equal(voice.source, 'party');
    assert.equal(voice.entity, undefined);
    assert.equal(voice.quiet, undefined);
    assert.equal(voice.speaker, 'dhruv');
    assert.equal(voice.position[0], friend.position[0]);
  });
}
test('a player falling silent cuts his line once, even with a living soldier of the same id', () => {
  const s = scene(first.m, [{ id: 8, unit: 'levy', at: at(5) }]);
  const p = s.players[0];
  p.id = 8;
  const cut: (Speech | null)[] = [], off = onStageCut(line => cut.push(line)), speaking = new Speaking();
  try {
    const line = locate(say(p.character, 'Listen.'), frame(s));
    speaking.add(line, 0);
    speaking.update(s, 0.1);
    assert.equal(cut.length, 0);
    p.health = 0;
    speaking.update(s, 0.2);
    speaking.update(s, 0.3);
    assert.deepEqual(cut, [line]);
  } finally { off(); }
});
