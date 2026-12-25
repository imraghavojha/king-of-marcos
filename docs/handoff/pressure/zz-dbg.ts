import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { pressed } from '../../src/sim/drive.ts';
import { attacksOnFoot } from '../../src/sim/front.ts';
import { calledFrom } from '../../src/sim/manner.ts';
import { runsFrom } from '../../src/sim/chase.ts';
const from = new Map<number, any>();
const T = (Game.prototype as any).tick, n: Record<string, number> = {}, add = (k: string) => (n[k] = (n[k] ?? 0) + 1);
(Game.prototype as any).tick = function (this: any) {
  const out = T.call(this), g = this, s = g.s, a = s.army, b = a.view, c = g.crowd;
  for (let i = 0; i < b.count; i++) { const f = from.get(i);
    if (a.sent[i] && a.hp[i] > 0 && !f) { from.set(i, { w: false, near: 99 }); add('S sent'); }
    if (f) { f.near = Math.min(f.near, c.distance[i]); if (a.wind[i] || a.press[i]) f.w = true;
      if (!(a.hp[i] > 0) || !a.sent[i]) { const why = f.w ? 'struck' : !(a.hp[i] > 0) ? 'dead' : !pressed(g) ? 'off' : a.tired[i] > s.time ? 'late' : a.panic[i] ? 'panic' : a.cast[i] ? 'chase' : b.pose[i] ? 'pose' : 'uncast'; add('S ' + why); add('S ' + why + ' nearest ' + (f.near < 4 ? '<4' : f.near < 9 ? '<9' : '>9')); from.delete(i); } } }
  if (s.time % 8) return out;
  let cast = 0; const men: string[] = [];
  for (let m = 0; m < c.count; m++) { const i = c.index[m], d = c.distance[i]; if (d > 24) break; if (!(a.hp[i] > 0)) continue; const k = c.near[i], p = s.players[k];
    if (a.cast[i]) { cast++; men.push('cast' + (a.slotUntil[i] > s.time ? ' line' : '') + (d < 16 ? '' : ' far')); continue; }
    men.push(p.health <= 0 ? 'down' : p.vehicle !== null ? 'drives' : a.passive[i] ? 'passive' : b.pose[i] ? 'pose' : !attacksOnFoot(b.unit[i]) ? 'unit ' + UNITS[b.unit[i]] : a.band[i] ? 'band' : a.boss[i] ? 'boss' : a.orders[i] ? 'orders' : a.panic[i] ? 'panic' : a.hold[i] ? 'hold' + a.hold[i] : a.stun[i] || a.flinch[i] ? 'stun' : a.deaf[i] > s.time ? 'deaf' : a.maimed[i] ? 'maimed' : a.wary[i] > s.time ? 'wary' : a.rail[i] ? 'rail' : a.climb[i] ? 'climb' : a.apart[i] ? 'apart' : a.skyward[i] ? 'skyward' : a.tired[i] > s.time || a.blown[i] > s.time ? 'tired' : Math.abs(b.y[i] - p.position[1]) > 3 ? 'height' : runsFrom(g, i, p) ? 'chase' : s.squads[p.id] ? 'squad' + (s.squads[p.id].rush ? ' rush' : s.squads[p.id].short ? ' short' : '') : s.acts.mood === 'fade' && p.health < 45 ? 'weak' : cast >= 2 ? 'free, enough' : a.glance[i] & 1 ? 'FREE unseen' : 'FREE'); }
  if (!men.length) return out;
  add('T'); add(pressed(g) ? 'on' : s.weaponsLowered ? 'off truce' : 'off ' + (s.acts.big?.step >= 0 && !s.acts.big.over ? 'big' : s.acts.mood)); if (pressed(g)) { add('n cast ' + Math.min(cast, 5)); for (const m of men) add('m ' + m); }
  return out;
};
const { play } = await import('./curve.ts'), [m, crew, minutes] = process.argv.slice(2);
const r = play({ mission: m, crew: +crew, seed: 1, minutes: +minutes } as any, await levelFor(m), 1200);
let cs = {}; 
console.log(m, crew, r.seconds, Object.entries(n).sort((x, y) => y[1] - x[1]).map(([k, x]) => k + ' ' + x).join(', '));
