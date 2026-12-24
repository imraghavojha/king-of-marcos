import type { PlayerState, SimEvent, SoldierView, Vec3 } from '../src/shared/types.ts';

/** Past this nobody can pick out a soldier at our resolutions. */
export const VIEW_DISTANCE = 500;
/** Send a little past what is visible, so nobody appears out of the fog all at once. */
const BEYOND = 1.25;
/** Shouts, drums and hooves carry this far whatever the weather. */
const HEARING = 120;

/** Decides, for one player, how exactly each soldier must be shown. */
export class Interest {
  private shown = new Uint8Array(65536);
  tolerance = new Float32Array(0);

  update(player: PlayerState, view: SoldierView, sight = VIEW_DISTANCE) {
    if (this.tolerance.length < view.count) this.tolerance = new Float32Array(view.count * 2);
    const far = Math.min(VIEW_DISTANCE, Math.max(HEARING, sight * BEYOND));
    const [px, , pz] = player.position;
    const lookX = -Math.sin(player.yaw), lookZ = -Math.cos(player.yaw);
    for (let i = 0; i < view.count; i++) {
      const id = view.id[i], dx = view.x[i] - px, dz = view.z[i] - pz, d = Math.hypot(dx, dz);
      // The margin stops soldiers at the edge from blinking in and out.
      if (d > (this.shown[id] ? far + 25 : far)) { this.tolerance[i] = this.shown[id] = 0; continue; }
      this.shown[id] = 1;
      // About one and a half pixels at medium resolution. Turning around takes no time, so soldiers behind the player are
      // still sent, only less exactly.
      const facing = d < 1 ? 1 : (dx * lookX + dz * lookZ) / d;
      let tolerance = 0.04 + d * 0.0014;
      if (facing < 0.3 && d > 15) tolerance *= 2.5;
      else if (player.aiming && facing > 0.98) tolerance *= 0.5;
      this.tolerance[i] = tolerance;
    }
    return this.tolerance;
  }
}

const within = (a: Vec3, b: Vec3, d: number) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2 < d * d;

/** Cosmetic events may be dropped when the line is full. Needed ones always arrive. */
export function eventWorth(event: SimEvent, ear: Vec3): 0 | 1 | 2 {
  switch (event.type) {
    case 'impact': return within(event.position, ear, 150) ? 1 : 0;
    case 'soldierHit': return within(event.position, ear, 300) ? 1 : 0;
    case 'shot': return within(event.origin, ear, 700) ? 1 : 0;
    case 'projectile': return within(event.origin, ear, VIEW_DISTANCE) ? 2 : 0;
    case 'soldierDeath': return within(event.position, ear, VIEW_DISTANCE + 25) ? 2 : 0;
    case 'explosion': return within(event.position, ear, 1500) ? 2 : 0;
    default: return 2;
  }
}

/** Rough size in bytes, for sharing out a packet. */
export function eventSize(event: SimEvent): number {
  switch (event.type) {
    case 'collapse': return 10 + event.panels.length;
    case 'walls': return 20 + 2 * (event.gone.length + event.back.length);
    case 'playerDowned': case 'playerRevived': case 'pickup': return 3;
    case 'projectile': return 15;
    case 'soldierDeath': return 21;
    default: return 18;
  }
}
