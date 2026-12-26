import type { Game } from './index.ts';
import { contact } from './body.ts';
import { drop } from './kick.ts';

// Whoever sits, watches or stands guard is not asked about the floor under him: his group or the mission moves him.
// So when the plate he stands on breaks he stayed where he was, in the air. Here he comes down.
// It only looks in a tick in which something broke, and only at men who stood on just that.

/** A step of a stair. Less than that is not a fall. */
const STEP = 0.42;
const gone = new Set<number>();
/** At the end of a tick, before anybody is told. */
export function bereftTick(g: Game) {
  gone.clear();
  const w = g.world;
  for (const e of g.events) {
    if (e.type !== 'panelBreak' && e.type !== 'collapse') continue;
    const base = w.panelBase(e.building);
    if (base === undefined) continue;
    if (e.type === 'panelBreak') gone.add(base + e.panel);
    else for (const id of e.panels) gone.add(base + id);
  }
  if (!gone.size) return;
  const a = g.s.army, b = a.view;
  for (let i = 0; i < b.count; i++) {
    // On a boat, a rung, a moving piece or in the water something else holds him.
    if (!b.pose[i] || !(a.hp[i] > 0) || a.thrown[i] || a.climb[i] || a.deck[i] || a.aboard[i] || b.water[i] || b.engine[i]) continue;
    const x = b.x[i], y = b.y[i], z = b.z[i];
    if (!stoodOn(g, x, y, z) || w.groundHeight(x, z, y + 0.4) > y - STEP) continue;
    if (drop(g, i)) contact(g, i, { what: 'fall', cause: 'floor', push: [0, 0, 0] });
  }
}
/** Was it one of the broken plates that carried him, or a part of one? */
function stoodOn({ world: w }: Game, x: number, y: number, z: number) {
  for (const j of w.underfoot(x, z)) {
    const { owner, panel: p, c, s, cp, sp } = w.boxes[j];
    if (!gone.has(owner) || cp < 0.1) continue;
    const dx = x - p.center[0], dz = z - p.center[2], v = dx * s + dz * c, dy = (p.half[1] - v * sp) / cp;
    if (Math.abs(p.center[1] + dy - y) < STEP && Math.abs(dx * c - dz * s) <= p.half[0] + 0.01 && Math.abs(v * cp - dy * sp) <= p.half[2] + 0.02) return true;
  }
  return false;
}
