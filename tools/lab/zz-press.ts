// Private measuring script. node ... zz-press.ts mission crew seed
import { levelFor } from './level.ts';
import { play } from './curve.ts';
import { Game } from '../../src/sim/index.ts';
const [mission, crew, seed] = [process.argv[2], +process.argv[3], +(process.argv[4] ?? 1)];
const level = await levelFor(mission);
const n = { t: 0, near: 0, wound: 0, off: 0, hurt: 0, hunters: 0, big: 0 } as Record<string, number>, mood: Record<string, number> = {}, acts: Record<string, Record<string, number>> = {};
const since: Record<number, { hurt: number }> = {};
const step = (Game.prototype as any).tick;
(Game.prototype as any).tick = function (this: any, ...a: unknown[]) {
  const out = step.apply(this, a), s = this.s, v = s.army.view;
  const id = this.mission.acts?.[s.step]?.id ?? '?', A = (acts[id] ??= { t: 0, near: 0, wind: 0, off: 0, hurt: 0, downs: 0 });
  for (const e of this.events) { if (e.type === 'playerHurt') { since[e.player] = { hurt: s.time }; n.hurt += e.amount; A.hurt += e.amount; } if (e.type === 'playerDowned') A.downs++; }
  if (s.time % 3) return out;
  n.t++; A.t++;
  if (!s.director.enabled) { n.off++; A.off++; }
  if (s.acts.big && s.acts.big.step >= 0 && !s.acts.big.over) n.big++;
  mood[s.acts.mood] = (mood[s.acts.mood] ?? 0) + 1;
  for (const p of s.players) {
    if (!(p.health > 0)) continue;
    let near = 0, wind = 0, near20 = false, aimed = false;
    for (let i = 0; i < v.count; i++) {
      if (!(s.army.hp[i] > 0) || v.pose[i] || s.army.passive[i]) continue;
      if (s.army.wind[i] > 0 && s.army.target[i] === p.id) aimed = true;
      if (Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 20 && Math.abs(v.y[i] - p.position[1]) < 6) near20 = true;
      if (Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 25 && Math.abs(v.y[i] - p.position[1]) < 6) { near++; if (s.army.wind[i] > 0) wind++; }
    }
    const u = (since[p.id] ??= { hurt: s.time });
    if (near20 && s.time - u.hurt > 1800) { n.clean = (n.clean ?? 0) + 1; if (aimed) n.cleanAimed = (n.cleanAimed ?? 0) + 1; if ((s.guards[p.id]?.open ?? 0) > 0) n.open = (n.open ?? 0) + 1; }
    if (near) { n.near += 1 / s.players.length; A.near += 1 / s.players.length; n.men = (n.men ?? 0) + near / s.players.length; }
    if (wind) { n.wound += 1 / s.players.length; A.wind += 1 / s.players.length; }
  }
  return out;
};
const c = play({ mission, crew, seed, minutes: 20 }, level, 400), pc = (x: number, of = n.t) => Math.round((100 * x) / Math.max(1, of));
const downs = c.fell.reduce((a, b) => a + b, 0) / crew / (c.seconds / 600);
console.log(JSON.stringify({ mission: mission.slice(0, 2), crew, seed, press: process.env.KOM_PRESS ?? '0', downs: +downs.toFixed(1), minutes: +(c.seconds / 60).toFixed(1), finished: c.finished, helped: c.helped.length, restarts: c.restarts.length, hurtPer10: Math.round(n.hurt / crew / (c.seconds / 600)), directorOff: pc(n.off), big: pc(n.big), menNear: pc(n.near), menWhenNear: +((n.men ?? 0) / Math.max(1, n.near)).toFixed(1), windingWhenNear: pc(n.wound, n.near), cleanSeconds: Math.round((n.clean ?? 0) / 10), nobodyAimsWhenClean: pc((n.clean ?? 0) - (n.cleanAimed ?? 0), n.clean ?? 0), openWhenClean: pc(n.open ?? 0, n.clean ?? 0), mood: Object.fromEntries(Object.entries(mood).map(([k, x]) => [k, pc(x)])), acts: Object.entries(acts).map(([k, a]) => `${k} ${Math.round(a.t / 10)}s near ${pc(a.near, a.t)}% off ${pc(a.off, a.t)}% hurt ${Math.round(a.hurt)} downs ${a.downs}`).join('; ') }));
