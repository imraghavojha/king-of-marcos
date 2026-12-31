// Experiment D: what finding the way costs in a running game, by the profiler: time inside the files of ours that do it, with everything they call.
// node … cost.ts <mission> <act|-> <soldiers> [ticks]
import { Session as Inspector } from 'node:inspector';
import { basename } from 'node:path';
import { spawn } from '../../../src/sim/army.ts';
import { open } from './level.ts';
const [id, act, n = '1500', ticks = '300'] = process.argv.slice(2), g = await open(id, act === '-' ? undefined : act), p = g.s.players[0], l = g.land, v = g.s.army.view;
const from = l.near(p.position, 6), many = l.spread(from, 90), ring: number[] = [];
for (let i = 0; i < many; i++) if (l.cost(l.reached[i]) > 14) ring.push(l.reached[i]);
const units = ['levy', 'spearman', 'manAtArms', 'crossbowman', 'knight', 'dog'];
for (let k = 0; v.count < +n && k < +n; k++) spawn(g, { unit: units[k % units.length], at: l.point(ring[Math.floor((k * ring.length) / +n)]), group: 'cost/' + (k % 40) } as never);
const spot = [...p.position] as never;
const step = () => { p.health = 100; p.position = [...(spot as number[])] as never; p.velocity = [0, 0, 0]; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); };
for (let t = 0; t < 60; t++) step();
const ins = new Inspector(), post = (m: string, a?: object) => new Promise<any>((ok, no) => ins.post(m as never, a as never, (e: Error | null, r: unknown) => (e ? no(e) : ok(r))));
ins.connect(); await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 250 }); await post('Profiler.start');
const each: number[] = [];
for (let t = 0; t < +ticks; t++) { const a = performance.now(); step(); each.push(performance.now() - a); }
const { profile } = await post('Profiler.stop'), by = new Map<number, any>(profile.nodes.map((x: any) => [x.id, x])), self = new Map<number, number>();
profile.samples.forEach((s: number, i: number) => self.set(s, (self.get(s) ?? 0) + (profile.timeDeltas[i + 1] ?? 0) / 1000));
// The outermost of our files that a sample goes through gets it.
const NAV: Record<string, string> = { 'land.ts': 'map and fields', 'navigation.ts': 'fields and avoidance', 'detour.ts': 'recovery', 'recovery.ts': 'recovery', 'ways.ts': 'flanks', 'floors.ts': 'map and fields', 'lanes.ts': 'lanes', 'errands.ts': 'errands', 'entrance.ts': 'entrance', 'horse.ts': 'horse' };
const sums: Record<string, number> = {}, sub: Record<string, number> = {};
const walk = (i: number, own: string | null) => { const x = by.get(i), f = basename(x.callFrame.url ?? ''), name = x.callFrame.functionName; own ??= NAV[f] ? `${NAV[f]}` : null; const t = self.get(i) ?? 0; if (own) { sums[own] = (sums[own] ?? 0) + t; const k = f + ' ' + name; sub[k] = (sub[k] ?? 0) + t; } for (const c of x.children ?? []) walk(c, own); };
walk(profile.nodes[0].id, null);
// Through which of our functions the dearest one is reached.
const [dear] = Object.entries(sub).sort((a, b) => b[1] - a[1])[0], ways: Record<string, number> = {};
const trace = (i: number, path: string[]) => { const x = by.get(i), here = basename(x.callFrame.url ?? '') + ' ' + x.callFrame.functionName, next = x.callFrame.functionName && /src\//.test(x.callFrame.url ?? '') ? [...path, here] : path; if (here === dear) { const k = path.slice(-6).join(' > '); ways[k] = (ways[k] ?? 0) + (self.get(i) ?? 0); } for (const c of x.children ?? []) trace(c, next); };
trace(profile.nodes[0].id, []);
each.sort((a, b) => a - b);
const r = (x: number) => +x.toFixed(2);
console.log(JSON.stringify({ dear, 'reached through, ms a tick': Object.entries(ways).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, t]) => r(t / +ticks) + ' ' + k) }));
console.log(JSON.stringify({ id, act, soldiers: v.count, ticks: +ticks, tick_ms: { middle: r(each[each.length >> 1]), p99: r(each[Math.floor(each.length * 0.99)]) }, way_ms_a_tick: r(Object.values(sums).reduce((a, b) => a + b, 0) / +ticks), parts: Object.fromEntries(Object.entries(sums).map(([k, t]) => [k, r(t / +ticks)])), most: Object.entries(sub).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, t]) => k + ' ' + r(t / +ticks)) }));
process.exit(0);
