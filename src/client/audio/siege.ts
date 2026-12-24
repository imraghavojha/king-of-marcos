import type { Vec3 } from '../../shared/types.ts';
import type { Scene } from './engine.ts';
import { OPEN } from './mixer.ts';

/** Where its load gives way for the last time, in seconds after it began to tip. Nobody drums from then on. */
const LOST = 6.2;
/** Fourteen metres of tower: the wheels are at the bottom, the rain falls on its sides. */
const SIDES = 9;

/**
 * A siege tower that is pushed up a street by forty men, stands there, and goes over (mission 13). What it does at one moment is in
 * told.ts; here is what goes on for as long as it is there. Where it is and since when is read from its two pieces: `roller` until it
 * stands before the wall, `keep` from then on. So a checkpoint in the middle of it sounds right as well.
 */
export class Siege {
  private readonly scene: Scene;
  private next = 0; private comes = false; private take = 0;
  constructor(scene: Scene) { this.scene = scene; }
  reset() { this.next = 0; this.comes = false; }
  signal(name: string) { if (name === 'tower/comes') this.comes = true; else if (name === 'tower/falls') this.comes = false; }

  update() {
    const { course, mixer } = this.scene, pieces = course?.def.pieces; if (!course || !pieces) return;
    const roller = pieces.findIndex((p) => p.id === 'roller'), keep = pieces.findIndex((p) => p.id === 'keep'); if (roller < 0 || keep < 0) return;
    const { gone, thens } = course.state, rolls = !gone.includes(roller) && course.moving(roller), fell = thens[keep] ? (course.now - thens[keep]) / 30 : -1;
    if (gone.includes(roller) ? gone.includes(keep) || fell > LOST : course.age(roller) <= 0) return;
    const [x, y, z] = course.pose(gone.includes(roller) ? keep : roller).p;
    // Two things that would be one mass of noise from far away: what it weighs, and what the rain does to it.
    if (mixer.distance(x, y + SIDES, z) < 45) mixer.hold('siege:hides', 'siege.hides', x, y + SIDES, z, 0, OPEN);
    if (rolls) {
      mixer.hold('siege:rolls', 'siege.rolls', x, y + 1, z, 0, OPEN);
      if (!this.next) this.next = mixer.now + 3;
      if (mixer.now >= this.next) { mixer.play('siege.heave', x, y + 1.5, z, 0, OPEN); this.next = mixer.now + 6 + (++this.take * 0.618 % 1) * 3; }
    }
    const docked = course.age(keep) > 0; if (this.comes || docked) mixer.hold('siege:drums', docked ? 'siege.drums.fast' : 'siege.drums', x, y + 1, z, 0, OPEN);
  }
}
/** Where a piece of the moving ground stands now, or stood last. */
export function placeOf(scene: Scene, id: string, up: number): Vec3 | null {
  const { course } = scene, i = course?.def.pieces?.findIndex((p) => p.id === id) ?? -1; if (!course || i < 0) return null;
  const [x, y, z] = course.pose(i).p; return [x, y + up, z];
}
