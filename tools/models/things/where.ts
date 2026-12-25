// Which small things of props.ts stand within 4 m of a player, and where. Nobody plays: every act is started directly, its stage is read once
// as it begins and once for each signal of the mission, and "near" is measured from the way start -> goal -> next start, and from
// everything of the act that is used by hand. An estimate, good enough to say what comes first.
// node --experimental-strip-types --no-warnings tools/models/things/where.ts 16-first-day   -> one line of JSON
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const address = (url: string) => 'export default ' + JSON.stringify(url);
registerHooks({
  load(url, context, next) {
    const source = url.endsWith('/client/combat/index.ts') ? 'export const combatFor = () => undefined;' : /\.(png|bin)$|\?url$/.test(url) && address(url);
    return source ? { format: 'module', source, shortCircuit: true } : next(url, context);
  },
});
const { Session } = await import('../../../src/lab/session.ts');
const { levelFor } = await import('../../lab/level.ts');
const { loadScore } = await import('../../../src/client/stage/missions.ts');
const { Timeline } = await import('../../../src/client/stage/score.ts');
const { common } = await import('../../../src/client/stage/common.ts');
const { models } = await import('../../../src/client/stage/props.ts');
type V = [number, number, number];
const mission = process.argv[2], make = await levelFor(mission), score = await loadScore(mission), names = new Set([...Object.keys(models), 'ladder']);
const starts: { act: string; from: V; goal: V | null; s: any; m: any }[] = [];
const first = make() as any, m = first.mission;
for (const act of m.acts ?? []) {
  const s = new Session({ mission, act: act.id, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] } as never, make() as never);
  const out = s.step([{ seq: 0, moveX: 0, moveZ: 0, yaw: 0, pitch: 0, buttons: 0 }] as never);
  const snap = structuredClone(out.snapshot) as any;
  starts.push({ act: act.id, from: snap.players[0].position, goal: snap.objective?.target ?? null, s: snap, m: s.mission });
}
const list = readFileSync(new URL('../../../content/missions/SIGNALS.md', import.meta.url), 'utf8').split('## ' + mission.slice(0, 2) + ' ·')[1]?.split('\n## ')[0] ?? '';
const cues = new Set([...list.matchAll(/^\| ([^ |]+) \|/gm)].map((x) => x[1]));
JSON.stringify(m, (_k, v) => { if (v && typeof v === 'object' && typeof v.signal === 'string') cues.add(v.signal); return v; });
const off = (p: V, a: V, b: V) => {
  const dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[2] - a[2] - dz * t, Math.max(0, Math.abs(p[1] - a[1] - (b[1] - a[1]) * t) - 1.8));
};
const seen = new Map<string, { model: string; act: string; key: string; at: V; near: boolean; from: string; size: number }>();
starts.forEach(({ act, from, goal, s, m }, i) => {
  const way: V[] = [from, ...(goal ? [goal] : []), ...(starts[i + 1] ? [starts[i + 1].from] : [])];
  const hands: V[] = (s.props ?? []).filter((p: any) => p.active).map((p: any) => p.position);
  for (const cue of ['', ...cues]) for (const later of cue ? [30, 200] : [0]) {
    const t = new Timeline();
    try {
      let f = t.read(m, s, cue ? [{ type: 'mission', id: m.id, phase: cue }] as never : []);
      if (later) f = t.read(m, { ...s, tick: s.tick + later } as never, []);
      common(f, null, 1); score?.(f);
      for (const n of f.notes) if (names.has(n.model)) {
        const at = n.position as V, near = way.some((_, k) => k + 1 < way.length && off(at, way[k], way[k + 1]) < 4) || off(at, from, from) < 4 || hands.some((h) => off(at, h, h) < 4), id = n.model + '|' + act + '|' + n.key, had = seen.get(id);
        if (!had || (near && !had.near)) seen.set(id, { model: n.model, act, key: n.key, at: at.map((v) => +v.toFixed(1)) as V, near, from: cue, size: n.size ?? 1 });
      }
    } catch { /* A signal of another act may ask for somebody who is not here. */ }
  }
});
console.log(JSON.stringify({ mission, acts: starts.map((s) => s.act), things: [...seen.values()] }));
