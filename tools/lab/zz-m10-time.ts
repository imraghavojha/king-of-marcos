// zz-m10-time.ts [seed ...] [run]: the big moment second by second, and a recording of it for stills and films.
import { readFileSync, existsSync } from 'node:fs';
import { planMoment } from './plan.ts';
import { levelFor, simBuild } from './level.ts';
import { Player } from '../../src/lab/session.ts';
import { Session } from '../../src/lab/session.ts';
import { saveReport } from '../../server/lab.ts';
import { toWorld } from '../../src/shared/course.ts';
import { Button } from '../../src/shared/types.ts';
import { along, FOOT } from '../../content/missions/10-epiphany/mast.ts';
// With `run`: a player who runs when he is told to, instead of standing to watch as the lab's person does while the view is drawn. Recorded like any other game.
// The view: what the game's own lens does for somebody who leaves the mouse alone, ChaseCamera.follow() in thirty steps a second. The lab's stand-in turns his head as he likes.
const eye = { yaw: 0, pitch: 0, lean: 0, rising: 0, on: false }, wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
function lens(g: any, p: any, look: readonly [number, number]): [number, number] {
  const z = g.world.course?.state.gaze, dt = 1 / 30, act = g.runtime.big && g.runtime.big !== 'over';
  if (!act || !z) { if (!eye.on) return [look[0], look[1]]; eye.yaw += wrap(look[0] - eye.yaw) * 0.06; eye.pitch += (look[1] - eye.pitch) * 0.06; return [eye.yaw, eye.pitch]; }
  if (!eye.on) { eye.on = true; eye.yaw = look[0]; eye.pitch = look[1]; }
  const at = z.on ? toWorld(g.world.course.poseAt(g.world.course.piece(z.on), g.s.time), z.at) : z.at, from = z.stands ? [z.stands[0], z.stands[1] - 1.6, z.stands[2]] : p.position, x = at[0] - from[0], y = at[1] - from[1] - 1.6, w = at[2] - from[2], flat = Math.hypot(x, w);
  const side = wrap(Math.atan2(-x, -w) - eye.yaw), sheer = Math.atan2(y, flat), pull = z.pull ?? 0.5, running = !z.stands && Math.hypot(p.velocity[0], p.velocity[2]) > 2.6, high = running ? Math.max(-0.087, Math.min(0.087, sheer)) : sheer, up = Math.max(-1.15, Math.min(0.6, high)) - eye.pitch, lost = Math.max(0, Math.min(1, (Math.max(Math.abs(side), Math.abs(up) * 1.4) - 0.6) / 0.8));
  eye.lean += (pull - eye.lean) * (1 - Math.exp(-(pull > eye.lean ? 2 + 4 * lost : 14) * dt)); const lean = (eye.lean / Math.max(0.05, pull)) * (pull + (1 - pull) * lost), beneath = Math.max(0, Math.min(1, (1.15 - Math.abs(sheer)) / 0.25)) * Math.max(0, Math.min(1, (flat - 0.8) / 0.8));
  eye.yaw += Math.sign(side) * Math.min(Math.max(0, Math.abs(side) - 0.08) * 2.4, 1.7 * (1 + lost)) * lean * dt * beneath;
  const k = 1.2 + 3.6 * lean, go = Math.sign(up) * Math.max(0, Math.abs(up) - 0.03); eye.rising = Math.max(-0.9, Math.min(0.9, eye.rising + (go * k * k - 2 * k * eye.rising) * dt)); eye.pitch += eye.rising * dt;
  return [eye.yaw, eye.pitch];
}
const runs = process.argv.includes('run'), step = Session.prototype.step;
if (runs) Session.prototype.step = function (this: Session, frames, look) {
  const g: any = this.game, f = frames[0], p = g.s.players[0], c = g.s.counters, t = c['mo/go'] === undefined ? -1 : (g.s.time - c['mo/go']) / 30 - 2.6;
  // He watches it come down, and then he runs: onto it, along it, in.
  if (c['mo/in'] === undefined && t > 6.4 && !p.stunt && p.health > 0) {
    const [x0, , z0] = p.position, to = z0 < 661.5 ? [FOOT[0], 663] : [FOOT[0], Math.min(z0 + 6, 731)], dx = to[0] - x0, dz = to[1] - z0, d = Math.hypot(dx, dz) || 1, x = dx / d, z = dz / d;
    f.moveX = x * Math.cos(f.yaw) - z * Math.sin(f.yaw); f.moveY = -x * Math.sin(f.yaw) - z * Math.cos(f.yaw); f.buttons = Button.sprint;
  }
  return step.call(this, frames, lens(g, p, look as any) as any);
} as typeof step;
const level = await levelFor('10-epiphany'), seeds = process.argv.slice(2).filter((a) => a !== 'run').map(Number);
for (const seed of seeds.length ? seeds : [0]) {
  const p = planMoment('10-epiphany', level, simBuild(), { act: '', seed })!, player = new Player(p.recording, level()), g: any = player.session.game;
  console.log(`seed ${seed}`, (p as any).steps?.map((s: any) => `${s.id} ${((s.from - p.from) / 30).toFixed(1)}-${((s.to - p.from) / 30).toFixed(1)} seen ${Math.round(s.seen * 100)}%`).join('  '));
  { const { recording, ...rest } = p; await saveReport({ meta: { id: `m10-runs-${seed}`, by: 'somebody who runs', mission: '10-epiphany', act: 'star', note: 'Film of the big moment', ticks: recording.ticks, build: simBuild(), at: [], film: rest } as any, recording }); }
  let last = '';
  while (!player.done) {
    const events: any[] = (player.next() as any)?.events ?? [], t = player.session.tick, big = g.runtime.big, s = ((t - p.from) / 30).toFixed(2), go = g.s.counters['mo/go'];
    for (const e of events) if (Number(s) < -12 || e.phase?.startsWith('now/')) continue; else if (e.type === 'mission' || e.type === 'brought' || e.type === 'stunt') console.log(`   ${s} ${e.type} ${e.phase ?? e.kind ?? ''}`);
    if (big !== last || (big && t % 15 === 0)) { const q = g.s.players[0]; console.log(`${s} ${big || '-'} mast ${go === undefined ? '-' : ((g.s.time - go) / 30 - 2.6).toFixed(1)} u ${along(g.world.course, g.s.time, q.position).toFixed(1)} (${q.position.map((n: number) => n.toFixed(1)).join(' ')}) ${q.stunt?.kind ?? q.stance}${q.floored ? ' fl' + q.floored : ''}`); last = big; }
  }
}
process.stdout.write('', () => process.exit(0));
