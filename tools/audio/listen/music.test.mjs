// node --test --experimental-strip-types --no-warnings tools/audio/listen/music.test.mjs : the score follows the director, leaves room for silence, and never does it the same way twice in a row.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FORMS, Music, TURN } from '../../../src/client/audio/music.ts';
import { OP } from '../../../src/client/audio/core.ts';

const STEMS = ['bed', 'pulse', 'lead', 'power'], BAR = 2, LEN = 32;
function orchestra(seed, mission = '08-x', added = [], tier = 'high') {
  let r = seed; const old = Math.random; Math.random = () => ((r = (Math.imul(r ^ (r >>> 15), 1 | r) + 0x6d2b79f5) | 0) >>> 0) / 2 ** 32;
  const clock = { currentTime: 0 }, voices = Array.from({ length: 16 }, () => null), log = [], slots = [];
  const cue = (n) => Array.from({ length: n }, () => ({ bar: BAR, len: LEN })), bank = { manifest: { music: { ...Object.fromEntries(added.map((name) => [name, cue(1)])), dread: cue(6), approach: cue(5), combat: cue(12), seven: cue(5), theme: cue(3), victory: cue(2), defeat: cue(2) } }, section: async (c, i) => STEMS.map((stem) => ({ stem, slot: slots.push(`${c}/${i}/${stem}`) - 1, seconds: LEN + 1.2 })) };
  const core = { rate: 48000, say(op, v, ...a) {
    if (op === OP.start) { voices[v] = { name: slots[a[0]], from: a[1] / 48000, to: a[1] / 48000 + LEN + 1.2, level: a[8], attack: a[11] }; log.push(voices[v]); }
    if (op === OP.aim && voices[v]) voices[v].level = a[0];
    if (op === OP.stop && voices[v]) voices[v].to = Math.min(voices[v].to, (a[1] ? a[1] / 48000 : clock.currentTime) + a[0] * 3); } };
  const host = { threat: 0, strength: 0, boss: null, bossDistance: 1e9 }, fight = { heat: 0 };
  const music = new Music(clock, bank, { host, fight, ctx: { tier, snapshot: { players: [{ id: 0, stance: 'stand', vehicle: null }] } }, mission, me: 0, film: { clear: false } }, core, 0);
  const heard = () => voices.filter((v) => v && v.from <= clock.currentTime && v.to > clock.currentTime && v.level > 0.004);
  const run = async (seconds, each) => { for (const end = clock.currentTime + seconds; clock.currentTime < end - 1e-6;) { clock.currentTime += 1 / 20; music.update(1 / 20); await null; await null; each?.(heard()); } };
  return { clock, music, bank, host, fight, heard, log, run, done: () => { Math.random = old; } };
}
const ofStem = (list, stem) => list.filter((v) => v.name.endsWith(stem));

test('build holds back, the peak has everything, the fade lets go, the rest is quiet: eight rounds, five games', async () => {
  for (let seed = 1; seed <= 5; seed++) {
    const o = orchestra(seed * 7919), { music, host, fight } = o, forms = { build: [], peak: [], fade: [], rest: [] }, act = (m) => { music.mood = m; forms[m].push(music.form[m]); };
    let gaps = 0, silent = 0, all = 0;
    for (let round = 0; round < 8; round++) {
      act('build'); host.strength = 12; host.threat = 0.7; fight.heat = 0;
      await o.run(12); fight.heat = 0.35; host.threat = 1.8;
      let power = 0; await o.run(12, (h) => { power = Math.max(power, ...ofStem(h, 'power').map((v) => v.level), 0); });
      assert.ok(power < 0.02, `power is held back while it builds (${power})`);
      act('peak'); fight.heat = 0.9; host.threat = 3;
      let empty = 0; await o.run(3.8, (h) => { if (!h.length) empty += 1 / 20; });
      if (music.form.peak === 'gap') { gaps++; assert.ok(empty > BAR * 0.6 && empty < BAR * 1.4, `one bar of nothing: ${empty.toFixed(2)} s`); } else assert.ok(empty < 0.2, `${music.form.peak}: ${empty}`);
      await o.run(2); assert.ok(ofStem(o.heard(), 'power').some((v) => v.level > 0.35), `${music.form.peak}: everything plays`);
      act('fade'); fight.heat = 0.25; host.threat = 0.4; host.strength = 3;
      await o.run(6); assert.ok(!ofStem(o.heard(), 'power').some((v) => v.level > 0.05), 'the great drums stop first');
      fight.heat = 0; host.threat = 0; await o.run(14); assert.equal(o.heard().filter((v) => /combat|seven/.test(v.name)).length, 0, `${music.form.fade}: it has ended`);
      act('rest'); host.strength = 0;
      let quiet = 0, now = 0; await o.run(32, (h) => { all++; if (!h.length) { silent++; now += 1 / 20; quiet = Math.max(quiet, now); } else now = 0; });
      assert.ok(quiet > 3, `${music.form.rest}: ${quiet.toFixed(1)} s with nothing but the place`);
    }
    for (const [m, list] of Object.entries(forms)) { for (let i = 1; i < list.length; i++) assert.notEqual(list[i], list[i - 1], m); assert.ok(new Set(list).size === FORMS[m].length, `${m}: ${list}`); }
    assert.ok(gaps); assert.ok(silent / all > 0.3 && silent / all < 0.9, `silent for ${Math.round((silent / all) * 100)}% of the rests`);
    // No section comes back until two others have been heard.
    const last = {}; for (const v of ofStem(o.log, 'bed')) { const [c, i] = v.name.split('/'); const l = (last[c] ??= []); assert.ok(!l.slice(-2).includes(i), `${c}/${i} again`); l.push(i); }
    o.done();
  }
});
test('hush: nothing plays, however loud the fight, and then it is back', async () => {
  const o = orchestra(3); o.host.threat = 3; o.fight.heat = 0.9; await o.run(8); assert.ok(o.heard().length);
  o.music.hush(5); await o.run(1); let n = 0; await o.run(3.8, (h) => { n += h.length; }); assert.equal(n, 0); await o.run(2); assert.ok(o.heard().length); o.done();
});
test('what they want colours the score, and only for a while', async () => {
  const loud = async (what, after = 3) => { const o = orchestra(11); o.music.mood = 'build'; o.host.threat = 3; o.host.strength = 14; o.fight.heat = 0.75; await o.run(12); o.music.mood = 'peak'; await o.run(10); if (what) o.music.goal(what); await o.run(after); const db = (s) => 20 * Math.log10(ofStem(o.heard(), s).reduce((a, v) => a + v.level, 0) + 1e-6), r = { pulse: db('pulse'), power: db('power'), bed: db('bed') }; o.done(); return r; };
  const plain = await loud(''), hold = await loud('hold'), steal = await loud('steal'), kill = await loud('kill');
  assert.ok(hold.power < plain.power - 2 && hold.bed > plain.bed, JSON.stringify({ plain, hold })); assert.ok(steal.pulse - steal.bed > plain.pulse - plain.bed + 5, 'a thief is all legs'); assert.ok(kill.power > hold.power + 3);
  const later = await loud('hold', 30), same = await loud('', 30); assert.ok(Math.abs(later.power - same.power) < 1.5, 'half a minute later it is forgotten');
});
test('when they leave, the score leaves; for a call the drums step back; a broken band takes the weight away', async () => {
  const o = orchestra(5); o.host.threat = 2; o.host.strength = 9; o.fight.heat = 0.6; o.music.mood = 'build'; await o.run(20); assert.ok(o.heard().length); o.fight.heat = 0; o.host.threat = 0; o.host.strength = 0; o.music.goal('leave'); await o.run(4.5); let n = 0; await o.run(3, (h) => { n += h.length; }); assert.equal(n, 0); o.done();
  const p = orchestra(7), power = () => ofStem(p.heard(), 'power').reduce((a, v) => a + v.level, 0); p.host.threat = 3; p.fight.heat = 0.9; p.music.mood = 'peak'; await p.run(12); const full = power(); assert.ok(full > 0.35);
  p.music.listen(1.6); await p.run(0.5); assert.ok(power() < full * 0.5); await p.run(2); assert.ok(power() > full * 0.8); p.music.relief(); await p.run(1); assert.ok(power() < full * 0.4); await p.run(8); assert.ok(power() > full * 0.8); p.done();
});
test('the whole brass waits for the moment in which it turns, and comes on the next bar line', async () => {
  for (let seed = 1; seed <= 6; seed++) {
    const o = orchestra(seed * 101), which = (v) => v.name.split('/'), brass = (v) => TURN[which(v)[0]]?.includes(Number(which(v)[1]));
    o.host.threat = 3; o.fight.heat = 0.9; await o.run(150); assert.ok(o.log.length > 12 && !o.log.some(brass), 'two and a half minutes of fighting without it');
    const from = o.clock.currentTime; o.music.lift(20); await o.run(BAR + 1.5); assert.ok(o.heard().some(brass), `heard ${o.heard().map((v) => v.name)}`);
    assert.ok(o.log.find(brass).from - from < BAR + 1.2); await o.run(120); assert.ok(!o.heard().some(brass), 'and it goes again'); o.done();
  }
});

test('one continuous court phrase opens up, then stops with the board even at peak threat', async () => {
  const o = orchestra(1, '06-home-court', ['homeSide']);
  try {
    o.host.threat = 4;
    o.music.signal('big/brake'); await o.run(3);
    assert.equal(o.heard().length, 0);
    o.music.signal('big/snaps'); await o.run(1);
    assert.equal(o.music.playing, 'homeSide/0');
    assert.equal(ofStem(o.heard(), 'lead').length, 0);
    o.music.signal('big/drops'); await o.run(1);
    assert.equal(ofStem(o.heard(), 'lead').length, 1);
    assert.equal(o.log.length, 4);
    o.music.signal('board/hits'); o.music.lift(10); await o.run(4);
    assert.equal(o.heard().length, 0);
    o.music.signal('big/over'); await o.run(2);
    assert.ok(o.heard().length);
  } finally { o.done(); }
});

test('only the broken dam starts Backwash and a restore releases it', async () => {
  const o = orchestra(2, '07-high-water', ['backwash']);
  try {
    o.music.signal('big/pin'); o.music.signal('big/gives'); await o.run(4);
    assert.equal(o.heard().length, 0);
    o.music.signal('dam/breaks'); await o.run(.5);
    assert.equal(o.music.playing, 'backwash/0');
    o.music.reset(); await o.run(4);
    assert.notEqual(o.music.playing, 'backwash/0');
  } finally { o.done(); }
});

test('a missing score bank leaves the director in charge', async () => {
  const o = orchestra(3, '04-new-year', ['away', 'stadium']);
  try {
    o.host.threat = 4;
    o.music.signal('big/midnight'); o.music.signal('big/mast'); await o.run(4);
    assert.equal(o.music.playing, 'stadium/0');
  } finally { o.done(); }
});

test('a failed scene download releases the score instead of retrying every frame', async () => {
  const o = orchestra(5, '06-home-court', ['homeSide']);
  const original = o.bank.section, warn = console.warn;
  let attempts = 0;
  try {
    console.warn = () => {};
    o.bank.section = async (cue, i) => {
      if (cue !== 'homeSide') return original(cue, i);
      attempts++;
      throw new Error('offline');
    };
    o.host.threat = 4;
    o.music.signal('big/snaps');
    await o.run(6);
    assert.equal(attempts, 1);
    assert.match(o.music.playing, /^(combat|seven)\//);
  } finally { console.warn = warn; o.done(); }
});

test('the king asks once, then hands the next bar to the battle', async () => {
  const o = orchestra(6, '16-first-day', ['king', 'question']);
  try {
    o.host.boss = 'king';
    o.host.bossDistance = 8;
    o.host.threat = 4;
    await o.run(4);
    assert.equal(o.music.playing, 'question/0');
    await o.run(32);
    assert.equal(o.music.playing, 'king/0');
    assert.equal(o.log.filter(v => v.name === 'question/0/bed').length, 1);
  } finally { o.done(); }
});

test('the supper conversation stays clear until the sign leans, even at high threat', async () => {
  const o = orchestra(7, '03-dine-in', ['spoon']);
  try {
    o.host.threat = 4;
    for (const phase of ['supper/laid', 'big/knock', 'big/terms', 'big/groan']) {
      o.music.signal(phase);
      await o.run(5);
      assert.equal(o.heard().length, 0);
    }
    o.music.signal('sign/lean'); await o.run(.4);
    assert.equal(o.music.playing, 'spoon/0');
    o.music.signal('big/roof'); await o.run(1);
    assert.equal(o.heard().length, 0);
  } finally { o.done(); }
});

test('a drawn weapon at the bench releases the rest to combat', async () => {
  const o = orchestra(9, '14-office-hours', ['cables']);
  try {
    o.host.threat = 4;
    o.music.signal('big/rule'); await o.run(5);
    assert.equal(o.heard().length, 0);
    o.music.signal('big/loud'); await o.run(4);
    assert.ok(o.music.playing.startsWith('combat/'));
  } finally { o.done(); }
});

test('jump begins on the leap, even after a long wait on approach', async () => {
  const o = orchestra(5, '11-last-mile', ['kerb', 'flight']);
  try {
    o.music.signal('big/higher'); await o.run(11);
    o.music.signal('big/light'); await o.run(46);
    assert.equal(o.music.playing, 'kerb/0');
    o.music.signal('big/leap'); await o.run(.3);
    assert.equal(o.music.playing, 'flight/0');
    o.music.signal('big/behind'); await o.run(1);
    assert.equal(o.heard().length, 0);
  } finally { o.done(); }
});

test('the falling tower cuts the turn, but never pre-empts the hold', async () => {
  const o = orchestra(26, '16-first-day', ['breach', 'stand', 'turns']);
  try {
    o.music.signal('big/hold'); await o.run(2);
    o.music.signal('tower0/falls'); await o.run(1);
    assert.ok(o.heard().some(v => v.name.startsWith('stand/')));
    o.music.signal('big/turns'); await o.run(3);
    assert.ok(o.heard().some(v => v.name.startsWith('turns/')));
    o.music.signal('tower0/falls'); await o.run(.5);
    assert.equal(o.heard().length, 0);
  } finally { o.done(); }
});

test('an extended battle follows the enemy on both tiers and can build again', async () => {
  for (const tier of ['high', 'low']) {
    const o = orchestra(39, '16-first-day', ['breach', 'stand', 'turns'], tier);
    try {
      o.music.signal('big/hold');
      o.host.threat = 1.6;
      const level = () => Math.max(0, ...ofStem(o.heard(), 'power').map(v => v.level));
      await o.run(36);
      const few = level();
      o.host.threat = 4; await o.run(34);
      const many = level();
      o.host.threat = .18; await o.run(34);
      const clearing = level();
      assert.ok(many > few && few > clearing, tier + ' ' + [few, many, clearing]);
      o.host.threat = 5; await o.run(4);
      assert.ok(level() > few);
      o.music.signal('big/look'); await o.run(.6);
      assert.equal(o.heard().length, 0);
    } finally { o.done(); }
  }
});

test('the dome impact leaves a gap without restarting the mast cue when the roof falls', async () => {
  for (const tier of ['high', 'low']) {
    const o = orchestra(30, '10-epiphany', ['list', 'candle'], tier);
    try {
      o.music.signal('big/falls');
      await o.run(4.5);
      assert.ok(o.heard().length);
      o.music.hush(6, 0.09, 'impact');
      o.music.signal('big/bridge');
      await o.run(2.8);
      assert.equal(o.heard().length, 0);
      o.music.lift(22);
      o.music.signal('big/sinks');
      await o.run(1);
      assert.ok(o.heard().length);
      o.music.signal('big/planks');
      await o.run(28);
      assert.equal(ofStem(o.log, 'bed').filter(v => v.name.startsWith('list/')).length, 1);
      assert.equal(o.heard().length, 0);
      o.music.signal('big/down');
      await o.run(1);
      assert.equal(o.heard().length, 0);
    } finally { o.done(); }
  }
});

test('five paired fight sections run for five minutes without a repeat, even through lifts', async () => {
  for (const [mission, cue] of [['08-x', 'combat'], ['11-x', 'chase']]) {
    const o = orchestra(17, mission);
    try {
      o.bank.manifest.music[cue] = Array.from({ length: 10 }, () => ({ ordered: true, bar: BAR, len: LEN }));
      o.host.threat = 4;
      o.fight.heat = .9;
      await o.run(12);
      o.music.lift(22);
      await o.run(306);
      const pieces = () => ofStem(o.log, 'bed').map(v => v.name);
      assert.deepEqual(pieces(), Array.from({ length: 10 }, (_, i) => cue + '/' + i + '/bed'));
      const leads = ofStem(o.log, 'lead');
      assert.ok(leads[0].attack > 0 && leads.slice(1).every(v => v.attack === 0), 'no fade inside a phrase');
      await o.run(5);
      assert.equal(pieces()[10], cue + '/0/bed');
    } finally { o.done(); }
  }
});
