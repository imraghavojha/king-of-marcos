import type { Game } from './index.ts';
import { Button as B, type PlayerState, type Vec3 } from '../shared/types.ts';
import { HAUL, pull } from '../shared/movement.ts';
import { counter, dist, type Inventory } from './state.ts';
import { letGo } from './drag.ts';
import { grips, propInReach } from './offers.ts';

// Building blocks that give friends a reason to help each other, and that one player can always do alone, only slower.
// Authors write them on a prop: `heavy` and `hold`. See "Reasons to help each other" in MISSIONS.md.

const ARM = 1.15,
  SLIPS = 2.7;

/** Index of the heavy thing he has hold of. */
function heavyHeld(g: Game, p: PlayerState) {
  if (typeof p.dragging === 'string') return heavyIndex(g, p.dragging);
  return g.mission.props?.findIndex((def, i) => def.heavy && grips(g, p, 'prop', i) && propInReach(g, p, i, 0.3)) ?? -1;
}
const heavyIndex = (g: Game, id: string) => g.mission.props?.findIndex((def) => def.heavy && def.id === id) ?? -1;

/** After his own step, instead of haul() in drag.ts. True while it is a thing and not a person he holds. */
const ROUND = [0, 0.35, -0.35, 0.75, -0.75, 1.15, -1.15, 1.4, -1.4, 1.5, -1.5];
export function carry(g: Game, p: PlayerState, k: Inventory) {
  const i = heavyHeld(g, p);
  if (i < 0) return false;
  const s = g.s,
    def = g.mission.props![i],
    prop = s.props[i],
    // A place of its own. The mission's definition belongs to the next game as well.
    at: Vec3 = (prop.position = [...prop.position]),
    able = !!(k.frame.buttons & B.use) && prop.active && p.health > 0 && p.vehicle === null && !p.carrying && !p.netTicks && !p.floored && !p.swimming && p.hooked === undefined && !s.weaponsLowered;
  if (!able) {
    if (p.dragging === undefined) return false;
    letGo(g, p);
    return true;
  }
  if (p.dragging === undefined) {
    // A friend on the ground comes first.
    if (s.players.some((q) => q !== p && q.stance === 'downed' && dist(q.position, p.position) < 6)) return false;
    p.dragging = def.id;
    g.events.push({ type: 'drag', player: p.id, who: def.id, on: true });
    counter(s, 'heavy');
  }
  const hands = s.players.filter((q) => q.dragging === def.id);
  for (const q of hands) hands.length > 1 ? (q.hands = hands.length) : delete q.hands;
  const dx = p.position[0] - at[0],
    dz = p.position[2] - at[2],
    d = Math.max(0.01, Math.hypot(dx, dz));
  if (d > SLIPS || Math.abs(p.position[1] - at[1]) > 1.6) {
    letGo(g, p);
    return true;
  }
  // Several hands go one way, or they hold it still for each other: whoever took hold first says where, and who stands on the other side of it only
  // lends his strength once he comes round.
  const lead = hands.find((q) => q.id === s.counters['lead/' + def.id]) ?? hands[0];
  s.counters['lead/' + def.id] = lead.id;
  const against = lead !== p && dx * (lead.position[0] - at[0]) + dz * (lead.position[2] - at[2]) < 0;
  const step = against ? 0 : Math.min(pull(hands.length) / 30, Math.max(0, d - ARM));
  // It comes round what it touches, as a thing on a rope does, and slower for it. It went along x and along z only: the corner of a chair held it by two centimetres, for good (10, the generator).
  // Nearly across the pull as well: along the side of a post it had eight centimetres to go and hung there until he let go.
  if (step) for (const turn of ROUND) {
    const c = Math.cos(turn) * Math.cos(turn), n = Math.cos(turn) * Math.sin(turn),
      x = at[0] + ((dx * c - dz * n) / d) * step,
      z = at[2] + ((dx * n + dz * c) / d) * step,
      y = g.world.groundHeight(x, z, at[1] + 0.45);
    if (g.world.blocked(x, y, z, 0.3, 0.8)) continue;
    at[0] = x;
    at[1] = Math.max(y, at[1] - 0.25);
    at[2] = z;
    break;
  }
  const to = g.point(def.heavy!.to);
  if (Math.hypot(at[0] - to[0], at[2] - to[2]) < (def.heavy!.within ?? 2) && Math.abs(at[1] - to[1]) < 2) {
    for (const q of hands) letGo(g, q);
    g.runtime.activate(i);
  }
  return true;
}

/** Doors, ropes, valves: open as long as somebody holds them. Once per tick, in missions made of acts. */
export function holdTick(g: Game) {
  const s = g.s,
    n = s.counters;
  g.mission.props?.forEach((def, i) => {
    const h = def.hold,
      prop = s.props[i];
    if (!h || !prop.active) return;
    const key = 'hold/' + def.id,
      held = s.players.some((p) => grips(g, p, 'prop', i) && propInReach(g, p, i, 0.3));
    if (held) {
      n[key + '/last'] = s.time;
      n[key + '/sum'] = (n[key + '/sum'] ?? 0) + 1;
      if (!n[key]) {
        n[key] = 1;
        g.runtime.act({ signal: def.id + '/open' });
        g.runtime.run(h.open);
      }
      // Something to jam it with is always at hand. It takes longer than holding it for a friend.
      if (n[key + '/sum'] >= (h.wedge ?? 8) * 30) {
        g.runtime.act({ signal: def.id + '/wedged' });
        g.runtime.activate(i);
      }
      return;
    }
    if (!n[key] || s.time - n[key + '/last'] < (h.lasts ?? 4) * 30) return;
    n[key] = 0;
    g.runtime.act({ signal: def.id + '/shut' });
    g.runtime.run(h.shut);
  });
}
