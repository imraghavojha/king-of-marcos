// node --test --experimental-strip-types --no-warnings tools/audio/listen/signals.test.mjs : what scenes, missions and bosses announce by name is heard, from the right place, and as what it is.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AHEAD, answer, signals } from './known.mjs';
import { CAMPAIGN, loadMission } from '../../../content/missions/index.ts';
import { TOLD, toldAs } from '../../../src/client/audio/signals.ts';
import { Tells } from '../../../src/client/audio/tells.ts';
import { CALL, FLAT, URGENT } from '../../../src/client/audio/mixer.ts';
import { specOf } from '../../../src/client/audio/sounds.ts';
import { UNITS, WEAPONS } from '../../../src/shared/constants.ts';
import { BOSSES, HOUSES } from '../../../src/shared/look.ts';
import { spoken } from '../../../src/client/audio/words.ts';
import { sent, unheard } from './sent.mjs';
import { Cover, breathAt, SNORES } from '../../../src/client/audio/cover.ts';
import { stage } from './bench.mjs';

const root = new URL('../../../', import.meta.url).pathname, read = (f) => fs.readFileSync(root + f, 'utf8');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.ts$/.test(e.name) ? [path.join(d, e.name)] : []));
const PACK = ['reports/whole-audio', 'assets/built/audio', 'reports/standin-audio'].map((d) => `${root}${d}/sounds.json`).find((f) => fs.existsSync(f)), sounds = PACK ? JSON.parse(fs.readFileSync(PACK, 'utf8')).sfx : null;
/** The scene of a mission without its world: areas, props and signals. */
function play(mission, props = [], areas = {}, men = 0) {
  const o = stage(men), { scene, clock, ctx } = o, plays = [], stopped = [], real = scene.mixer.play.bind(scene.mixer);
  scene.mission = mission; ctx.level = { mission: { id: mission, areas, objectives: [] } }; ctx.snapshot.props = props; scene.music = { ...scene.music, won() {}, mood: '' };
  scene.mixer.play = (id, x, y, z, db = 0, flags = 0, rate = 1, delay = 0) => { const s = real(id, x, y, z, db, flags, rate, delay); plays.push({ id, x, y, z, db, flags, rate, at: clock.currentTime + delay, sounds: s > 0 }); return s; };
  const cut = scene.mixer.cut.bind(scene.mixer); scene.mixer.cut = (id, f) => { stopped.push(id); cut(id, f); };
  const run = (s) => { for (const end = clock.currentTime + s; clock.currentTime < end - 1e-6;) { clock.currentTime += 1 / 30; scene.mixer.frame(0, 1.6, 0, 0, 0, -1); scene.film.update(); scene.cues.update(); scene.calls.update(); } };
  const send = (phase, at) => scene.events([{ type: 'mission', id: mission, phase, at }]);
  run(1); return { ...o, plays, stopped, run, send };
}
/** What a mission writes down as a signal, with # for whatever is put in. */
const written = (id) => walk(`${root}content/missions/${id}`).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const doc = read('content/missions/SIGNALS.md').split(/^## /m).slice(1), named = (m) => [...doc.find((s) => s.startsWith(m)).matchAll(/^\| ([^|]+) \|/gm)].flatMap((r) => r[1].split(',').map((s) => s.trim().replace(/`/g, ''))).filter((s) => s && !/^-+$|^Signal/.test(s));

test('every sound named in the tables exists and has a level of its own', { skip: !sounds && 'no pack here' }, () => {
  const none = specOf('no such thing'), wrong = [], said = [...read('src/client/audio/detail.ts').matchAll(/says\('(\w+)', '([^']+)'/g)].map(([, who, words]) => spoken(who, words)), look = (from, hits) => { for (const [id] of hits ?? []) for (const n of id.includes('#') ? ['0', '1', '2'] : ['']) { const s = id.replace('#', n); if (s.startsWith('line.')) { if (!said.includes(s)) wrong.push(`${from}: nobody has written ${s} down`); continue; } if (!sounds[s]) wrong.push(`${from}: ${s} is not packed`); if (/^(sig|tell)\./.test(s) && specOf(s) === none) wrong.push(`${from}: ${s} has no rule`); } };
  for (const [m, t] of Object.entries(TOLD)) for (const [k, v] of Object.entries(t)) look(`${m} ${k}`, v.hits);
  for (const n of bossSignals()) look(n, Tells.find(n));
  assert.deepEqual([...new Set(wrong)], []);
});
/** `life/<id>/used` in the list is `life/kettle/used` in the table. */
const family = (names, k) => names.some((n) => /<|\*|\bn\b/i.test(n) && new RegExp('^' + n.replace(/<[^>]*>|\*|\b[nN]\b/g, '[^/]+') + '$').test(k));
test('every signal an author has written down has a sound, or a reason why it has none', () => {
  const open = [], count = { heard: 0, silent: 0 };
  for (const [m, name] of [...signals(), ...Object.entries(AHEAD).flatMap(([m, o]) => Object.keys(o.signals).map((n) => [m, n]))]) { const a = answer(m, name); if (!a) open.push(`${m} ${name}`); else count[a === 'heard' ? 'heard' : 'silent']++; }
  assert.deepEqual([...new Set(open)], []); assert.ok(count.heard > 3 * count.silent, JSON.stringify(count));
  for (const [m, table] of Object.entries(TOLD)) for (const [k, e] of Object.entries(table)) if (!e.hits && !e.bed && !e.hush && !e.cut) assert.ok(e.why?.length > 4, `${m} ${k} is silent, and nobody says why`);
});
test('the saws on two are heard until somebody listens, and again when he nods', () => {
  const o = play('09-top-down', [{ id: 'stay0', position: [4, 0, -9], active: true }]), cues = o.scene.cues, tick = cues.update.bind(cues); cues.update = () => { tick(); o.scene.mixer.sweep(); }; o.scene.music.reset = () => {}; const saws = () => [...o.scene.mixer.loops].some(([key, l]) => key.startsWith('bed:two/') && l.channel && l.db > -60);
  o.send('two/saws'); o.run(1); assert.ok(saws(), 'they saw'); o.send('two/listens'); o.run(1); assert.ok(!saws(), 'they have stopped'); o.send('two/goes-on'); o.run(1); assert.ok(saws(), 'they go on'); o.send('two/alarm'); o.run(1); assert.ok(!saws(), 'nobody saws any more');
  o.send('two/saws'); o.run(0.5); o.scene.reset(); o.run(0.5); assert.ok(!saws(), 'a checkpoint ends it');
});
test('no name in the tables that the missions do not know, and every place exists', async () => {
  const code = sent(), wrong = [], films = walk(root + 'src/client/stage/film/scenes').map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  for (const [m, table] of Object.entries(TOLD)) {
    const next = AHEAD[m], id = CAMPAIGN.find((c) => c.startsWith(m)), mission = await loadMission(id), src = written(id) + films, names = [...named(m), ...signals().filter((x) => x[0] === m).map((x) => x[1]), ...Object.keys(next?.signals ?? {}), ...(next?.places ?? []), ...[...(doc.find((s) => s.startsWith(m)) ?? '').matchAll(/`([a-z]+\/[^`\s]+)`/g)].map((x) => x[1]), ...(mission.props ?? []).map((p) => p.id)], known = new Set(names.map((n) => n.replace(/\d+|<n>|\bn\b/, '#').replace(/([a-z])n$/, '$1#')));
    for (const [k, { at }] of Object.entries(table)) {
      if (next && !Object.hasOwn(next, 'seen')) { next.seen = names.map((n) => n.replace(/<[^>]*>|\*/g, '1')); }
      if (!known.has(k) && !names.includes(k) && !(next?.seen ?? []).some((n) => toldAs(m, n)?.told === table[k]) && !family(names, k) && !family([...code[m].keys()].filter((n) => n.includes('<n>')), k.replace('*', '1')) && !new RegExp(`['"\`]${k.split(/[#*]/)[0]}`).test(src)) wrong.push(`${m}: nobody sends ${k}`);
      for (const a of Array.isArray(at) ? [] : typeof at === 'object' ? Object.values(at) : at ? [at] : []) if (Array.isArray(a)) continue; else if (next?.places.some((x) => x === a.split('+')[0] || x.startsWith(a.split('#')[0]))) continue; else if (a[0] === '~') { if (!UNITS.includes(a.slice(1))) wrong.push(`${m} ${k}: nobody is called ${a}`); } else if (a[0] === '@') { if (!mission.course?.pieces?.some((p) => p.id === a.slice(1).split('+')[0])) wrong.push(`${m} ${k}: no piece ${a}`); } else if (/^%\d+$/.test(a)) { /* A car by its number, as they are set down (signals.ts). */ if ([...src.matchAll(/\{ vehicle: '/g)].length <= Number(a.slice(1))) wrong.push(`${m} ${k}: no car ${a}`); } else if (!['ahead', 'behind', 'above', 'below', 'me'].includes(a)) { const [b] = a.split('#'); if (!(mission.props ?? []).some((p) => p.id === a) && !Object.keys(mission.areas).some((x) => x === a || (a !== b && x.startsWith(b))) && !new RegExp(`['"\`]${b.replace(/\d$/, '')}`).test(src)) wrong.push(`${m} ${k}: no place ${a}`); }
    }
  }
  assert.deepEqual(wrong, []);
});
test('what the author named is heard, near the thing it belongs to', () => {
  const at = (id, x) => ({ id, position: [x, 1, -20], active: true });
  for (const [m, props, list] of [['05-still-water', [at('bell0', 10), at('bell1', 20), at('bell2', 30), at('taken', 40)], { 'bell/0': 10, 'bell/1': 20, 'bell/2': 30, 'deep/takes': 40, 'hand/rings': null, 'room/slides': null, 'room/splash': null, 'glass/falls': null }],
    ['06-home-court', [at('breaker', 10)], { 'breaker/on': 10, 'names/on': null, 'seats/shut': null, 'seats/out': null, 'dogs/loose': null, 'front/locked': null, 'host/returns': null, 'pen/nw': null, 'pen/sw': null, 'pen/ne': null, 'pen/se': null, 'door/0': null, 'door/1': null, 'door/2': null }],
    ['07-high-water', [at('pin', 10), { ...at('wedge0', 5), active: true }, { ...at('wedge1', 30), active: false }], { 'pin/bare': 10, 'pin/out': 10, 'wedge/out': 30, 'bed/breaks': null, 'bed/turns': null, 'crew/runs': null, 'wave/hits': null, 'wave/takes': null, 'mast/falls': null, 'bridge/struck': null, 'bridge/breaks': null, 'hand/ramp': null, 'band/wedge/drive': null, 'band/bank/step-out': null }]])
    for (const [name, x] of Object.entries(list)) { const o = play(m, props, { gateNW: { center: [-50, 0, 0] } }); o.send(name, name.startsWith('band') ? [5, 0, -9] : undefined); assert.ok(o.plays.length && o.plays[0].sounds, `${m} ${name} is silent`); if (x !== null) assert.equal(o.plays[0].x, x, `${m} ${name}`); if (name === 'pen/nw') assert.equal(o.plays[0].x, -50); }
});
test('a bell that is held stops, and only that one', () => { const o = play('05-still-water', [{ id: 'bell1', position: [20, 1, 0], active: true }]); o.send('bell/1'); o.run(1); o.send('bell/hush/1'); assert.deepEqual(o.stopped, ['sig.bell.1']); assert.equal(o.plays.at(-1).id, 'sig.bell.held'); });
test('after the pin nothing happens, and one hears that', () => { const o = play('07-high-water', [{ id: 'pin', position: [5, 0, -9], active: true }]); o.send('pin/out'); assert.equal(o.scene.cues.duck, 0, 'first the post itself'); o.run(1.6); assert.equal(o.scene.cues.duck, 15); o.run(1.5); assert.equal(o.scene.cues.duck, 0); });
test('hammers stop when there is nobody left to swing them', () => { const o = play('07-high-water'); o.send('band/wedge/drive', [5, 0, -9]); assert.equal(o.plays[0].id, 'sig.wedge.drive'); o.run(2); o.send('band/wedge/broken', [5, 0, -9]); assert.ok(o.stopped.includes('sig.wedge.drive')); });
test('the same word in two missions is two things', () => { assert.equal(toldAs('08-command-performance', 'booth/dark'), undefined); assert.equal(toldAs('05-still-water', 'booth/dark').told.hits[0][0], 'lantern.snuff'); for (const n of ['board/lies', 'board/brake', 'board/hits']) { const o = play('06-home-court'); o.send(n); assert.ok(!o.plays.some((p) => p.id === 'chairs'), n); } });

/** Everything the bosses say, read from their own code. */
function bossSignals() {
  const src = (f) => read(`src/sim/bosses/${f}.ts`), says = (f) => [...src(f).matchAll(/say\('([^']+)'(?: \+)?/g)].map((m) => m[1]), blows = (f) => [...src(f).matchAll(/id: '([a-z]+)', tell/g)].map((m) => m[1]), out = [];
  const fill = { 'hears/': ['thing', 'somebody'], 'true/': ['falls', 'bows', 'gift', 'sky'], 'writes/': ['light', 'army', 'duel'], 'scene/': ['light'], 'knows/': ['left', 'right'], 'learns/': ['left', 'right', 'low'], 'phase/': ['x'], 'rule/': ['x'], 'open/': ['x'], 'wound/': ['1', '2'], 'end/': ['yields'], 'now/': ['x'], 'now/wound/': ['1'], 'tell/': [], 'blow/': [], 'first/': ['x'] };
  for (const [file, name] of [['archivist', 'archivist'], ['rider', 'rider'], ['herald', 'herald'], ['champion', 'study']]) for (const s of [...says(file), ...says('basis'), ...blows(file).flatMap((b) => [`tell/${b}`, `blow/${b}`])]) for (const e of s.endsWith('/') ? fill[s] ?? assert.fail(`${file}: ${s} is new`) : ['']) out.push(`${name}/${s}${e}`);
  return [...new Set(out)];
}
test('nothing a boss says is unknown to the ear', () => {
  const lost = bossSignals().filter((n) => Tells.find(n) === undefined); assert.deepEqual(lost, []);
  // What the README has in bold is what one needs.
  const bold = [...read('src/sim/bosses/README.md').matchAll(/^\* (Archivist|Rider|Herald): (.*)$/gm)].flatMap(([, who, text]) => [...text.matchAll(/\*\*`([^`]+)`\*\*/g)].flatMap((m) => { const [head, tail] = [m[1].slice(0, m[1].lastIndexOf('/') + 1), m[1].slice(m[1].lastIndexOf('/') + 1)]; return tail.split('|').map((t) => `${who.toLowerCase()}/${head}${t}`); }));
  // What is said to all of them alike: the first time each attack comes, and every time.
  for (const n of ['archivist/first/sweep', 'rider/first/pass', 'herald/first/staff', 'rider/tell/cut']) assert.ok(Tells.find(n)[0][3] & CALL, `${n} can be drowned`);
  assert.ok(bold.length > 15, String(bold.length)); for (const n of bold) { const hits = Tells.find(n); assert.ok(hits?.length, `${n} has no sound`); assert.ok(hits[0][3] & CALL, `${n} can be drowned`); }
});
function boss(name, x, z) { const o = play('yard', [], {}, 1), s = o.s; s.unit[0] = UNITS.indexOf('boss'); s.look[0] = BOSSES.indexOf(name); s.x[0] = x; s.z[0] = z; o.scene.host.boss = name; o.scene.host.bossDistance = Math.hypot(x, z); return o; }
test('a tell comes from him, and grows quieter with him where that matters', () => {
  const level = (name, who, z) => { const o = boss(who, 0, z), v = []; o.scene.mixer.heard = (kind, _i, _t, _a, l) => { if (kind === 'play') v.push(20 * Math.log10(l)); }; o.send(name); assert.equal(o.plays[0].z, z, name); return v[0]; };
  assert.ok(level('archivist/chain', 'archivist', -4) - level('archivist/chain', 'archivist', -20) > 8, 'the chain says how far');
  assert.ok(level('rider/hooves', 'orsolaCaptain', -5) - level('rider/hooves', 'orsolaCaptain', -30) > 4); assert.ok(level('rider/hooves', 'orsolaCaptain', -45) > -20, 'heard long before he is seen');
  const o = boss('champion', 0, -9); o.send('study/learns/right'); assert.ok(o.plays[0].x > 1, 'at the ear on that side');
});
test('your own breath: loud after a run, held when you crouch and keep still', () => {
  const o = boss('archivist', 0, -9), t = o.scene.tells; for (let i = 0; i < 90; i++) t.lungs(1 / 30, 6, false, false);
  const walking = t.lungs(1 / 30, 2, false, false), standing = t.lungs(1 / 30, 0, false, false); assert.ok(walking > -5 && standing > walking, 'standing still it gives you away'); assert.equal(t.lungs(1 / 30, 0, true, false), -Infinity);
  o.scene.host.bossDistance = 60; assert.equal(t.lungs(1 / 30, 0, false, false), null);
  // The same numbers as his.
  assert.match(read('src/sim/bosses/archivist.ts'), /Math\.min\(150, b\.get\(key\) \+ \(run \? 2 : still && p\.stance === 'crouch' \? -3 : -1\)\)/); assert.match(read('src/sim/bosses/archivist.ts'), /breath > 40/);
});

test('every sound a film asks for is found, and a skip ends it', () => {
  const src = walk(root + 'src/client/stage/film/scenes').map((f) => fs.readFileSync(f, 'utf8')).join('\n'), want = [...new Set([...src.matchAll(/id: '([a-z]+\/[a-z0-9/]+)'/g)].map((m) => m[1]))];
  const mission = { engine: '01', host: '01', title: '01', net: '03', boots: '03', stand: '04', straw: '04', chain: '04', hall: '05', diver: '05', lamp: '05', pen: '12', bulb: '10', glove: '10', kellam: '09', stone: '09', stacks: '09', bus: '13', car: '11' };
  const silent = new Set(['monk/stops', 'hazard/click']), none = [];
  for (const id of want) { const o = play((mission[id.split('/')[0]] ?? '01') + '-x'); o.scene.film.hear({ id, position: [2, 1, -3], scene: true, text: '' }); if (!o.plays.length && !silent.has(id) && !id.startsWith('dogs/stop')) none.push(id); }
  assert.deepEqual(none, []);
  const o = play('01-x'); o.scene.film.hear({ id: 'title/horn', position: [0, 0, 0] }); o.scene.film.hear(null); assert.ok(o.stopped.includes('film.'));
});
test('in the tunnel the crowd is behind wood, and then it is not', () => {
  const o = play('04-x', [], { tunnelStart: { center: [0, 0, 6] }, tunnelMouth: { center: [0, 0, -6] } }), cuts = () => { const said = []; o.scene.mixer.core.say = (...a) => said.push(a); o.scene.mixer.hold('stands', 'crowd.stadium', 0, 9, -40, 0, 4); o.scene.mixer.sweep(); return said; };
  cuts(); const open = cuts().find((a) => a.length > 4); o.send('film/tunnel'); o.run(0.2); const shut = cuts().find((a) => a.length > 4); assert.ok(o.loops.some((l) => l.id === 'tunnel.dark'), 'breath in the dark'); assert.ok(shut[2] < open[2] * 0.4 && shut[3] <= 500, `${open} ${shut}`);
  o.send('mouth/opens'); assert.deepEqual(o.plays.map((p) => p.id), ['film.mouth', 'film.ringing']); assert.ok(o.plays.every((p) => p.flags & FLAT)); o.run(0.2); const wide = cuts().find((a) => a.length > 4); assert.ok(wide[2] > open[2] * 1.5 && wide[3] > 1000); o.run(8); const later = cuts().find((a) => a.length > 4); assert.ok(Math.abs(later[2] / open[2] - 1) < 0.1);
});

test('a friend calls out from where they stand, and the one on the phone is at your ear', () => {
  const o = play('04-x', [], {}), ctx = o.ctx, { bank, me } = o.scene, who = (id, character, x, health = 100) => ({ ...ctx.snapshot.players[0], id, character, health, position: [x, 0, 0] });
  const said = 'They’re at the car with torches!', has = bank.has.bind(bank); bank.has = (id) => id.startsWith('line.') || has(id); o.scene.cues.scene.bank.seconds = () => 2;
  const say = (speaker, id) => { const n = o.plays.length; o.scene.cues.line({ type: 'line', speaker, id }); o.scene.cues.update(); return o.plays.slice(n); };
  ctx.snapshot.players = [who(me, 'raghav', 0), who(me + 1, 'aadin', 6), who(me + 2, 'mohit', 3, 0), who(me + 3, 'dhruv', 30)];
  const [call] = say('player', said); assert.equal(call.id, 'line.aadin.they-re-at-the-car-with-torches', 'the nearest who stands, and never you'); assert.equal(call.x, 6); assert.ok(call.flags & URGENT && !(call.flags & FLAT));
  const [ring] = say('phone', 'Okay. Not that way, then.'); assert.equal(ring.id, 'line.phone.okay-not-that-way-then'); assert.ok(ring.flags & FLAT); assert.ok(ring.at > call.at + 2, 'not over each other'); assert.equal(specOf(ring.id).send, 0, 'no room answers a phone');
});
test('the script that makes the voices knows every line', async () => {
  const { spawnSync } = await import('node:child_process'), { slug } = await import('../../../src/client/audio/cues.ts');
  const code = `import sys, json; sys.path.insert(0, ${JSON.stringify(root + 'tools/audio/voice')}); import script; print(json.dumps([script.lines(), sorted(script.CAST)]))`, run = spawnSync('python3', ['-B', '-c', code], { encoding: 'utf8' }); assert.equal(run.status, 0, run.stderr);
  const [made, cast] = JSON.parse(run.stdout), lost = new Set(), need = (who, text) => { for (const w of who === 'player' ? ['raghav', 'aadin', 'dhruv', 'mohit'] : [who]) if (!made[`line.${w}.${slug(text)}`]) lost.add(`${w}: ${text}`); else if (!cast.includes(w)) lost.add(`nobody plays ${w}`); };
  // What the missions really hold once they are loaded, found by walking through them.
  let seen = 0; for (const id of CAMPAIGN) { const done = new Set(), go = (v) => { if (!v || typeof v !== 'object' || done.has(v)) return; done.add(v); if (typeof v.line === 'string' && typeof v.speaker === 'string') { seen++; need(v.speaker, v.line); } for (const k of Object.values(v)) go(k); }; go(await loadMission(id)); for (const f of walk(`${root}content/missions/${id}`)) go(await import(f)); }
  const { ANSWERS } = await import('../../../src/sim/answers.ts'); for (const a of Object.values(ANSWERS)) if (a.line) { need('player', a.line); seen++; }
  const crew = read('src/sim/crew.ts'); for (const m of crew.matchAll(/'([^']{12,})'/g)) if (/[.!?…]$/.test(m[1])) { seen++; if (!Object.keys(made).some((k) => k.endsWith('.' + slug(m[1])))) lost.add(m[1]); }
  assert.ok(seen > 400, String(seen)); assert.deepEqual([...lost], []);
});

test('the siege tower of mission 13 rolls, stands, and goes over in the order of its own timetable', async () => {
  const { Course } = await import('../../../src/shared/course.ts'), mission = await loadMission('13-bus-loop'), course = new Course(mission.course), o = play('13-bus-loop'), { scene, clock, ctx, plays } = o, held = new Map();
  ctx.level.mission = { ...mission, id: '13-bus-loop' }; ctx.level.world = { ...ctx.level.world, course }; const hold = scene.mixer.hold.bind(scene.mixer); scene.mixer.hold = (key, id, ...r) => { held.set(id, clock.currentTime); hold(key, id, ...r); };
  const roller = course.piece('roller'), keep = course.piece('keep'); let tick = 100; course.now = tick;
  const go = (s) => { for (let i = 0; i < s * 30; i++) { course.now = ++tick; clock.currentTime += 1 / 30; const [x, y, z] = course.pose(course.state.gone.includes(roller) ? keep : roller).p; scene.mixer.frame(x + 8, y + 14, z, 0, 0, -1); scene.siege.update(); } }, on = (id) => clock.currentTime - (held.get(id) ?? -99) < 0.05;
  const send = (phase) => scene.events([{ type: 'mission', id: '13-bus-loop', phase }]);
  go(1); assert.equal(held.size, 0, 'nothing before it comes'); course.state.starts[roller] = tick; go(30); assert.ok(on('siege.rolls') && on('siege.hides') && !on('siege.drums')); const calls = plays.filter((p) => p.id === 'siege.heave').map((p) => p.at); assert.ok(calls.length >= 3 && calls.every((t, i) => !i || (t - calls[i - 1] >= 5.9 && t - calls[i - 1] <= 9.1)), String(calls));
  send('tower/comes'); go(1); assert.ok(on('siege.drums')); course.state.gone.push(roller); course.state.starts[keep] = tick; send('tower/bridge'); go(1); assert.ok(!on('siege.rolls') && !on('siege.drums') && on('siege.drums.fast'));
  // It tips, and 4.8 s into its fall it hangs until everybody is off it: bridge.ts moves both starts on for as long as that lasts. Then it goes on, and that is a signal of its own.
  const by = (id) => plays.find((p) => p.id === id), after = (from, list) => { for (const [id, s] of list) assert.ok(by(id) && Math.abs(by(id).at - from - s) < 0.01 && by(id).sounds, id); }, src = read('content/missions/13-bus-loop/bridge.ts'), HANGS = Number(src.match(/const HANGS = ([\d.]+);/)[1]);
  const at = clock.currentTime; course.state.thens[keep] = tick; send('bridge/tips'); after(at, [['siege.gives', 0.7], ['siege.slips', 3.4]]); go(HANGS); assert.match(src, /starts\[keep\]\+\+; thens\[keep\]\+\+/);
  for (let i = 0; i < 90; i++) { course.state.starts[keep]++; course.state.thens[keep]++; go(1 / 30); } assert.ok(!by('siege.tears') && !by('siege.lands') && on('siege.hides'), 'it hangs, and nothing falls yet');
  const goes = clock.currentTime; send('tower/falls'); after(goes, [['siege.tears', 6.2 - HANGS], ['siege.goes', 6.2 - HANGS], ['siege.lands', 9.8 - HANGS]]);
  const [x, , z] = course.pose(keep).p; assert.ok(Math.hypot(by('siege.lands').x - x, by('siege.lands').z - z) < 1, 'from the tower'); go(6.1 - HANGS); assert.ok(on('siege.drums.fast')); go(0.5); assert.ok(!on('siege.drums.fast') && !on('siege.hides'), 'silent at once');
  // The falls of its own course are the falls that are heard.
  const falls = mission.course.pieces[keep].then.cues.map((c) => c.t); for (const t of [0.7, 3.4, 6.2, 9.8]) assert.ok(falls.includes(t), `the timetable has no ${t} any more`);
});

test('a dry trigger, a gun that comes up, a magazine, a wall and rubble each have their own sound', () => {
  const o = play('02-toll-road'), touch = o.scene.touch; const once = (f) => { o.plays.length = 0; f(); return o.plays.map((p) => p.id); };
  for (const w of WEAPONS.filter((w) => !['knife', 'poleaxe', 'grenade', 'dynamite', 'propane', 'firework'].includes(w))) {
    const [dry, ...more] = once(() => touch.moment('dry', [0, 1.4, -0.4], 1, w)), [up] = once(() => touch.moment('draw', [0, 1.4, -0.4], 1, w)); assert.ok(dry?.endsWith('.dry') && !more.length, `${w}: ${dry}`); assert.match(up, /^draw\./, w);
    if (sounds) for (const id of [dry, up]) assert.ok(sounds[id], `${id} is not packed`);
  }
  assert.deepEqual(once(() => touch.moment('wall', [4, 1, -6], 1 / 3)), ['wall.crack']); assert.deepEqual(once(() => touch.moment('wall', [4, 1, -6], 2 / 3)), ['wall.crack', 'wall.skin']); assert.deepEqual(once(() => touch.moment('wall', [4, 1, -6], 1)), ['wall.crack', 'wall.skin', 'wall.leans']);
  assert.match(once(() => touch.moment('magazine', [1, 0, 0], 0.8))[0], /^mag\./);
  for (const w of ['wood', 'stone', 'brick', 'plaster', 'glass', 'metal']) assert.deepEqual(once(() => { touch.knock(w, [5, 0, -5], 40, 7); touch.knock(w, [5, 0, -5], 0.2, 1); }), [`fall.${w}`], 'a crumb is not heard');
  // A whole front comes down: many pieces, few voices.
  assert.ok(once(() => { for (let i = 0; i < 60; i++) { touch.knock('brick', [5, 0, -5], 12, 6); o.clock.currentTime += 1 / 60; o.scene.mixer.frame(0, 1.6, 0, 0, 0, -1); } }).length <= 21);
});

test('what the missions really send is known to the ear, whether or not it is on the list', () => {
  const open = unheard().map(([m, n, at]) => `${m} ${n} (${at})`); assert.deepEqual(open, []); assert.ok(Object.values(sent()).reduce((n, s) => n + s.size, 0) > 700);
});
test('mission 12: the chest is heard for as long as it is carried, and where it is', () => {
  const strap = { id: 'strap', position: [4, 0, -9], active: false }, o = play('12-quiet-floor', [strap, { id: 'plug', position: [3, 9, -4], active: true }]), cues = o.scene.cues, tick = cues.update.bind(cues), bed = () => [...o.scene.mixer.loops].find(([key, l]) => key.includes('life/chest/up') && l.channel)?.[1];
  cues.update = () => { tick(); o.scene.mixer.sweep(); }; o.send('life/chest/up'); o.run(1); assert.equal(bed()?.x, 4); strap.position = [9, 0, -9]; o.run(0.5); assert.equal(bed()?.x, 9, 'it goes along');
  for (const end of ['life/chest/down', 'life/chest/crash', 'life/chest/stops']) { o.send('life/chest/up'); o.run(0.6); assert.ok(bed(), end); o.send(end); o.run(0.6); assert.ok(!bed(), `${end} ends it`); }
  o.send('life/phones/loud'); assert.equal(o.plays.at(-1).id, 'sig.phones.loud'); o.send('life/phones/off'); assert.ok(o.stopped.includes('sig.phones.loud'));
});
test('mission 12: he snores in exactly the seconds in which nobody hears a foot', () => {
  const src = read('content/missions/12-quiet-floor/life.ts'); assert.match(src, /\(c\.tick \/ 30\) % 13 < 8/); assert.match(src, /t >= 0 && t < 90/); assert.match(src, /wakes >= 0 && wakes < 25/); assert.deepEqual(src.match(/SLEEPER: Vec3 = \[([^\]]+)\]/)[1].split(',').map(Number), SNORES.at);
  const o = play('12-quiet-floor', [], {}, 1), { s, scene, ctx, clock } = o, c = new Cover(scene), log = [], real = scene.mixer.play; [s.x[0], s.y[0], s.z[0]] = SNORES.at; scene.mixer.ear.x = SNORES.at[0]; scene.mixer.ear.y = SNORES.at[1]; scene.mixer.ear.z = SNORES.at[2];
  scene.mixer.distance = () => 3; scene.mixer.play = (id) => { log.push([id, ctx.snapshot.tick / 30]); return 1; };
  const run = (a, b) => { log.length = 0; for (let k = a * 30; k < b * 30; k++) { ctx.snapshot.tick = k; c.update(); } return log.map(([, t]) => Math.round(t * 10) / 10); };
  assert.deepEqual(run(0, 26).filter((t) => t > 1), [2.7, 5.3, 13, 15.7, 18.3]);
  c.signal('life/sleeper/covered'); assert.equal(run(26, 65).length >= 14, true, 'under a blanket he never stops'); c.signal('life/sleeper/wakes'); assert.deepEqual(run(65, 89), []); assert.ok(run(91, 104).length >= 3);
  c.signal('alkek/dark'); assert.deepEqual(run(104, 130), []); c.signal('alkek/candles'); assert.ok(run(130, 143).length >= 3); s.x[0] += 9; assert.deepEqual(run(143, 169), [], 'nobody sits there');
  for (let t = 0; t < 13; t += 0.1) assert.equal(breathAt(t, false) >= 0, t < 7.95); assert.ok(sounds?.['sig.snore.sleeper'].v.every((v) => v[2] < 8 / 3 + 0.35) ?? true);
  scene.mixer.play = real; void clock;
});
test('what covers a foot is louder than the foot, as far as the host says', { skip: !sounds && 'no pack here' }, () => {
  // Level of the mixer at that distance, both sounds packed to the level that is written in tools/audio/sfx.
  const at = (id, d, db = 0) => { const o = play('12-quiet-floor'), v = []; o.scene.mixer.heard = (kind, _i, _t, _a, l) => { if (kind === 'play') v.push(20 * Math.log10(l)); }; o.scene.mixer.play(id, d, 0, 0, db, 4); return v[0]; };
  const foot = at('foot.carpet', 0) - 3; for (const [id, d, db] of [['sig.snore.sleeper', 7.5, 0], ['sig.phones.loud', 30, 0], ['sig.books.crash', 22, 3], ['sig.chime', 80, 2]]) assert.ok(at(id, d, db) > foot - 6, `${id} at ${d} m: ${at(id, d, db)?.toFixed(1)}, a foot: ${foot.toFixed(1)}`);
});

test('a sergeant holds his rank in his own language, the rank steps back behind its shields, and neither wears out', () => {
  const o = play('01-quiet-hours'), { scene, clock, ctx, plays } = o, boar = HOUSES.findIndex((h) => h.contingent === 'redBoar'), other = HOUSES.findIndex((h) => h.contingent === 'guild');
  scene.voices.pick = (group) => group + '.00'; ctx.snapshot.soldiers = { count: 2, x: [30, 6], y: [0, 0], z: [0, -9], look: [other << 10, boar << 10], unit: [0, 0], anim: [0, 0], id: [1, 2] };
  const send = (phase) => scene.events([{ type: 'mission', id: '01-quiet-hours', phase, at: [6, 1.6, -9] }]), said = () => plays.filter((p) => p.id.includes('rally')), backs = () => plays.filter((p) => p.id === 'shield.clack');
  send('ranks/shout'); assert.deepEqual(said().map((p) => [p.id, p.x]), [['boar.rally.00', 6]]);
  for (let i = 0; i < 40; i++) { clock.currentTime += 0.5; send('ranks/shout'); send('ranks/back'); }
  const gaps = (l) => l.slice(1).map((p, i) => p.at - l[i].at); assert.ok(said().length >= 4 && gaps(said()).every((g) => g >= 5), String(gaps(said())));
  assert.equal(backs().length, 4, 'two shields, twice in twenty seconds'); assert.ok(backs().every((p) => p.x === 6 && p.db < 0));
});
