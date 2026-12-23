// node --experimental-strip-types tests/missions/b-runs.ts <mission> [seeds] [team] [skill] [trace]
import { city, ground, parked } from './b-places.ts';
import { pilot } from './b-pilot.ts';
import { plans } from './b-plans.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { CHARACTERS, UNITS } from '../../src/shared/constants.ts';
import { Game } from '../../src/sim/index.ts';

const [n, seeds = 3] = process.argv.slice(2).map(Number), trace = process.argv.includes('trace');
const pick = (at: number, all: number[]) => (process.argv[at] && /^\d$/.test(process.argv[at]) ? [Number(process.argv[at])] : all);
const boot = performance.now();
const m = await loadMission(CAMPAIGN[n - 1]), buildings = city([m.start, ...Object.values(m.areas).map((a) => a.center)], 90), land = ground(), cars = parked();
console.log('load', Math.round(performance.now() - boot), 'ms');
for (const team of pick(4, [1, 4])) for (const skill of pick(5, [0, 1, 2])) {
  const rows: { won: boolean; at: string; sec: number; quiet: number; peaks: number; shots: number; downs: number; retries: number; dry: number; jam: number; where?: string; pos: string }[] = [];
  const clock = performance.now();
  const first = Number(process.env.FIRST ?? 1);
  for (let seed = first; seed < first + seeds; seed++) {
    const g = new Game({ mission: m.id, seed, players: CHARACTERS.slice(0, team).map((character, id) => ({ id, character, name: character })) }, { mission: m, buildings, ground: land, parked: cars, capacity: 3000 });
    const drive = pilot(m, plans[n] ?? {}, skill, seed, g.world);
    let { snapshot: s } = g.tick(), t = 1, name = '', since = 0, lull = 0, quiet = 0, calm = '', from = '', last = -999, peaks = 0, shots = 0, downs = 0, retries = 0, dry = 0;
    const began = performance.now();
    let slow = false;
    const jam = new Set<string>(), harm: Record<string, number> = {};
    for (; s.objective && t < 30 * 1500 && retries < 4; t++) {
      if (s.objective.id !== name) {
        name = s.objective.id; since = t;
        if (trace) console.log(String(Math.round(t / 30)).padStart(4), name, s.players[0].position.map(Math.round).join(), 'hp', s.players[0].health, 'foes', g.runtime.remaining());
      }
      if (trace && t > since && (t - since) % 900 === 0) console.log('     still', s.players[0].position.map((v) => +v.toFixed(1)).join(), 'foes', g.runtime.remaining(), s.bossPhase ?? '', s.players[0].stance, 'hp', s.players[0].health, s.players[0].weapon, drive.note(0));
      if (t - since > 30 * 200) break;
      // One playthrough is worth about a second. Past half a minute something is wrong, so say so and move on.
      if (t % 300 === 0 && performance.now() - began > 30000) { slow = true; break; }
      for (let i = 0; i < team; i++) g.input(i, drive(s, i));
      const step = g.tick();
      s = step.snapshot;
      let loud = false;
      for (const e of step.events) {
        if (e.type === 'shot') { shots++; loud = true; }
        else if (e.type === 'playerHurt') {
          loud = true;
          const v = s.soldiers;
          let who = 'none', near = 2.5;
          for (let j = 0; j < v.count; j++) { const d = Math.hypot(v.x[j] - e.from[0], v.y[j] + 1 - e.from[1], v.z[j] - e.from[2]); if (d < near) { near = d; who = UNITS[v.unit[j]]; } }
          harm[(s.bossPhase ?? name) + ' / ' + who] = (harm[(s.bossPhase ?? name) + ' / ' + who] ?? 0) + e.amount;
        }
        else if (e.type === 'explosion') loud = true;
        else if (e.type === 'playerDowned') { downs++; if (trace) console.log('     down in', name, s.bossPhase ?? '', s.players[0].position.map((v) => +v.toFixed(1)).join()); }
        else if (e.type === 'mission' && e.phase === 'restore') { retries++; if (trace) console.log('     restore'); }
      }
      lull = loud ? 0 : lull + 1;
      if (loud) { if (t - last > 450) peaks++; last = t; }
      if (lull === 1) from = name;
      if (lull > quiet) { quiet = lull; calm = from + ' > ' + name; }
      if (t % 30 === 0) {
        if (s.players.every((p) => !p.ammo && !p.reserve)) dry++;
        const a = g.s.army;
        for (let j = 0; j < s.soldiers.count; j++) if (a.hp[j] > 0 && !s.soldiers.pose![j] && !a.passive[j] && a.jam[j] > 180) jam.add(UNITS[s.soldiers.unit[j]] + '@' + [s.soldiers.x[j], s.soldiers.y[j], s.soldiers.z[j]].map(Math.round).join());
      }
    }
    if (trace) console.log('calmest', Math.round(quiet / 30) + ' s', calm);
    if (trace) console.log('damage', Object.entries(harm).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + Math.round(v)).join('; '));
    rows.push({ won: !s.objective, at: slow ? name + ' (too slow)' : name, sec: Math.round(t / 30), quiet: Math.round(quiet / 30), peaks, shots, downs, retries, dry, jam: jam.size, where: [...jam].slice(0, 4).join(' '), pos: s.players[0].position.map((v) => +v.toFixed(1)).join() });
  }
  const mean = (f: (r: (typeof rows)[0]) => number) => Math.round((rows.reduce((a, r) => a + f(r), 0) / rows.length) * 10) / 10;
  console.log(`team ${team} skill ${skill} won ${rows.filter((r) => r.won).length}/${seeds} sec ${mean((r) => r.sec)} quiet ${mean((r) => r.quiet)} peaks ${mean((r) => r.peaks)} shots ${mean((r) => r.shots)} downs ${mean((r) => r.downs)} retries ${mean((r) => r.retries)} dry ${mean((r) => r.dry)} jams ${mean((r) => r.jam)} wall ${Math.round((performance.now() - clock) / seeds)} ms`);
  for (const r of rows) if (!r.won || r.jam) console.log('   ', r.won ? 'jam' : 'STOPPED', r.at, r.pos, r.where ?? '');
}
