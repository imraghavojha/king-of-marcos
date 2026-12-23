import type { Vec3 } from '../../../shared/types.ts';
import { direction } from '../../core/aim.ts';
import { sound } from '../lines.ts';
import type { Frame } from '../score.ts';

/** One of the places where a moment could happen. */
export interface Spot { at: Vec3; yaw?: number; /** Metres from which it reads. */ near?: number; far?: number }
/** Something that happens around the player, who keeps control. */
export interface Moment {
  spots: readonly Spot[];
  /** Seconds it takes. */
  seconds: number;
  /** How long it waits for somebody to look, from the moment one of its places is in reach. Default 6. */
  patience?: number;
  /** If nobody has looked by then: `play` it for the corner of the eye, or `drop` it. Default play. */
  unseen?: 'play' | 'drop';
  /** How long after the signal it is still worth showing. Default 40. */
  life?: number;
  /** What draws the eye while it waits: a sound at the place, repeated. */
  lure?: { id: string; every: number };
  noises?: readonly { at: number; id: string; up?: number }[];
  /** Draws it. `t` counts from its start, and is negative while it waits. `seen` is true once somebody has looked. */
  draw(f: Frame, spot: Spot, t: number, seen: boolean): void;
  /** Leave the last picture standing. */
  stays?: boolean;
}
export interface Watcher { eye: Vec3; yaw: number; pitch: number; /** Nothing solid between the eye and a point. */ clear(to: Vec3): boolean }

/** Cosine of the angle within which people notice things (about 26 degrees), and of the edge of the picture. */
const NOTICE = 0.9, EDGE = 0.62;
interface Running { moment: Moment; asked: number; ready: number; spot: Spot | null; start: number; seen: boolean; heard: number; called: number }

/** How well a place would work for someone standing here: 0 not at all. Things already near the middle of the view are best. */
export function judge(spot: Spot, w: Watcher): { worth: number; aim: number } {
  const x = spot.at[0] - w.eye[0], y = spot.at[1] + 1.2 - w.eye[1], z = spot.at[2] - w.eye[2], far = Math.hypot(x, y, z), d = direction(w.yaw, w.pitch), aim = (x * d[0] + y * d[1] + z * d[2]) / Math.max(far, 0.01);
  if (far < (spot.near ?? 3) || far > (spot.far ?? 60) || !w.clear([spot.at[0], spot.at[1] + 1.2, spot.at[2]])) return { worth: 0, aim };
  return { worth: (aim > NOTICE ? 3 : aim > EDGE ? 2 : aim > 0 ? 0.8 : 0.4) * (1 - 0.5 * far / (spot.far ?? 60)), aim };
}

/** Finds the place, waits a little for the player's eyes, and gives up politely. Every machine stages for its own player. */
export class Moments {
  private running = new Map<string, Running>();
  reset() { this.running.clear(); }
  ask(id: string, moment: Moment, now: number) { this.running.set(id, { moment, asked: now, ready: -1, spot: null, start: -1, seen: false, heard: 0, called: -99 }); }
  /** For tests: where something plays and since when. */
  state(id: string) { return this.running.get(id); }
  update(f: Frame, w: Watcher) {
    const now = f.t;
    for (const [id, r] of this.running) {
      const m = r.moment;
      if (r.start < 0) {
        // Until it has begun it may still move to a better place, but not once it has been noticed.
        let best = r.spot ? judge(r.spot, w).worth + 0.6 : 0, spot = r.spot, aim = r.spot ? judge(r.spot, w).aim : -1;
        for (const s of m.spots) { const j = judge(s, w); if (j.worth > best) { best = j.worth; spot = s; aim = j.aim; } }
        if (spot && best > 0.6) {
          r.spot = spot; if (r.ready < 0) r.ready = now;
          r.seen = aim > NOTICE && judge(spot, w).worth > 0;
          const tired = now - r.ready > (m.patience ?? 6);
          if (r.seen || (tired && m.unseen !== 'drop')) r.start = now;
          else if (tired) { this.running.delete(id); continue; }
          else if (m.lure && now - r.called > m.lure.every) { r.called = now; sound({ id: m.lure.id, position: spot.at }); }
        }
        if (r.start < 0) {
          if (now - r.asked > (m.life ?? 40)) this.running.delete(id); else if (r.spot) m.draw(f, r.spot, r.asked - now, false);
          continue;
        }
      }
      const t = now - r.start, spot = r.spot!; r.seen ||= judge(spot, w).aim > NOTICE;
      const noises = m.noises ?? [];
      while (r.heard < noises.length && t >= noises[r.heard].at) { const n = noises[r.heard++]; sound({ id: n.id, position: [spot.at[0], spot.at[1] + (n.up ?? 1.2), spot.at[2]] }); }
      if (t > m.seconds && !m.stays) { this.running.delete(id); continue; }
      m.draw(f, spot, Math.min(t, m.seconds), r.seen);
    }
  }
}
