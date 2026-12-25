// Does something stand between the lens and him, or is he not in the picture at all? Whole games, kept recordings or games of the lab's player, with
// the open doors that are only drawn. No browser. Says every time longer than 0.3 s.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/filled.ts <report | mission[:seed]>... [--minutes 3] [--old] [--from 20 --until 45 --trace]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPORTS } from '../../../server/lab.ts';
import { solidRay } from '../../../src/client/core/aim.ts';
import { drawn, leafRay } from '../../../src/client/core/leaves.ts';
import { settings } from '../../../src/client/core/settings.ts';
import { loadScore } from '../../../src/client/stage/missions.ts';
import { actOf, guideOf, isComplete, led } from '../../../src/lab/adapter.ts';
import { Player, Session, type Recording } from '../../../src/lab/session.ts';
import type { SimEvent, Snapshot, Vec3 } from '../../../src/shared/types.ts';
import { levelFor } from '../../lab/level.ts';
import { person } from '../../lab/person.ts';
import { scenes } from '../../lab/blocked.ts';
import { Lens } from '../../lab/view.ts';
import { Stage } from '../../lab/witness.ts';
import { judge } from './lens.ts';

const args = process.argv.slice(2), opt = (k: string, or: string) => { const i = args.indexOf(`--${k}`); return i < 0 ? or : args[i + 1]; }, flag = (k: string) => args.includes(`--${k}`), names = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1]?.startsWith('--') && !['--old', '--trace'].includes(args[i - 1])));
settings.fov ||= 60; const old = flag('old') ? (await import(new URL('zz-loco/old-camera.ts', import.meta.url).href)).ChaseCamera : null, from = +opt('from', '0'), until = +opt('until', '99999');
interface Run { from: number; to: number; what: string; at: Vec3; act: string }
for (const name of names) {
  const kept = name.startsWith('film-') || name.startsWith('play-'), rec = kept ? (JSON.parse(readFileSync(join(REPORTS, name, 'recording.json'), 'utf8')) as Recording) : null, [mission, seed = '1'] = rec ? [rec.recipe.mission] : name.split(':'), level = (await levelFor(mission as never))();
  const player = rec && new Player(rec, level), session = player ? player.session : new Session({ mission: mission as never, seed: +seed, players: [{ id: 0, character: 'raghav', name: '' }] }, level), g = session.game.s, { world } = session.game, score = await loadScore(mission as never), stage = score && new Stage(score), hand = player ? null : person(session.game, +seed, 0), control = (await scenes())[mission] ?? 0;
  const lens = new Lens(world); if (old) (lens as { camera: unknown }).camera = new old();
  const runs: Run[] = [], open: Record<string, Run | null> = {}, count = { pictures: 0, seen: 0, near: 0 }; let queue: SimEvent[] = [], s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, look: [number, number] = [0, 0]; const end = Math.min(+opt('minutes', '3') * 1800, until * 30);
  while (session.tick < end && !(player?.done)) {
    let events: SimEvent[];
    if (player) { look = [...player.look()] as [number, number]; const n = player.next(); s = n.snapshot; events = n.events; } else { look = [...hand!.look] as [number, number]; const n = session.step([hand!.play(led(session.game, s))], hand!.look); s = n.snapshot; events = n.events; for (const e of events) if (e.type === 'brought') hand!.brought(e.yaw); if (isComplete(events)) break; }
    queue.push(...events); const t = session.tick / 30, me = s.players[0]; if (stage && session.tick % 2 === 0) { try { drawn(stage.read(session.game, s, queue).notes); } catch { drawn([]); } queue = []; }
    const eye = lens.step(s, me, look, events, guideOf(session.game)); if (t < control || t < from || me.vehicle !== null || me.stunt || me.health <= 0 || !['stand', 'crouch'].includes(me.stance)) { for (const k in open) open[k] = null; continue; }
    const fov = (eye.fov * 180) / Math.PI, he = judge(world, eye.at, eye.yaw, eye.pitch, fov, me.position, me.yaw, me.stance === 'crouch');
    const cy = Math.cos(eye.yaw), sy = Math.sin(eye.yaw), cp = Math.cos(eye.pitch), sp = Math.sin(eye.pitch), tan = Math.tan((fov * Math.PI) / 360), hx = me.position[0] - eye.at[0], hy = me.position[1] + (me.stance === 'crouch' ? 1.02 : 1.64) - eye.at[1], hz = me.position[2] - eye.at[2], far = Math.max(0.6, -(hx * sy + hz * cy)), head = Math.hypot(hx, hy, hz);
    let full = 0, leaf = 0, mid = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
      const X = ((i + 0.5) / 6 - 1) * tan * (16 / 9), Y = ((j + 0.5) / 3.5 - 1) * tan, f = cp - Y * sp, y = sp + Y * cp, l = Math.hypot(X, 1, Y), d: Vec3 = [(X * cy - f * sy) / l, y / l, (-X * sy - f * cy) / l], limit = Math.max(0.3, far - 0.3) * l; if (d[1] < -0.5) continue;
      if (solidRay(world, eye.at, d, limit, true) < limit - 0.001) { full++; if (i > 3 && i < 8) mid++; if (leafRay(eye.at, d, limit) < limit) leaf++; }
    }
    const share = full / 84; count.pictures++; if (he.seen) count.seen++; if (head < 0.55) count.near++;
    if (flag('trace') && session.tick % 3 === 0) console.log(t.toFixed(1), 'he', me.position.map((v) => v.toFixed(2)).join(' '), 'v', Math.hypot(me.velocity[0], me.velocity[2]).toFixed(1), 'looks', ((look[0] * 57.3) % 360).toFixed(0), 'lens', eye.at.map((v) => v.toFixed(2)).join(' '), 'head', head.toFixed(2), 'full', Math.round(share * 100), 'leaf', Math.round(leaf / 0.84), he.why || 'seen', me.stance, me.aiming ? 'aims' : '', 'fov', fov.toFixed(0), 'pitch', eye.pitch.toFixed(2));
    const is: Record<string, string> = {}; if (share > 0.5 && mid > 14) is.full = leaf * 2 > full ? 'an open door fills it' : 'a wall fills it'; if (!he.partly && !(me.aiming && he.why.startsWith('beside'))) is.gone = `he is ${he.why || 'gone'}`; if (head < 0.55) is.near = 'lens in his head';
    for (const k of ['full', 'gone', 'near']) { const o = open[k]; if (!is[k]) { open[k] = null; continue; } if (o) o.to = t; else runs.push((open[k] = { from: t, to: t, what: is[k], at: [...me.position], act: actOf(s) })); }
  }
  const bad = runs.filter((r) => r.to - r.from > 0.3).sort((a, b) => b.to - b.from - (a.to - a.from));
  console.log(`${old ? 'old' : 'new'} ${name}: ${(session.tick / 30).toFixed(0)} s, head and shoulder ${((100 * count.seen) / Math.max(1, count.pictures)).toFixed(1)} %, lens nearer than 0.55 m ${((100 * count.near) / Math.max(1, count.pictures)).toFixed(1)} %, over 0.3 s: ${bad.length}, together ${bad.reduce((n, r) => n + r.to - r.from, 0).toFixed(1)} s`);
  for (const r of bad.slice(0, +opt('most', '8'))) console.log(`   ${(r.to - r.from).toFixed(1)} s from ${r.from.toFixed(1)} in ${r.act}: ${r.what}, at ${r.at.map((v) => v.toFixed(1)).join(' ')}`);
}
process.exit(0);
