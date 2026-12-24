import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FIRST_LIFE, LIFE, Man } from './march.ts';
import { backup } from './standin.ts';
import { dressUp } from './outfit.ts';
import { lookOf } from '../../../shared/look.ts';

const pack = new URL('../../../../assets/built/characters/army/motion.json', import.meta.url);

test('every staged scene has clips in the pack', { skip: existsSync(pack) ? false : 'No built army pack' }, () => {
  const { clips } = JSON.parse(readFileSync(pack, 'utf8')) as { clips: { cls?: string; mood?: string; layer: string; loop: boolean }[] };
  for (const name of LIFE) {
    const own = clips.filter((c) => c.mood === 'life' && c.cls === name);
    assert.ok(own.length > 0, name);
    assert.ok(own.every((c) => c.layer === 'full' && c.loop), name);
  }
});

test('neighbours take different parts in a scene, and a missing scene is no error', () => {
  const data = backup(),
    part = (name: string) => ({ ...data.clips[0], name, cls: 'chat', mood: 'life' }),
    told = { ...data, clips: [...data.clips, part('a'), part('b')] },
    man = (id: number) => new Man(data, dressUp(data, lookOf('levy', 0)), id, 0, 0),
    chat = FIRST_LIFE + LIFE.indexOf('chat');
  assert.notEqual(man(4).scene(told, chat), man(5).scene(told, chat));
  assert.equal(man(4).scene(data, chat), undefined);
});
