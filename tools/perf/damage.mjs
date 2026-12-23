// Replay recorded damage on the same collision worlds. Compare hp and revision
// against the original linear scan after every tick, including checkpoint resets.
import { readFileSync, writeFileSync } from 'node:fs';
import { deepStrictEqual, equal } from 'node:assert/strict';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { loadLevel, applyDamage, resetWorld } from '../../src/client/core/level.ts';
import { arguments_ } from '../bench/page.mjs';
const args = arguments_();
const json = path => JSON.parse(readFileSync(path));
const path = file => (args.assets ?? 'assets/built') + '/' + file;
const assets = { async json(file) { return json(path(file)); }, async buffer(file) { return new Uint8Array(readFileSync(path(file))).buffer; } };
function linear(world, events) {
  for (const e of events) {
    if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
    const at = world.boxes.find(b => b.b === e.building)?.base;
    if (at === undefined) continue;
    for (const p of e.type === 'collapse' ? e.panels : [e.panel]) world.hp[at+p] = 0;
    world.revision++;
  }
}
function oldReset(world, broken) {
  const bases = new Map(world.boxes.map(b => [b.b, b.base]));
  world.boxes.forEach((b,i) => { world.hp[i] = b.panel.health; });
  for (const [id, panels] of Object.entries(broken)) {
    const at = bases.get(Number(id));
    if (at !== undefined) for (const p of panels) world.hp[at+p] = 0;
  }
  world.revision++;
}
const results = [];
for (const id of CAMPAIGN) {
  if (args.missions && !args.missions.split(',').map(Number).includes(+id.slice(0,2))) continue;
  const { world } = await loadLevel(id, assets);
  const { clips } = json((args.clips ?? 'refs/perf/clips') + '/' + id + '.json');
  const events = clips.effects.map(f => f.events.filter(e => ['panelBreak','collapse'].includes(e.type)));
  const ref = { boxes: world.boxes, hp: world.hp.slice(), revision: world.revision };
  const check = () => { equal(world.revision, ref.revision); deepStrictEqual(world.hp, ref.hp); };
  const broken = {};
  for (const tick of events) {
    linear(ref,tick); applyDamage(world,tick); check();
    for (const e of tick) (broken[e.building] ??= []).push(...(e.panels ?? [e.panel]));
  }
  const time = (fn) => { const t = performance.now(); fn(); return performance.now()-t; };
  const old = [], now = [], reset = [], then = [];
  for (let i=0; i<9; i++) {
    const a = () => { old.push(time(() => { for (const tick of events) linear(ref,tick); })); then.push(time(() => oldReset(ref,broken))); };
    const b = () => { now.push(time(() => { for (const tick of events) applyDamage(world,tick); })); reset.push(time(() => resetWorld(world,broken))); };
    if (i%2) { a(); b(); } else { b(); a(); }
    check();
  }
  const median = xs => +xs.sort((x,y) => x-y)[4].toFixed(4);
  const result = { id, panels: world.boxes.length, events: events.flat().length, damage: [median(old),median(now)], reset: [median(then),median(reset)] };
  results.push(result);
  console.log(JSON.stringify(result));
}
writeFileSync(args.out ?? 'refs/perf/damage.json', JSON.stringify(results, null, 2));
