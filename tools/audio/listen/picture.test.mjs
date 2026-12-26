// node --test --experimental-strip-types --no-warnings tools/audio/listen/picture.test.mjs : every mission has its own picture, made of sounds, acts and signals that exist, and a big moment is told in five steps.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CAMPAIGN, loadMission } from '../../../content/missions/index.ts';
import { PICTURES, STAGES } from '../../../src/client/audio/picture.ts';
import { specOf } from '../../../src/client/audio/sounds.ts';
import { stage } from './bench.mjs';

const root = new URL('../../../', import.meta.url).pathname, walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(ts|md)$/.test(e.name) ? [path.join(d, e.name)] : []));
const text = [...walk(root + 'content/missions'), ...walk(root + 'src/sim')].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
// Names as they are written, and names with a number or a word put in.
const written = new Set(text.match(/[a-z][a-zA-Z0-9-]*(?:\/[a-zA-Z0-9-]+)+/g)), made = [...new Set(text.match(/[a-z][a-zA-Z0-9-]*\/[a-zA-Z0-9/-]*\$\{/g))].map((s) => s.slice(0, -2)).concat(text.match(/[a-z][a-zA-Z0-9-]*\/[a-zA-Z0-9/-]*\/(?=' \+)/g)).filter((s) => !/^(big|director)\/$/.test(s));
const single = new Set(text.match(/'[a-z][a-zA-Z0-9-]*'/g)?.map((s) => s.slice(1, -1)));
/** ^(a|b\/(c|d))$ becomes a, b/c, b/d. */
function spell(re) {
  const src = re.source.replace(/^\^|\$$/g, '').replace(/\\\//g, '/').replace(/\(\?!.*?\)/g, '');
  const cut = (s) => { let deep = 0, last = 0; const out = []; for (let i = 0; i <= s.length; i++) { if (s[i] === '(') deep++; if (s[i] === ')') deep--; if (i === s.length || (s[i] === '|' && !deep)) { out.push(s.slice(last, i)); last = i + 1; } } return out; };
  const open = (s) => { const a = s.indexOf('('); if (a < 0) return [s]; let deep = 0, b = a; for (; b < s.length; b++) { if (s[b] === '(') deep++; if (s[b] === ')' && !--deep) break; } return cut(s.slice(a + 1, b)).flatMap(open).flatMap((m) => open(s.slice(b + 1)).map((e) => s.slice(0, a) + m + e)); };
  return cut(src).flatMap(open).map((s) => s.replace(/\\d|\[0-9\]|\[0-5\]/g, '1'));
}

// Whatever pack this machine has: the one it plays, or what was made here for want of it. The newest names are in the one with everything.
const PACK = ['reports/whole-audio', 'assets/built/audio', 'reports/standin-audio'].map((d) => `${root}${d}/sounds.json`).find((f) => fs.existsSync(f));
test('every lead of a mission is a sound that there is', { skip: !PACK && 'there are no packed sounds here, and no stand-in for them (tools/audio/listen/standin.py)' }, () => {
  const sounds = JSON.parse(fs.readFileSync(PACK, 'utf8')).sfx;
  assert.deepEqual(CAMPAIGN.flatMap((id) => { const p = PICTURES[id.slice(0, 2)]; return [...p.leads.map((l) => l.id), p.end.id].filter((s) => !sounds[s]).map((s) => `${id}: no sound ${s}`); }), []);
});
test('sixteen missions, no two alike, and nothing in them that does not exist', async () => {
  const seen = new Set(), wrong = [];
  for (const id of CAMPAIGN) {
    const key = id.slice(0, 2), p = PICTURES[key], mission = await loadMission(id), acts = (mission.acts ?? []).map((a) => a.id), big = (mission.acts ?? []).flatMap((a) => (a.big?.steps ?? []).map((s) => `big/${s.id ?? s.name}`)).concat('big/over');
    assert.ok(p, id); assert.ok(p.leads.length >= 2 && p.leads.length <= 3, `${id}: ${p.leads.length} leads`); assert.ok(Object.keys(p.silent).length, `${id}: something is silent`);
    const set = p.leads.map((l) => l.id).sort().join(); assert.ok(!seen.has(set), set); seen.add(set);
    for (const s of [...p.leads.map((l) => l.id), p.end.id]) { if (specOf(s) === specOf('no such thing')) wrong.push(`${id}: ${s} has no rule`); }
    if (acts.length) for (const l of p.leads) if (l.acts && !acts.some((a) => l.acts.test(a))) wrong.push(`${id}: ${l.id} in ${l.acts}, acts ${acts}`);
    const known = (s) => written.has(s) || big.includes(s) || single.has(s) || made.some((m) => s.startsWith(m));
    for (const re of [...STAGES.map((s) => p[s]), ...p.leads.flatMap((l) => [l.off, l.on])]) if (re) for (const s of spell(re)) if (!known(s) && ![...written, ...big].some((w) => w.startsWith(s))) wrong.push(`${id}: no signal ${s}`);
  }
  assert.deepEqual(wrong, []);
});

/** A mission without a mission: only its name, its act and its signals. */
function play(id, act, hour = 9) {
  const st = stage(0), { scene, ctx, clock } = st, calls = [];
  scene.mission = id; ctx.snapshot.objective = { id: act, target: null }; ctx.environment.hour = hour;
  scene.music = { hush: (s) => calls.push(['hush', s]), lift: (s) => calls.push(['lift', s]), signal() {}, won() {}, mood: '' };
  let swept = 0; const run = (seconds) => { for (const end = clock.currentTime + seconds; clock.currentTime < end - 1e-6;) { clock.currentTime += 1 / 30; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.picture.update(); if (clock.currentTime > swept + 0.1) { swept = clock.currentTime; scene.mixer.sweep?.(); } } };
  return { ...st, calls, run, picture: scene.picture };
}
test('it begins with one sound, then the others, then nature', () => {
  for (const [id, p] of Object.entries(PICTURES)) {
    const o = play(`${id}-x`, 'nowhere'); o.run(0.1); assert.ok(o.picture.back <= -25, `${id}: nature waits`);
    const names = () => new Set([...o.heard, ...o.loops].map((h) => h.id)); o.run(p.begin[0] - 0.4);
    for (const l of p.leads.slice(1)) if (l.id !== p.leads[0].id) assert.ok(!names().has(l.id), `${id}: ${l.id} waits for its turn`);
    o.run(p.begin[1] + 1); assert.equal(o.picture.back, 0, `${id}: nature is there`);
  }
});
test('nobody sings where it should be still, and birds come back when it is over', () => {
  assert.equal(play('05-x', 'a').picture.nature('birds') ?? 'none', 0); // Not known before the first frame.
  const o = play('05-x', 'a'); o.run(0.1); assert.equal(o.picture.nature('birds'), null); assert.equal(o.picture.nature('wind'), -10);
  const wall = play('16-x', 'wall'); wall.run(0.1); assert.equal(wall.picture.nature('crickets'), null);
  const school = play('16-x', 'class'); school.run(0.1); assert.equal(school.picture.nature('birds'), 0);
});
test('a big moment: warning, first hit, worse, finish, quiet', () => {
  const o = play('01-x', 'run'), at = [6, 0, 0], sig = (n) => { o.picture.signal(n, at); return o.heard.filter((h) => /^moment/.test(h.id)).length; };
  o.run(20); assert.equal(sig('big/corner'), 0); assert.equal(o.picture.stage, 'warn'); assert.deepEqual(o.calls.at(-1), ['hush', 9]); assert.ok(o.picture.back <= -9);
  o.run(5); assert.equal(sig('big/front'), 1); assert.equal(o.picture.stage, 'first'); assert.equal(o.calls.at(-1)[0], 'lift');
  o.run(4); sig('big/slab'); o.run(4); assert.equal(sig('big/lot'), 3); assert.equal(o.picture.stage, 'worse');
  o.run(5); sig('big/wing'); assert.equal(o.heard.at(-1).id, 'moment.finish'); assert.equal(o.picture.stage, 'finish');
  o.run(7.5); assert.equal(o.picture.stage, 'after', 'the quiet comes by itself if nobody announces it'); assert.deepEqual(o.calls.at(-1), ['hush', 13]); assert.ok(o.picture.back <= -18); assert.ok(o.loops.some((l) => l.id === 'after.air'));
  o.run(18); assert.equal(o.picture.stage, ''); assert.equal(o.picture.back, 0);
});
test('where the building warns every ten seconds, the score is taken away once', () => {
  const o = play('09-x', 'roof'); o.run(15); for (let i = 0; i < 4; i++) { o.picture.signal(`kellam/warn/${i}`, [5, 0, 0]); o.run(5); o.picture.signal(`kellam/fall/${i}`, [5, 0, 0]); o.run(5); }
  assert.equal(o.calls.filter((c) => c[0] === 'hush').length, 1);
});
test('three men stop eating, and there are fewer spoons', () => {
  const count = (down) => { const o = play('03-x', 'supper'); o.run(12); for (let i = 0; i < down; i++) o.picture.signal('spoon/down', [0, 0, 0]); o.heard.length = 0; o.run(60); return o.heard.filter((h) => h.id === 'spoon').length; };
  const all = count(0), five = count(3), none = count(8); assert.ok(all > five * 1.2 && five > 10 && none === 0, `${all} ${five} ${none}`);
});
