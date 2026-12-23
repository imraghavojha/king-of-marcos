import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { fold } from './procession.ts';
import { lines } from './lines.ts';

// The king is the last actor admitted. No new spawns above the hatch.
// He crosses alive. Advancing the last ordinary boss phase would kill him.
export function truce(c: MissionContext) {
  const g = host(c),
    a = g.s.army,
    v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!a.hp[i] || v.pose[i]) continue;
    if (v.unit[i] !== unit.boss) {
      pose(g, i, 'sit');
      continue;
    }
    a.wind[i] = a.special[i] = 0;
    a.delay[i] = 3;
    a.passive[i] = 1;
    v.anim[i] = v.unit[i] === unit.boss ? anim.idle : anim.kneel;
  }
}

export function king(c: MissionContext) {
  const g = host(c),
    a = g.s.army,
    v = a.view,
    i = v.count - 1;
  if (v.unit[i] !== unit.boss) return;
  const save = g.s.counters;
  const shot = g.events.some((e) => e.type === 'shot' || (e.type === 'mission' && e.phase === 'king/parry'));
  if (shot) {
    save.warning = c.tick;
    if (mark(c, 'cut')) c.act({ signal: 'king/rope-slips' });
  }
  if (since(c, 'warning') < 0 || since(c, 'warning') > 4) truce(c);
  if (c.phase === 'king/guard') {
    // A lone player can approach with a lowered weapon. One friend may
    // take the line while the others cover, but firing breaks the offer.
    if (g.s.objective) g.s.objective.target = [v.x[i], v.y[i], v.z[i]];
    const offered = c.players.some(
      (p) =>
        p.health &&
        c.posture(p.id) === 'lowered' &&
        Math.hypot(p.position[0] - v.x[i], p.position[1] - v.y[i], p.position[2] - v.z[i]) < 3.6,
    );
    save.offer = offered && !shot ? (save.offer ?? 0) + 1 : 0;
    if (save.offer >= 75) c.act({ advanceBoss: true });
    return;
  }
  // Take three turns from west to east, facing the crossing. Keep the lip clear for the king.
  // A partner can be waiting at the next cleat. Solo can let go and move.
  if (mark(c, 'sky/turn')) c.act({ signal: 'sky/arrows-rise' });
  fold(c);
  const progress = save.passage ?? 0;
  const cleat = g.point(progress < 180 ? 'westRail' : progress < 390 ? 'standard' : 'belay');
  if (g.s.objective) g.s.objective.target = cleat;
  const handhold = g.s.props.find((p) => p.id === 'rope/handhold');
  if (handhold) handhold.position = cleat;
  const held = c.players.some(
    (p) =>
      p.health &&
      (p.motion?.buttons ?? 0) & Button.use &&
      Math.hypot(p.position[0] - cleat[0], p.position[1] - cleat[1], p.position[2] - cleat[2]) < 3.5,
  );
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
  const dx = x - v.x[i],
    dz = z - v.z[i],
    d = Math.hypot(dx, dz);
  if (d > 0.45) {
    v.x[i] += (dx / d) * 0.095;
    v.z[i] += (dz / d) * 0.095;
    v.y[i] += ((y - v.y[i]) * 0.095) / d;
    v.yaw[i] = Math.atan2(-dx, -dz);
    v.anim[i] = anim.walk;
    v.phase[i] = (c.tick % 30) / 30;
    return;
  }
  // Everyone has crossed. The reserved soldier slots must not turn
  // into a hillside of death poses on the walk to the first class.
  for (let j = 0; j < v.count; j++) if (a.hp[j]) c.retire(v.id[j]);
  v.count = 0;
  g.s.people.length = 0;
  c.act({ signal: 'king/crossed' });
  c.act({ goto: 'Let go' });
}

// Remove only the two pieces of ridge cap directly over the repair
// catwalk. The open hatch is also the way back down after the crossing.
export function hatch(c: MissionContext) {
  const g = host(c),
    [x, y, z] = g.point('walk');
  const byBuilding = new Map<number, number[]>();
  for (const dz of [-0.55, 0, 0.55])
    for (const dx of [-0.55, 0, 0.55]) {
      const i = g.world.ray(x + dx, y + 0.5, z + dz, 0, 1, 0, 9);
      if (i < 0) continue;
      const b = g.world.boxes[i];
      if (b.panel.kind !== 'roof') continue;
      const panels = byBuilding.get(b.b) ?? [];
      if (!panels.includes(b.id)) panels.push(b.id);
      byBuilding.set(b.b, panels);
    }
  for (const [collapse, panels] of byBuilding) c.act({ collapse, panels });
}

// The household standard has become a sail. Pull against the wind in a
// crouch, run to catch it in a lull or have a partner brace it up ahead.
export function reef(c: MissionContext, belayed = false) {
  truce(c);
  const g = host(c),
    mem = g.s.counters,
    sail = g.s.props.find((p) => p.id === 'sail')!;
  const t = mem.tack ?? 0,
    from = g.point('westRail'),
    to = g.point('eastRail');
  sail.position = [from[0] + (to[0] - from[0]) * t, from[1], from[2] + (to[2] - from[2]) * t];
  g.s.objective!.target = sail.position;
  g.s.objective!.progress = t;
  const hands = c.players.filter(
    (p) =>
      p.health &&
      Math.hypot(p.position[0] - sail.position[0], p.position[1] - sail.position[1], p.position[2] - sail.position[2]) <
        3.5,
  );
  const cycle = Math.round(c.elapsed * 30) % 450;
  if (cycle === 180) c.act({ signal: 'sky/gust' });
  if (cycle === 0) c.act({ signal: 'sky/slack' });
  const pulling = hands.some((p) => (p.motion?.buttons ?? 0) & Button.use);
  const braced = hands.length > 1 || hands.some((p) => p.stance === 'crouch');
  const metres = cycle < 180 ? 0.88 : braced ? 0.27 : -0.18;
  // The rider cut loose at the courthouse holds the tail line during
  // gusts. You still have to haul, but can let go to reach a partner.
  if (belayed && !pulling && cycle >= 180) return;
  if (pulling || (cycle >= 180 && !braced)) mem.tack = Math.max(0, t + metres / (30 * 28));
  if (t >= 1) {
    c.act({ setProp: 'sail', active: false });
    c.act({ signal: 'sky/stitched' });
    c.act({ goto: 'Lower your weapon' });
  }
}
