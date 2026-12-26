// node --test --experimental-strip-types --no-warnings tools/audio/listen/crowd.test.mjs : three hundred men are one body, and the drum has them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ANIMS, TICK_DT, UNITS } from '../../../src/shared/constants.ts';
import { BEAT } from '../../../src/client/audio/tide.ts';
import { stage } from './bench.mjs';

const A = (a) => ANIMS.indexOf(a), MOODS = ['hush', 'murmur', 'roar', 'panic'];
/** A field of men from `from` to `to` metres, the last one a drummer if asked, and a clock that runs like the game. */
function field(n, from, to, drummer = false) {
  const g = stage(n), { s, ctx, clock, scene } = g;
  for (let i = 0; i < n; i++) { s.x[i] = ((i * 37) % 60) - 30; s.z[i] = -(from + ((to - from) * ((i * 61) % n)) / n); s.look[i] = i & 1023; }
  if (drummer) { s.unit[n - 1] = UNITS.indexOf('drummer'); s.x[n - 1] = 0; s.z[n - 1] = -25; }
  g.run = (seconds, fps = 60, each) => { const end = clock.currentTime + seconds; while (clock.currentTime < end - 1e-9) { clock.currentTime += 1 / fps; const t = clock.currentTime / TICK_DT; ctx.snapshot.tick = Math.floor(t) + 1; ctx.alpha = t - Math.floor(t); each?.(clock.currentTime); scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.host.update(1 / fps); scene.tide.beat(); if ((g.scan = (g.scan ?? 0) + 1 / fps) > 0.05) { g.scan = 0; scene.mixer.sweep(); } } };
  g.mood = () => MOODS[scene.tide.mood.indexOf(Math.max(...scene.tide.mood))];
  return g;
}
const shot = { type: 'shot', shooter: 0, weapon: 'huntingRifle', origin: [0, 1.5, 0], direction: [0, 0, -1], seed: 1 };
const dead = (g, i) => { g.s.anim[i] = A('death'); return { type: 'soldierDeath', soldier: g.s.id[i], unit: UNITS[g.s.unit[i]], look: 0, position: [g.s.x[i], 1, g.s.z[i]], yaw: 0, impulse: [0, 0, 0], cause: 'bullet' }; };

test('the far rows follow what they do: they murmur, roar, and run', () => {
  const g = field(300, 70, 160); g.run(3); assert.equal(g.mood(), 'murmur');
  g.s.anim.fill(A('run')); g.run(3); assert.equal(g.mood(), 'roar'); assert.equal(g.heard.filter((h) => h.id === 'mass.surge').length, 1, 'they rise once');
  g.s.anim.fill(A('flee')); g.run(3); assert.equal(g.mood(), 'panic');
  g.s.anim.fill(A('idle')); g.run(12); assert.notEqual(g.mood(), 'panic');
});
test('the first shot into the quiet makes them hold their breath, and the next ones do not', () => {
  const g = field(300, 14, 150); g.run(4); g.scene.events([shot]); g.run(0.7); assert.equal(g.mood(), 'hush');
  const n = g.heard.filter((h) => h.id === 'mass.still').length; assert.equal(n, 1);
  g.run(2); g.scene.events([shot]); g.run(1); assert.equal(g.heard.filter((h) => h.id === 'mass.still').length, 1);
});
test('one man after the other passes from the far layer into the near one, and none is lost on the way', () => {
  const g = field(300, 100, 140); let least = Infinity;
  g.run(26, 30, () => { for (let i = 0; i < 300; i++) if (g.s.z[i] < -12 - (i % 25)) g.s.z[i] += 4.5 / 30; if (g.clock.currentTime > 1) least = Math.min(least, g.scene.tide.size + g.scene.mass.size); });
  assert.ok(least > 270, `at the thinnest moment ${least.toFixed(0)} of 300 men are heard`); assert.ok(g.scene.mass.size > 250);
});
test('strokes fall on every 24th tick at any frame rate, the ranks fall in on them, and no phrase comes twice in a row', () => {
  for (const fps of [30, 47, 60, 144]) {
    const g = field(300, 14, 150, true), phrases = []; let asked = 0, seen = -1; g.run(40, fps, () => { const p = g.scene.tide.phrase; if (p && g.scene.tide.done !== seen) { seen = g.scene.tide.done; if (p[seen & 7] === 'H') asked++; } if (p && g.scene.tide.done % 8 === 0 && phrases.at(-1)?.[1] !== g.scene.tide.done) phrases.push([p, g.scene.tide.done]); });
    const strokes = g.heard.filter((h) => h.id.startsWith('drum.stroke')), hos = g.heard.filter((h) => h.id === 'mass.ho.near');
    assert.ok(strokes.length >= 48 && asked > 5 && Math.abs(hos.length - asked) <= 1, `${strokes.length} strokes, ${hos.length} calls, the phrases ask for ${asked}`);
    for (const h of [...strokes, ...hos]) { const off = h.at / (BEAT * TICK_DT); assert.ok(Math.abs(off - Math.round(off)) * BEAT * TICK_DT < 0.004, `${fps} fps: ${h.id} ${((off - Math.round(off)) * 800).toFixed(1)} ms off`); }
    for (let i = 1; i < phrases.length; i++) assert.notEqual(phrases[i][0], phrases[i - 1][0]);
    assert.equal(g.loops.filter((l) => l.id.startsWith('drum.')).length, 0, 'no second drum beside it');
  }
});
test('kill the drummer: the last stroke tumbles, nobody calls any more, and it is silent', () => {
  const g = field(300, 14, 150, true); g.run(12); g.scene.events([shot, dead(g, 299)]);
  const at = g.clock.currentTime; assert.equal(g.heard.filter((h) => h.id === 'drum.falls').length, 1);
  g.run(1.6); assert.equal(g.mood(), 'hush'); g.run(6);
  assert.equal(g.heard.filter((h) => h.at > at + 0.2 && /drum\.stroke|mass\.ho/.test(h.id)).length, 0);
});

const HOSTS = ['pilgrims', 'boar', 'orsola', 'guild', 'household'];
/** A pack with one take of each of these for everybody. */
function speaks(g, kinds) {
  const voice = g.scene.bank.manifest.voice = {}; for (const c of HOSTS) for (const k of kinds) for (let i = 0; i < 5; i++) voice[`v:${c}.${k}.${i}0`] = { group: `${c}.${k}` };
  g.scene.voices.open(); g.scene.mission = '01'; return g;
}
test('whoever gives up begs in the voice of his own people, and prays when there is nothing better', () => {
  // The numbers of TEAM in src/sim/manner.ts. 5 is the lantern, and they never do.
  for (const [kinds, wanted] of [[['beg', 'pray', 'pain'], 'beg'], [['pray', 'pain'], 'pray'], [['pain'], 'pain']]) for (const [team, who] of [[1, 'pilgrims'], [2, 'boar'], [3, 'orsola'], [4, 'guild'], [6, 'household']]) {
    const g = speaks(stage(0), kinds); g.scene.events([{ type: 'mission', id: '01', phase: `mercy/pleads/${team}`, at: [2, 0, -3] }]);
    assert.deepEqual(g.heard.map((h) => h.id.split('.').slice(0, 2).join('.')), [`v:${who}.${wanted}`]);
  }
});
test('two who stand together quarrel now and then, and nobody quarrels alone', () => {
  const said = (apart) => {
    const g = speaks(stage(2), ['calm', 'argue']), { s, scene, clock } = g; s.pose = new Uint8Array(2).fill(5); s.z.set([-6, -6]); s.x.set([0, apart]);
    for (let i = 0; i < 400; i++) { clock.currentTime += 12; scene.mixer.now = clock.currentTime; scene.voices.consider(0, s.unit[0], 0, 0, 36, s); scene.voices.speak(s, 0, 0, true); }
    return g.heard.filter((h) => h.id.includes('.argue')).length / g.heard.length;
  };
  const near = said(1.2); assert.ok(near > 0.15 && near < 0.45, `${near} of what they say`); assert.equal(said(9), 0);
});
