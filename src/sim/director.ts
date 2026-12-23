import type { Game } from './index.ts';
import type { Encounter } from './mission.ts';
import type { Vec3 } from '../shared/types.ts';
import { spawn } from './army.ts';
import { counter } from './state.ts';

export const combinations: Encounter[] = [
  { id: 'procession', contingent: 'pilgrims', units: ['priest', 'levy', 'penitent', 'levy', 'bearer'] },
  { id: 'smoke-wall', contingent: 'pilgrims', units: ['censer', 'manAtArms', 'manAtArms', 'spearman', 'netter'] },
  { id: 'retrieval', contingent: 'redBoar', units: ['porter', 'surgeon', 'crossbowman', 'looter'] },
  { id: 'balcony', contingent: 'redBoar', units: ['hookman', 'pavise', 'netter', 'crossbowman'] },
  { id: 'hunt', contingent: 'orsola', units: ['falconer', 'dog', 'dog', 'cavalry'] },
  { id: 'encirclement', contingent: 'orsola', units: ['cavalry', 'netter', 'cavalry', 'spearman'] },
  { id: 'breach', contingent: 'guild', units: ['sapper', 'climber', 'siphoneer', 'engineer'] },
  { id: 'rooftops', contingent: 'guild', units: ['climber', 'hookman', 'firePot', 'climber'] },
  { id: 'vigil', contingent: 'lantern', units: ['duelist', 'lantern', 'sergeant', 'knight'] },
  { id: 'blackout', contingent: 'lantern', units: ['lantern', 'censer', 'hookman', 'penitent'] },
];
const response: Encounter[] = [{ id: 'horn-response', contingent: 'pilgrims', units: ['levy', 'spearman', 'levy'] }];

// A deliberately wider cone than the camera. A doorway, an overhanging
// roof or an off-screen centre alone cannot conceal a whole formation.
export function hidden(g: Game, x: number, y: number, z: number) {
  for (const p of g.s.players) {
    if (p.stance === 'dead') continue;
    const [px, py, pz] = p.position,
      dx = x - px,
      dz = z - pz,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d < 12) return false;
    if (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < -0.16 * d) continue;
    for (let shoulder = -1; shoulder <= 1; shoulder += 2)
      for (let side = -1; side <= 1; side++)
        for (let h = 0; h < 3; h++) {
          const ox = px + shoulder * 0.8 * Math.cos(p.yaw),
            oz = pz - shoulder * 0.8 * Math.sin(p.yaw);
          const rx = x + (side * 0.52 * dz) / d - ox,
            ry = y + 0.1 + h * 1.28 - py - 1.65,
            rz = z - (side * 0.52 * dx) / d - oz;
          const length = Math.sqrt(rx * rx + ry * ry + rz * rz);
          const j = g.world.ray(ox, py + 1.65, oz, rx / length, ry / length, rz / length, length);
          if (j < 0 || g.world.boxes[j].panel.surface === 'glass') return false;
        }
  }
  return true;
}

function deploy(g: Game, combo: Encounter, entry: Vec3) {
  const s = g.s,
    v = s.army.view,
    leader = s.players[0].position;
  const n = combo.units.length + Math.max(0, s.players.length - 1);
  if (!combo.units.length || v.count + n > v.id.length) return false;
  if (g.runtime.remaining() + n > (g.mission.director?.limit ?? 32)) return false;
  const yaw = Math.atan2(entry[0] - leader[0], entry[2] - leader[2]);
  const sites: Vec3[] = [];
  for (let j = 0; j < n; j++) {
    const side = ((j % 4) - (Math.min(4, n) - 1) * 0.5) * 1.65,
      row = Math.floor(j / 4) * 1.9;
    const x = entry[0] + side * Math.cos(yaw) + row * Math.sin(yaw),
      z = entry[2] - side * Math.sin(yaw) + row * Math.cos(yaw);
    const y = g.world.groundHeight(x, z, entry[1] + 0.45);
    if (Math.abs(y - entry[1]) > 2 || g.world.blocked(x, y, z, 0.4, 1.95) || !hidden(g, x, y, z)) return false;
    sites.push([x, y, z]);
  }
  for (let j = 0; j < n; j++)
    spawn(g, {
      unit: combo.units[j % combo.units.length],
      contingent: combo.contingent,
      at: sites[j],
      fixed: true,
      yaw,
      group: combo.id,
    });
  g.runtime.act({ signal: 'encounter/' + combo.id });
  return true;
}

export function direct(g: Game) {
  const s = g.s,
    d = s.director,
    plan = g.mission.director;
  if (!s.players.length || s.duel?.accepted || !d.enabled || (!plan && !d.call)) return;
  if (s.noise > 12 || g.events.some((e) => e.type === 'playerHurt')) d.lastContact = s.time;
  if (s.time < d.next) return;
  // Let the action settle after every third push. A completed horn call can cut this respite short.
  if (!d.call && d.waves > 0 && d.waves % 3 === 0 && s.time - d.lastContact < 90) return;
  if (!d.call && (!plan || d.waves >= (plan.waves ?? Infinity))) return;
  if (s.players.every((p) => p.health === 0) || g.runtime.remaining() >= (plan?.limit ?? 32)) {
    d.next = s.time + 30;
    return;
  }
  const entries = plan?.entries ?? [];
  const options = plan?.combinations ?? (plan ? combinations : response);
  if (!options.length || (plan && !entries.length)) return;
  const recent = Math.min(3, options.length - 1),
    start = g.random() % options.length;
  const anchor = s.players[0].position,
    offset = g.random() % Math.max(1, entries.length);
  // Draw each combination once before reshuffling. Retain history across bags.
  if (d.played.length === options.length) d.played.length = 0;
  for (let k = 0; k < options.length; k++) {
    const combo = options[(start + k) % options.length];
    if (d.played.includes(combo.id) || d.recent.includes(combo.id)) continue;
    for (let j = 0; j < (entries.length || 8); j++) {
      const angle = (j * Math.PI) / 4;
      const entry: Vec3 = entries.length
        ? g.point(entries[(j + offset) % entries.length])
        : [anchor[0] + Math.cos(angle) * 24, anchor[1], anchor[2] + Math.sin(angle) * 24];
      if (!deploy(g, combo, entry)) continue;
      d.played.push(combo.id);
      d.recent.push(combo.id);
      if (d.recent.length > recent) d.recent.shift();
      if (d.call) counter(s, 'reinforcements');
      if (!d.call) d.waves++;
      d.call = false;
      const [lo, hi] = plan?.quiet ?? [10, 19];
      d.next = s.time + Math.max(1, Math.round(30 * (lo + ((hi - lo) * g.random()) / 4294967296)));
      return;
    }
  }
  // Wait for an entrance to leave view. Never fall back to a visible spawn.
  d.next = s.time + 30;
}
