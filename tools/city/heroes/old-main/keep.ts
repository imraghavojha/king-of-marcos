// Proof that dressing a hero's rooms moved nothing. Used by places.test.ts of the houses round the Quad.
// The first run, before any change, writes kept.json next to the model (RECORD=1). Do not record again to make a failure go away.
// kept-rooms.json, where there is one, was recorded the same way when the rooms were done and before the stairs. kept-stairs.json: when the first two stairs were in `build`, before the other two and the door. All have to hold.
// Only the `panels` named in cut.json may be cut (what is `asked` is not allowed yet and stays whole), and only by the hole or door that stands there: they keep number, name, material and place.
// Kept: every panel with its number, name, shape, material, set and what carries it; every triangle seen from outside, the glass
// and the far model; the places in PLACES.md; the sets; the circuits; the floor under every place and doorway, and room to stand there.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { INDEX_PATH, cutGround } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import type { Vec3 } from '../../../../src/shared/types.ts';
import { World } from '../../../../src/sim/world.ts';
import { buildHero } from '../../buildings/hero.ts';

interface Kept { panels: Record<string, string>; carried: Record<string, string>; outside: string; triangles: number[]; places: string[]; sets: Record<string, string[]>; circuits: string[]; frame: string; stands: Record<string, [number, number, number, number, number]>; sides?: string; whole?: Record<string, Whole> }
/** A panel before it was cut: what it is, its box in the building's axes, its opening, and its triangles seen from outside. */
interface Whole { is: string; low: number[]; high: number[]; opening: number[] | null; tris: string[] }
const RECORDS = ['kept.json', 'kept-rooms.json', 'kept-stairs.json'];
interface Cut { hidden: number[]; panels: Record<string, { hole?: number[]; door?: string; opening?: number[] }>; asked?: Record<string, { hole: number[] }> }

export async function keep(slug: string, extra: Record<string, Vec3> = {}) {
  const here = fileURLToPath(new URL(`../${slug}/`, import.meta.url)), root = new URL('../../../../', import.meta.url), at = (f: string) => here + f;
  const cut: Cut = existsSync(at('cut.json')) ? JSON.parse(readFileSync(at('cut.json'), 'utf8')) : { hidden: [], panels: {} }, cutNames = Object.keys(cut.panels);
  const sources = [...readdirSync(here).map((f) => here + f), ...['props.py', 'things.py'].map((f) => fileURLToPath(new URL(f, import.meta.url)))].filter((f) => f.endsWith('.py') || f.endsWith('hero.json') || f.endsWith('cut.json'));
  if (!existsSync(here + 'model.glb') || sources.some((f) => statSync(f).mtimeMs > statSync(here + 'model.glb').mtimeMs)) execFileSync('python3', [here + 'model.py'], { stdio: 'inherit' });

  const built = await buildHero(slug, 0), glb = readFileSync(here + 'model.glb');
  const nodes = (JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()) as { nodes: { name: string; translation: number[]; rotation: number[]; extras?: Record<string, unknown> }[] }).nodes.filter((n) => n.extras?.panel);
  assert.equal(nodes.length, built.building.panels.length);
  const sha = (...v: unknown[]) => { const h = createHash('sha1'); for (const q of v) h.update(ArrayBuffer.isView(q) ? new Uint8Array(q.buffer, q.byteOffset, q.byteLength) : JSON.stringify(q)); return h.digest('hex').slice(0, 10); };
  const near = (n: unknown): unknown => (typeof n === 'number' ? Math.round(n * 500) / 500 + 0 : Array.isArray(n) ? n.map(near) : (n ?? null));
  const names = nodes.map((n) => n.name), all = built.building.panels;
  const panels = Object.fromEntries(nodes.map(({ name, translation, rotation, extras: e }, i) => { const p = all[i]; return [name, `${i} ${sha([near(translation), near(rotation), near(e!.size), near(e!.opening), near(e!.outline), e!.set ?? null, p.kind, p.build, p.surface, p.storey, near(p.health), near(p.mass)])}`]; }));
  const carried = Object.fromEntries(all.map((p, i) => [names[i], `${sha(p.supports.map((s) => names[s]))} ${p.need}`]));
  const { near: solid, glass, far } = built.meshes, lamps = existsSync(here + 'lights.json') ? (JSON.parse(readFileSync(here + 'lights.json', 'utf8')) as { lights: { circuit: string }[] }).lights : [];
  const places = (existsSync(here + 'PLACES.md') ? readFileSync(here + 'PLACES.md', 'utf8') : '').split('\n').filter((l) => /^\| .* \| -?[\d.]+ \| -?[\d.]+ \| -?[\d.]+ \|/.test(l));
  const sets = Object.fromEntries(Object.entries(built.sets).map(([s, runs]) => [s, runs.flatMap(([a, n]) => names.slice(a, a + n))]));
  const { origin, yaw, footprints, replaces } = built.info as unknown as Record<string, unknown>;

  const bytes = (p: string) => { const b = readFileSync(new URL('assets/built/' + p, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
  const ground = loadHeight(bytes(GROUND_PATH)); cutGround(ground, JSON.parse(readFileSync(new URL('assets/built/' + INDEX_PATH, root), 'utf8')).cuts ?? []);
  // A cut takes the hill out of the rooms. It may not change the ground outdoors, not even at the foot of the wall.
  const rings = (footprints as [number, number][][]), C0 = Math.cos(yaw as number), S0 = Math.sin(yaw as number), o = origin as number[], [xs, ys] = [0, 1].map((k) => rings[0].map((q) => q[k])), moved: string[] = [];
  const indoors = (x: number, y: number) => { const r = rings[0]; let odd = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd; return odd; };
  const outdoors: [number, number, number][] = [];
  for (let x = Math.min(...xs) - 6; x < Math.max(...xs) + 6; x += 0.25) for (let y = Math.min(...ys) - 6; y < Math.max(...ys) + 6; y += 0.25) if (!indoors(x, y)) { const X = o[0] + x * C0 - y * S0, Z = o[2] - x * S0 - y * C0; outdoors.push([X, Z, ground.heightAt(X, Z, 'ground')]); }
  cutGround(ground, built.cuts);
  for (const [X, Z, h] of outdoors) if (Math.abs(ground.heightAt(X, Z, 'ground') - h) > 0.011) moved.push(`${X.toFixed(1)}, ${Z.toFixed(1)}: ${h.toFixed(2)} to ${ground.heightAt(X, Z, 'ground').toFixed(2)}`);
  const w = new World([built.building], ground), stands: Kept['stands'] = {}, two = (v: number) => Math.round(v * 100) / 100;
  const stand = (name: string, [x, y, z]: readonly number[]) => { const floor = w.groundHeight(x, z, y + 0.6); stands[name] = [two(x), two(y), two(z), two(floor), w.blocked(x, floor, z, 0.33, 1.74) ? 0 : 1]; };
  for (const l of places) { const c = l.split('|').map((s) => s.trim()); stand(c[1], c.slice(2, 5).map(Number)); }
  for (const [n, p] of Object.entries(extra)) stand(n, p);
  const filled = new Set(names.filter((n) => /[dw]$/.test(n)).map((n) => n.slice(0, -1)));
  all.forEach((p, i) => {  // open doorways: in the hole, and a step to each side of it
    if (!p.opening || p.pitch || filled.has(names[i]) || !['wall', 'partition'].includes(p.kind)) return;
    const [a, b, c] = p.opening, u = (a + c) / 2, y = p.center[1] + b, C = Math.cos(p.yaw), S = Math.sin(p.yaw);
    for (const v of [-0.75, 0, 0.75]) {
      const spot = (q: number) => [p.center[0] + q * C + v * S, y, p.center[2] - q * S + v * C], name = `${names[i]} ${v}`; stand(name, spot(u));
      // A handrail may stand in the middle of a wide doorway: then there has to be room to pass on both sides of it.
      if (!stands[name][4] && c - a >= 2.6 && [a + (c - a) / 4, c - (c - a) / 4].every((q) => { const [x, h, z] = spot(q); return !w.blocked(x, w.groundHeight(x, z, h + 0.6), z, 0.33, 1.74); })) stands[name][4] = 1;
    }
  });
  // Triangles seen from outside, panel by panel, in the building's axes.
  const tris = (i: number) => { const list: string[] = []; for (let k = solid.ranges[i * 2]; k < solid.ranges[i * 2] + solid.ranges[i * 2 + 1]; k += 3) list.push([0, 1, 2].map((q) => { const v = solid.index[k + q] * 3, X = solid.position[v], Y = solid.position[v + 1], Z = solid.position[v + 2]; return [X * C0 - Z * S0, -(X * S0 + Z * C0), Y].map((n) => (Math.round(n * 100) / 100 + 0).toFixed(2)).join(' '); }).sort().join(', ')); return list.sort(); };
  const box = (name: string): Whole => { const i = names.indexOf(name), p = all[i], { translation: [x, z, y], extras: e } = nodes[i], s = e!.size as number[], flat = p.kind === 'floor', half = flat ? [s[0] / 2, s[1] / 2, s[2] / 2] : [s[0] / 2, s[2] / 2, s[1] / 2], c = [x, -y, z]; return { is: `${i} ${p.kind} ${p.build} ${p.surface} ${p.storey} ${e!.set ?? ''}`, low: c.map((v, k) => v - half[k]), high: c.map((v, k) => v + half[k]), opening: (e!.opening as number[]) ?? null, tris: tris(i) }; };
  const now: Kept = { panels, carried, outside: sha(solid.position, solid.index, glass.position, glass.index, far.position, far.index), triangles: [solid, glass, far].map((m) => m.index.length / 3), places, sets, circuits: [...new Set(lamps.map((l) => l.circuit))].sort(), frame: sha(origin, yaw, null, footprints, replaces), stands, ...(cutNames.length && { sides: sha(names.flatMap((n, i) => (cut.panels[n] || cutNames.some((c) => n === cut.panels[c].door) || !solid.ranges[i * 2 + 1] ? [] : [n, sha(tris(i))]))), whole: Object.fromEntries([...cutNames, ...Object.keys(cut.asked ?? {})].map((n) => [n, box(n)])) }) };
  if (process.env.RECORD === '1') { const f = RECORDS.find((r) => !existsSync(at(r))); assert.ok(f, 'already recorded'); writeFileSync(at(f), JSON.stringify(now, null, 0).replaceAll('","', '",\n"').replaceAll('],"', '],\n"') + '\n'); }
  const records = RECORDS.filter((f) => existsSync(at(f))).map((f) => [f, JSON.parse(readFileSync(at(f), 'utf8')) as Kept] as const), last = (records.find(([f]) => f === 'kept-rooms.json') ?? records[records.length - 1])[1];
  const spot = (l: string) => l.split('|').slice(0, 5).join('|');  // the name and where it is; the remark beside it may be written anew

  for (const [file, was] of records) {
    const count = Object.keys(was.panels).length, t = `${slug}, ${file}`;
    test(`${t}: ${count} panels keep their number, name, shape, material and set${cutNames.length ? `, all but the ${cutNames.length} of cut.json` : ''}`, () => {
      assert.ok(count > 400, 'the record is empty');
      assert.deepEqual(Object.keys(was.panels).filter((n) => now.panels[n] !== was.panels[n] && !cut.panels[n]), []);
    });
    test(`${t}: each of them is carried by the same panels as before`, () => assert.deepEqual(Object.keys(was.carried).filter((n) => now.carried[n] !== was.carried[n] && !cut.panels[n]), []));
    test(`${t}: not one triangle has changed outside, in the glass or in the far model`, () => {
      if (file === 'kept-stairs.json') { assert.deepEqual(now.triangles, was.triangles); assert.equal(now.outside, was.outside); return; }  // since then nothing at all, hidden or not
      assert.equal(was.outside, last.outside, 'the records disagree');
      if (last.sides) { assert.equal(now.sides, last.sides); assert.deepEqual(now.triangles.slice(1), was.triangles.slice(1)); } else { assert.deepEqual(now.triangles, was.triangles); assert.equal(now.outside, was.outside); }
    });
    test(`${t}: ${was.places.length} places, ${Object.keys(was.sets).length} sets, ${was.circuits.length} circuits and the frame are as they were`, () => {
      assert.ok(was.places.length > 0);
      const here = new Set(now.places.map(spot)); assert.deepEqual(was.places.map(spot).filter((p) => !here.has(p)), []); assert.equal(now.frame, was.frame);
      assert.deepEqual(was.circuits.filter((c) => !now.circuits.includes(c)), []);
      for (const [s, list] of Object.entries(was.sets)) assert.deepEqual(now.sets[s], list, s);
    });
    test(`${t}: ${Object.keys(was.stands).length} spots at places and doorways have the floor they had, and nobody is blocked there`, () => {
      const wrong = Object.entries(was.stands).filter(([n, [, , , floor, free]]) => !now.stands[n] || Math.abs(now.stands[n][3] - floor) > 0.06 || (free && !now.stands[n][4])).map(([n, v]) => `${n}: ${v} now ${now.stands[n]}`);
      assert.deepEqual(wrong, []);
    });
  }
  if (last.whole && process.env.RECORD !== '1') test(`${slug}: the ${cutNames.length} panels of cut.json lost their hole or door and nothing else`, () => {
    assert.deepEqual(cutNames.filter((n) => !last.whole![n]), []);
    for (const n of cutNames) {
      const old = last.whole![n], pieces = [n, ...'abc'.split('').map((l) => n + l)].filter((m) => names.includes(m)).map(box), { hole, door, opening } = cut.panels[n], area = (b: Whole) => (b.high[0] - b.low[0]) * (hole ? b.high[1] - b.low[1] : b.high[2] - b.low[2]);
      assert.equal(pieces[0].is, old.is, n);
      for (const p of pieces) { assert.equal(p.is.replace(/^\d+/, ''), old.is.replace(/^\d+/, ''), n); for (const k of [0, 1, 2]) assert.ok(p.low[k] > old.low[k] - 0.002 && p.high[k] < old.high[k] + 0.002, `${n} has grown`); }
      const left = pieces.reduce((s, p) => s + area(p), 0), gone = hole ? (hole[2] - hole[0]) * (hole[3] - hole[1]) : 0;
      assert.ok(Math.abs(area(old) - gone - left) < 0.03, `${n}: ${area(old).toFixed(2)} square metres, ${gone.toFixed(2)} cut, ${left.toFixed(2)} left`);
      if (hole) for (const p of pieces) assert.ok(p.high[0] < hole[0] + 0.002 || p.low[0] > hole[2] - 0.002 || p.high[1] < hole[1] + 0.002 || p.low[1] > hole[3] - 0.002, `${n} reaches into its hole`);
      if (opening) { assert.equal(pieces.length, 1, n); assert.equal(old.opening, null); assert.deepEqual(pieces[0].opening, opening); assert.deepEqual([pieces[0].low, pieces[0].high], [old.low, old.high], `${n} has moved`); }
      if (door) assert.ok(names.includes(door) && names.indexOf(door) >= Object.keys(last.panels).length, door);
      // What is missing or new among the triangles of the outer side lies wholly inside the house, where nobody outdoors sees it.
      const before = new Set(old.tris), after = new Set(pieces.flatMap((p) => p.tris)), [x0, y0, x1, y1] = cut.hidden;
      for (const q of [...old.tris.filter((v) => !after.has(v)), ...[...after].filter((v) => !before.has(v))]) for (const v of q.split(', ')) { const [x, y] = v.split(' ').map(Number); assert.ok(x > x0 && x < x1 && y > y0 && y < y1, `${n} changed outdoors: ${q}`); }
    }
  });
  test(`${slug}: the ground outdoors is where it was, ${outdoors.length} points`, () => { assert.ok(outdoors.length > 1000); assert.deepEqual(moved.slice(0, 9), []); });
  test(`${slug}: within the budget of HERO.md`, () => {
    const inside = built.meshes.inside.index.length / 3; console.log(`# ${slug}: ${all.length} panels, ${now.triangles.join(' + ')} outside, glass, far; ${inside} inside`);
    assert.ok(all.length <= 3000); assert.ok(inside <= 120000, `${inside} triangles inside`);
  });
  return { built, names, world: w };
}
