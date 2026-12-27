// Before a large piece lands, an idle player can take one short step
// away from it. Use ordinary walking, including acceleration and braking.
// The host and each replay of a pending input make the same decision.
import { blows, feels, grave } from './blow.ts';
import { TICK_RATE } from './constants.ts';
import { PACE } from './gait.ts';
import { stepMovement, support, type MovementWorld } from './movement.ts';
import type { InputFrame, PlayerState } from './types.ts';

function brace(p: PlayerState, input: InputFrame, w: MovementWorld): InputFrame {
  const c = w.course;
  if (!c || input.moveX || input.moveY || input.buttons || p.stance !== 'stand' || !p.health ||
      p.aiming || p.reloading || p.vehicle !== null || p.deck !== undefined || p.stunt || p.swimming ||
      p.floored || p.dragging !== undefined || p.draggedBy !== undefined || p.hooked !== undefined ||
      p.crush || p.carrying || p.motion?.ticks || p.motion?.thrown || Math.abs(p.velocity[1]) > 0.1) return input;

  const tick = (p.clock ?? 0) + 1, [x, y, z] = p.position;
  for (const b of blows(c, tick)) {
    const left = (b.hit - tick) / TICK_RATE;
    if (left > 1.15 || left < 0.56 || !grave(b) || b.radius < 2.5 ||
        Math.abs(x - b.at[0]) > b.radius + 6 || Math.abs(z - b.at[2]) > b.radius + 6) continue;
    const f = feels(b, p.position, tick, c.under(p.position, tick));
    if (f.kind !== 'above' || f.force < 0.3 || f.d > 6) continue;
    const dx = Math.sin(input.yaw), dz = Math.cos(input.yaw);
    if (dx * f.push[0] + dz * f.push[1] < 0.4) continue;
    // Check the next footfall and leave braking room. Do not step off
    // the support, back through somebody, or let a wall steer the step.
    for (const d of [0.15, 0.35, 0.55]) {
      const u = x + d * dx, v = z + d * dz, h = support(w, u, v, y + 0.23);
      if (Math.abs(h - y) > 0.2 || w.blocked?.(u, Math.max(y, h), v, 0.32, 1.8) ||
          (w.waterHeight?.(u, v, y) ?? -Infinity) > h + 0.15 ||
          w.crew?.some(q => q.id !== p.id && q.health && Math.abs(q.position[1] - h) < 1.6 &&
            (q.position[0] - u) ** 2 + (q.position[2] - v) ** 2 < 0.65 ** 2)) return input;
    }
    return { ...input, moveY: -1.15 / (p.stroll ? PACE.walk : PACE.jog) };
  }
  return input;
}

export function stepWithReaction(p: PlayerState, input: InputFrame, w: MovementWorld, out?: PlayerState) {
  return stepMovement(p, brace(p, input, w), w, out);
}
