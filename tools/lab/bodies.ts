// npm run lab -- bodies 04 [--game 8080]   Are the players and soldiers on the screen whole? Plays half a minute of real play and looks at
// every body near the camera several times a second. Then it breaks some on purpose, to be sure that it would notice.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { saveReport } from '../../server/lab.ts';
import { levelFor, simBuild } from './level.ts';
import { plan } from './plan.ts';
import { loaded, stage, until } from './stage.ts';

interface Looked { wounds: { who: string; what: string; tick: number }[]; players: number; soldiers: number; problem: string }
type Page = { __lab: { anatomy: Looked & { last: { unit: number; alive: boolean; joints: Float32Array }[] }; tick: number }; __game: { modules: { name: string; army?: unknown }[] } };

export async function bodies(args: string[], project: string): Promise<number> {
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, mission = CAMPAIGN.find((id) => id.startsWith(`${(args[0] ?? '04').padStart(2, '0')}-`));
  if (!mission) { console.error('Which mission? npm run lab -- bodies 04'); return 2; }
  const p = plan(mission, await levelFor(mission), simBuild(), { seconds: 45, act: option('act') }), id = `bodies-${mission}`;
  await saveReport({ meta: { id, by: 'the lab', mission, act: '', note: 'Body check', ticks: p.recording.ticks, build: simBuild(), at: [] }, recording: p.recording });
  const scene = await stage(option('port') ? `http://localhost:${option('port')}` : '', project, false), { page } = scene;
  const looked = () => page.evaluate(() => { const { wounds, players, soldiers, problem } = (window as never as Page).__lab.anatomy; return { wounds, players, soldiers, problem }; }) as Promise<Looked>;
  try {
    await page.goto(`${scene.url}/?lab&play&film&mission=${mission}&report=${id}&tier=${option('tier', 'high')}&from=${Math.max(0, p.from - 60) / 30}`);
    await loaded(page); await until(page, p.from + 30 * 30); scene.whole();
    const found = await looked();
    console.log(`${mission}: looked ${found.players} times at a player and ${found.soldiers} times at a soldier. ${found.problem ? `PROBLEM: ${found.problem}` : ''}`);
    for (const w of found.wounds.slice(0, 20)) console.log(`  ${(w.tick / 30).toFixed(1)} s  ${w.who}: ${w.what}`);
    if (!found.wounds.length) console.log('  All of them were whole.');
    if (args.includes('--spread')) console.log(await page.evaluate(() => { const { last } = (window as never as Page).__lab.anatomy, far: Record<number, number[]> = {}; for (const { joints: q } of last) for (const [b, a] of [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [7, 6], [8, 7], [9, 8], [14, 13], [15, 14], [16, 15], [20, 0], [21, 20], [22, 21], [24, 0], [25, 24], [26, 25]]) (far[b] ??= []).push(Math.hypot(q[b * 3] - q[a * 3], q[b * 3 + 1] - q[a * 3 + 1], q[b * 3 + 2] - q[a * 3 + 2])); return Object.entries(far).map(([b, v]) => `${b}: ${Math.min(...v).toFixed(2)} to ${Math.max(...v).toFixed(2)}`).join('  '); }));

    // ---- Would it notice? ----
    const test = async (what: string, sign: RegExp, breakIt: () => void) => {
      const before = (await looked()).wounds.length;
      await page.evaluate(breakIt);
      const { tick } = await page.evaluate(() => ({ tick: (window as never as Page).__lab.tick }));
      await until(page, tick + 75);
      const fresh = (await looked()).wounds.slice(before), hit = fresh.find((w) => sign.test(`${w.who}: ${w.what}`));
      console.log(`${hit ? 'noticed ' : 'NOT SEEN'}  ${what}${hit ? `: "${hit.who}: ${hit.what}"` : ''}`);
      return !!hit;
    };
    const ok = [
      await test('a forearm that came off a player', /^player.*forearm/, () => { const w = window as never as { __bodies: Map<number, { rig: { write(pose: unknown, out: Float32Array): void } }> }, { rig } = w.__bodies.values().next().value!, write = rig.write.bind(rig); rig.write = (pose, out) => { write(pose, out); out[8 * 16 + 12] += 0.35; }; }),
      await test('a player without half of his triangles', /^player.*surface/, () => { const w = window as never as { __bodies: Map<number, { rig: { write?: unknown }; meshes: { name: string; visible: boolean; geometry: { index: { array: Uint32Array; count: number }; setIndex(a: unknown): void } }[] }> }, body = w.__bodies.values().next().value!; delete body.rig.write; for (const m of body.meshes) { const { index } = m.geometry, Kind = index.constructor as new (a: Uint32Array, n: number) => unknown; m.geometry.setIndex(new Kind(index.array.slice(0, Math.floor(index.count / 6) * 3), 1)); } }),
      await test('an arm that came off a soldier', /^soldier.*forearm/, () => { const { army } = (window as never as { __game: { modules: { name: string; army: { frame: number; men: ({ slot: number; drawn: number; distance: number; alive: boolean } | undefined)[]; crowd: { parity: number; budget: { slots: number }; flush(...a: unknown[]): void; setBones(slot: number, m: Float32Array, both: boolean, first: number): void } } }[] } }).__game.modules.find((m) => m.name === 'characters')!, { crowd } = army, flush = crowd.flush.bind(crowd); crowd.flush = (...a) => { flush(...a); army.men.forEach((m) => { if (m && m.slot >= 0 && m.drawn === army.frame && m.alive && m.distance < 28) crowd.setBones(m.slot, new Float32Array([1, 0, 0, 0.6, 0, 1, 0, 0.6, 0, 0, 1, 0.6]), false, 8); }); }; }),
    ];
    return found.problem || !found.players || ok.includes(false) ? 3 : found.wounds.length ? 1 : 0;
  } finally { await scene.close(); }
}
