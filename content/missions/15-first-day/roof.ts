import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button } from '../../../src/shared/types.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// The king is the last actor admitted. No new spawns above the hatch.
// He crosses alive. Advancing the last ordinary boss phase would kill him.
export function truce(c: MissionContext) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!a.hp[i]) continue;
    a.wind[i] = a.special[i] = 0;
    a.delay[i] = 3;
    a.passive[i] = 1;
    v.anim[i] = v.unit[i] === unit.boss ? anim.idle : anim.kneel;
  }
}

export function king(c: MissionContext) {
  const g = host(c), a = g.s.army, v = a.view, i = v.count - 1;
  if (v.unit[i] !== unit.boss) return;
  const save = g.s.counters;
  const shot = g.events.some(e => e.type === 'shot' || (e.type === 'mission' && e.phase === 'king/parry'));
  if (shot) {
    save.warning = c.tick;
    if (mark(c, 'cut')) c.act({ signal: 'king/rope-slips' });
  }
  if (since(c, 'warning') < 0 || since(c, 'warning') > 4) truce(c);
  if (c.phase === 'king/guard') {
    // A lone player can approach with a lowered weapon. One friend may
    // take the line while the others cover, but firing breaks the offer.
    if (g.s.objective) g.s.objective.target = [v.x[i],v.y[i],v.z[i]];
    const offered = c.players.some(p => p.health && c.posture(p.id) === 'lowered' &&
      Math.hypot(p.position[0] - v.x[i], p.position[1] - v.y[i], p.position[2] - v.z[i]) < 3.6);
    save.offer = offered && !shot ? (save.offer ?? 0) + 1 : 0;
    if (save.offer >= 75) c.act({ advanceBoss: true });
    return;
  }
  // Hand the rope from the ridge to the crown, then out to the lip.
  // A partner can be waiting at the next cleat. Solo can let go and move.
  const progress = save.passage ?? 0;
  const cleat = g.point(progress < 180 ? 'standard' : progress < 390 ? 'crown' : 'crack');
  if (g.s.objective) g.s.objective.target = cleat;
  const handhold = g.s.props.find(p => p.id === 'rope/handhold');
  if (handhold) handhold.position = cleat;
  const held = c.players.some(p => p.health && ((p.motion?.buttons ?? 0) & Button.use) &&
    Math.hypot(p.position[0] - cleat[0], p.position[1] - cleat[1], p.position[2] - cleat[2]) < 3.5);
  save.passage = (save.passage ?? 0) + (held && !shot ? 1 : 0);
  if (g.s.objective) g.s.objective.progress = Math.min(1, save.passage / 600);
  if (save.passage >= 180 && mark(c, 'litter')) {
    c.act({ person: 'litter', kind: 'wounded', at: 'standard', hideAt: 'crack' });
    c.act({ person: 'litter', mode: 'hide' });
    c.act({ signal: 'sky/litter' });
  }
  if (save.passage >= 390 && mark(c, 'horse')) c.act({ signal: 'sky/unridden-horse' });
  if (save.passage >= 495 && mark(c, 'last')) c.act(lines.crossing);
  if (save.passage < 600) return;
  const [x, y, z] = g.point('crack');
  const dx = x - v.x[i], dz = z - v.z[i], d = Math.hypot(dx, dz);
  if (d > .45) {
    v.x[i] += dx / d * .095;
    v.z[i] += dz / d * .095;
    v.y[i] += (y - v.y[i]) * .095 / d;
    v.yaw[i] = Math.atan2(-dx, -dz);
    v.anim[i] = anim.walk;
    v.phase[i] = (c.tick % 30) / 30;
    return;
  }
  a.boss[i] = 0;
  v.count--;
  c.act({ signal: 'king/crossed' });
  c.act({ goto: 'Let go' });
}
