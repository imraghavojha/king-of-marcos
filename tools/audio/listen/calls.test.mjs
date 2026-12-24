// node --test --experimental-strip-types --no-warnings tools/audio/listen/calls.test.mjs : what the army wants can be heard, from the right place, one thing at a time.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ANSWERS, BROKEN, GOALS, PHASES } from '../../../src/client/audio/calls.ts';
import { FLAT } from '../../../src/client/audio/mixer.ts';
import { specOf } from '../../../src/client/audio/sounds.ts';
import { HOUSES } from '../../../src/shared/look.ts';
import { stage } from './bench.mjs';

const root = new URL('../../../', import.meta.url).pathname, ALL = [...Object.values(GOALS), ...Object.values(ANSWERS), ...PHASES.map(([, c]) => c), BROKEN];
const at = [20, 0, -30];
function play(tier) {
  const o = stage(0), { scene, clock, ctx } = o, plays = [], music = [], play = scene.mixer.play.bind(scene.mixer); if (tier) ctx.tier = tier;
  scene.mission = 'm'; ctx.level = null;
  // As long as the real ones: what still rings must not swallow the next beat.
  scene.bank.pick = () => ({ slot: 1, seconds: 2, bytes: 1 });
  for (const k of ['goal', 'relief', 'listen']) scene.music[k] = (v) => music.push([k, v]);
  scene.mixer.play = (id, x, y, z, db = 0, flags = 0, rate = 1, delay = 0) => { const seconds = play(id, x, y, z, db, flags, rate, delay); plays.push({ id, x, z, flags, at: clock.currentTime + delay, sounds: seconds > 0 }); return seconds; };
  const run = (seconds) => { for (const end = clock.currentTime + seconds; clock.currentTime < end - 1e-6;) { clock.currentTime += 1 / 30; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.cues.update(); scene.calls.update(); } };
  const send = (phase, place = at) => { if (!scene.calls.signal(phase, place)) scene.cues.signal(phase, place); };
  run(1); return { ...o, plays, music, run, send };
}

test('eight goals and eight habits, as docs/DIRECTOR.md names them, and no two with the same rhythm', () => {
  const doc = fs.readFileSync(root + 'docs/DIRECTOR.md', 'utf8'), rows = (from, to) => [...doc.slice(doc.indexOf(from), doc.indexOf(to)).matchAll(/^\| `([a-zA-Z]+)` \|/gm)].map((m) => m[1]).sort();
  assert.deepEqual(Object.keys(GOALS).sort(), rows('## 1.', '## 2.')); assert.deepEqual(Object.keys(ANSWERS).sort(), rows('## 2.', '## 3.'));
  const seen = new Set(); for (const c of [...Object.values(GOALS), ...Object.values(ANSWERS)]) { const k = c.beats.map((b) => `${b[0]}@${b[2] ?? 0}`).join(); assert.ok(!seen.has(k), k); seen.add(k); }
});
const packed = [root + 'assets/built/audio/sounds.json'].find((f) => fs.existsSync(f));
test('every sound of them is in the pack of today', { skip: !packed && 'no pack here: tools/cloud/setup.sh --audio' }, () => {
  const { sfx, voice } = JSON.parse(fs.readFileSync(packed, 'utf8')), groups = new Set(Object.values(voice).map((v) => v.group)), none = specOf('no such thing');
  for (const c of ALL) { for (const [id] of c.beats) if (id !== '@horn') { assert.ok(id.split('|').some((k) => sfx[k]), `${id} is not there`); } for (const g of Object.values(c.words ?? {})) assert.ok(groups.has(g), g); }
  assert.notEqual(specOf('call.two'), none);
});
test('every beat of every call is heard, where the signal says', () => {
  for (const tier of ['high', 'low']) for (const name of [...Object.keys(GOALS).map((g) => `encounter/shields/${g}`), ...Object.keys(ANSWERS).map((h) => `answer/${h}/seen`), 'band/x/broken', 'band/x/form', 'band/x/volley', 'band/x/close']) {
    const o = play(tier); o.send(name); o.run(3); assert.ok(o.plays.length, name);
    for (const p of o.plays) { assert.ok(p.sounds, `${tier} ${name}: ${p.id} at ${p.at}`); assert.deepEqual([p.x, p.z], [20, -30], name); }
  }
});
test('no beat is lost the first time, while the sound is still being decoded', async () => {
  const o = play(), started = []; let open, ready = false; const decoded = new Promise((r) => { open = r; });
  Object.assign(o.scene.bank, { pick: () => (ready ? { slot: 1, seconds: 2, bytes: 1 } : null), has: () => true, ready: () => ready, decode: () => decoded });
  o.scene.mixer.heard = (kind, id, _t, when) => { if (kind === 'play' && id === 'pick') started.push(when); };
  const t = o.clock.currentTime; o.send('encounter/x/hold'); o.scene.calls.update(); o.clock.currentTime += 0.05; o.scene.mixer.frame(0, 1.6, 0, 0, 0, -1); ready = true; open(); await decoded; await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(started.map((v) => +(v - t).toFixed(2)), [0.05, 0.7, 1.4]);
});
test('what is quiet by nature carries as far as a horn', () => {
  for (const far of [10, 50, 90]) { const o = play(), level = (name, id) => { const v = []; o.scene.mixer.heard = (kind, clip, _t, _at, l) => { if (kind === 'play' && clip === id) v.push(20 * Math.log10(l)); }; o.send(name, [0, 0, -far]); o.run(5); return Math.max(...v); }, stake = level('encounter/x/hold', 'pick'), horn = level('encounter/x/kill', 'horn.pilgrims'); assert.ok(stake > horn - 12, `${far} m: ${stake.toFixed(0)} against ${horn.toFixed(0)}`); }
});
test('without a place it comes from nowhere in particular', () => {
  const o = play(); o.send('encounter/none/leave', null); o.scene.calls.signal('encounter/none/leave', undefined); o.run(3); assert.ok(o.plays.some((p) => p.flags & FLAT));
});
test('one thing at a time: first who comes, then what they want, and nothing that is no longer true', () => {
  const o = play(), first = (id) => o.plays.find((p) => p.id === id)?.at; o.send('special/horn'); o.send('encounter/riders/cut'); o.run(1.5); assert.equal(first('call.two'), undefined);
  o.run(1); assert.ok(first('call.two') - first('special.horn') >= 1.65);
  o.send('answer/far/seen'); o.send('encounter/shields/hold'); o.run(5); assert.ok(first('pick') - first('cart.roll') >= 1.85, 'they do not talk over each other');
  const late = play(); for (const h of ['roof', 'far', 'still']) late.send(`answer/${h}/seen`);
  Object.defineProperty(late.scene.film, 'clear', { value: true }); late.run(1); assert.equal(late.plays.length, 0, 'a film has the stage');
});
test('somebody says it the first time, and not again', () => {
  const o = play(), said = []; o.scene.voices.pick = (g) => { said.push(g); return null; }; o.scene.ctx.snapshot = { tick: 1, players: [], props: [], soldiers: { count: 1, x: [20], y: [0], z: [-30], look: [HOUSES.findIndex((h) => h.contingent === 'guild') << 10], id: [1], unit: [0], anim: [0], pose: [0], health: [1], flags: [0] } };
  o.scene.calls.signal('answer/roof/seen', at); o.scene.calls.update(); assert.deepEqual(said, ['guild.spot']); o.clock.currentTime += 20; o.scene.calls.signal('answer/roof/seen', at); o.scene.calls.update(); assert.equal(said.length, 1);
});
test('a phase does not wait: it may hurt in 0.4 s', () => {
  const o = play(); o.send('special/horn'); const now = o.clock.currentTime; o.send('band/shields/volley'); assert.ok(o.plays.some((p) => p.id.startsWith('crossbow') && p.at - now < 0.001));
  o.plays.length = 0; o.send('band/new/somersault'); assert.ok(o.plays.length, 'a phase nobody has heard of is heard'); o.plays.length = 0; o.send('band/new/somersault'); assert.equal(o.plays.length, 0, 'but once');
});
test('a band that breaks is a relief, and an old signal still finds its own sound', () => {
  const o = play(); o.send('band/shields/broken'); assert.deepEqual(o.music.at(-1), ['relief', undefined]); assert.ok(o.plays.some((p) => p.id === 'drop.shield'));
  assert.equal(o.scene.calls.signal('encounter/ambush', at), false); assert.equal(o.scene.calls.signal('tower/falls', at), false);
});
