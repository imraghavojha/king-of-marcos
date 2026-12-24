// Proof that dressing a hero's rooms moved nothing. Used by places.test.ts of the houses round the Quad.
// The first run, before any change, writes kept.json next to the model (RECORD=1). Do not record again to make a failure go away.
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

interface Kept { panels: Record<string, string>; carried: Record<string, string>; outside: string; triangles: number[]; places: string[]; sets: Record<string, string[]>; circuits: string[]; frame: string; stands: Record<string, [number, number, number, number, number]> }

export async function keep(slug: string, extra: Record<string, Vec3> = {}) {
  const here = fileURLToPath(new URL(`../${slug}/`, import.meta.url)), root = new URL('../../../../', import.meta.url), at = here + 'kept.json';
  const sources = [...readdirSync(here).map((f) => here + f), ...['props.py', 'things.py'].map((f) => fileURLToPath(new URL(f, import.meta.url)))].filter((f) => f.endsWith('.py') || f.endsWith('hero.json'));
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
    for (const v of [-0.75, 0, 0.75]) stand(`${names[i]} ${v}`, [p.center[0] + u * C + v * S, y, p.center[2] - u * S + v * C]);
  });
  const now: Kept = { panels, carried, outside: sha(solid.position, solid.index, glass.position, glass.index, far.position, far.index), triangles: [solid, glass, far].map((m) => m.index.length / 3), places, sets, circuits: [...new Set(lamps.map((l) => l.circuit))].sort(), frame: sha(origin, yaw, null, footprints, replaces), stands };
  if (process.env.RECORD === '1') { assert.ok(!existsSync(at), 'already recorded'); writeFileSync(at, JSON.stringify(now, null, 0).replaceAll('","', '",\n"').replaceAll('],"', '],\n"') + '\n'); }
  const was = JSON.parse(readFileSync(at, 'utf8')) as Kept, count = Object.keys(was.panels).length;

  test(`${slug}: ${count} panels keep their number, name, shape, material and set`, () => {
    assert.ok(count > 400, 'the record is empty');
    assert.deepEqual(Object.keys(was.panels).filter((n) => now.panels[n] !== was.panels[n]), []);
  });
  test(`${slug}: each of them is carried by the same panels as before`, () => assert.deepEqual(Object.keys(was.carried).filter((n) => now.carried[n] !== was.carried[n]), []));
  test(`${slug}: not one triangle has changed outside, in the glass or in the far model`, () => { assert.deepEqual(now.triangles, was.triangles); assert.equal(now.outside, was.outside); });
  test(`${slug}: ${was.places.length} places, ${Object.keys(was.sets).length} sets, ${was.circuits.length} circuits and the frame are as they were`, () => {
    assert.ok(was.places.length > 0);
    assert.deepEqual(was.places.filter((p) => !now.places.includes(p)), []); assert.equal(now.frame, was.frame);
    assert.deepEqual(was.circuits.filter((c) => !now.circuits.includes(c)), []);
    for (const [s, list] of Object.entries(was.sets)) assert.deepEqual(now.sets[s], list, s);
  });
  test(`${slug}: ${Object.keys(was.stands).length} spots at places and doorways have the floor they had, and nobody is blocked there`, () => {
    const wrong = Object.entries(was.stands).filter(([n, [, , , floor, free]]) => !now.stands[n] || Math.abs(now.stands[n][3] - floor) > 0.06 || (free && !now.stands[n][4])).map(([n, v]) => `${n}: ${v} now ${now.stands[n]}`);
    assert.deepEqual(wrong, []);
  });
  test(`${slug}: the ground outdoors is where it was, ${outdoors.length} points`, () => { assert.ok(outdoors.length > 1000); assert.deepEqual(moved.slice(0, 9), []); });
  test(`${slug}: within the budget of HERO.md`, () => {
    const inside = built.meshes.inside.index.length / 3; console.log(`# ${slug}: ${all.length} panels, ${now.triangles.join(' + ')} outside, glass, far; ${inside} inside`);
    assert.ok(all.length <= 3000); assert.ok(inside <= 120000, `${inside} triangles inside`);
  });
  return { built, names, world: w };
}
