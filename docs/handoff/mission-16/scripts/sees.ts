// Scratch: somebody who only stands there. What of each step is in his picture, and what is in front of it. sees.ts [seed] [habit rest|play]
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../lab/level.ts';
import { person } from '../lab/person.ts';
import { contender } from '../lab/plays.ts';
import { led, mattersNow, guideOf } from '../../src/lab/adapter.ts';
import { Lens, sight } from '../lab/view.ts';
import { solidRay } from '../../src/client/core/aim.ts';
const [seed = '1', habit = 'rest'] = process.argv.slice(2);
const session = new Session({ mission: '16-first-day', seed: +seed, players: [{ id: 0, character: 'raghav', name: '' }], act: 'breach' } as never, (await levelFor('16-first-day'))() as never), g = session.game, s = g.s, w = g.world as any;
const who = person(g, +seed), win = contender(g, 0), lens = new Lens(g.world);
let bigWas = -1, began = 0, awayYaw = 0;
let snap: any = { tick: 0, players: s.players, soldiers: s.army.view, vehicles: s.vehicles, objective: s.objective, props: s.props, people: s.people, pickups: s.pickups }, at = '', t = 0;
const wall = (o: number[], to: number[]) => { // what the ray meets first
  const d = to.map((v, i) => v - o[i]), far = Math.hypot(...d), stop = solidRay(g.world, o as never, d.map((v) => v / far) as never, far + 1); if (stop > far - 0.35) return '';
  const p = o.map((v, i) => v + (d[i] / far) * (stop + 0.05)); let best = 'ground/piece', near = 1.2;
  for (const i of w.around(p[0], p[2], 6)) { const { panel, b } = w.boxes[i]; if (!w.active(i)) continue; const e = Math.max(0, Math.abs(p[1] - panel.center[1]) - panel.half[1]) + Math.max(0, Math.hypot(p[0] - panel.center[0], p[2] - panel.center[2]) - Math.max(panel.half[0], panel.half[2])); if (e < near) { near = e; best = `${b}:${panel.kind}/${panel.surface}`; } }
  const c = w.course; c.def.pieces.forEach((q: any, k: number) => { if (c.state.gone.includes(k) || ((q.late || q.from) && !c.begun(k)) || !q.blocks.length) return; const pose = c.poseAt(k, s.time); if (Math.hypot(pose.p[0] - p[0], pose.p[2] - p[2]) < 6 && best === 'ground/piece') best = 'piece ' + q.id; });
  return `${best}@${p.map((v) => v.toFixed(0))}`;
};
while (session.tick < 30 * 170 && s.objective?.id === 'breach') {
  const big = (s.acts as any).big?.step ?? -1; who.gaze = null; if (big !== bigWas) { bigWas = big; began = session.tick; const q = s.players[0].position, mm = mattersNow(g)[0]?.middle; if (mm) awayYaw = Math.atan2(q[0] - mm[0], q[2] - mm[2]) + Math.PI; }
  const since = session.tick - began, low = habit === 'low' && big === 8, sulk = habit === 'away' && big >= 0 && since < 360, rest = low || (habit === 'rest' && big >= 0) || sulk; if (habit === 'impatient') who.impatient = true;
  if (habit === 'low' && big === 8) { if (session.tick === began) { s.players[0].position = [-311.4, -5.8, 45.4]; s.players[0].velocity = [0, 0, 0]; } who.rest = true; }
  else who.rest = habit === 'rest' ? rest : sulk && since >= 15; if (sulk && since < 15) who.gaze = [awayYaw, 0];
  const f = who.play(led(g, snap)), frame = rest ? { ...f, moveX: 0, moveY: 0, buttons: 0 } : win(f, (y: number) => { who.gaze = [y, 0]; });
  let events: any[]; ({ snapshot: snap, events } = session.step([frame] as never, who.look) as any);
  for (const e of events) if (e.type === 'brought') who.brought(e.yaw);
  const eye = lens.step(snap, snap.players[0], who.look, events, guideOf(g)), m = mattersNow(g)[0];
  if (!m) continue;
  if (m.step !== at) { at = m.step; t = 0; }
  if (t++ % 15) continue;
  const v = sight(g.world, eye, snap.players[0], m), hits = new Map<string, number>();
  for (const a of [-0.8, -0.4, 0, 0.4, 0.8]) for (const b of [-0.8, 0, 0.8]) { const x = wall(eye.at, [m.middle[0], m.middle[1] + b * m.half[1], m.middle[2] + a * m.half[2]]); if (x) hits.set(x, (hits.get(x) ?? 0) + 1); }
  if (!process.argv[4] || process.argv[4] === m.step) console.log(m.step.padEnd(8), (t / 30).toFixed(1).padStart(5), v.good ? 'GOOD' : '    ', `rays ${Math.round(v.reached * 100)} high ${Math.round(v.height * 100)} mid ${v.middle?.map((n) => n.toFixed(2))}`, 'eye', eye.at.map((n) => n.toFixed(1)).join(), 'me', s.players[0].position.map((n) => n.toFixed(1)).join(), 'hp', Math.round(s.players[0].health), [...hits].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => n + 'x ' + k).join(' | '));
}
