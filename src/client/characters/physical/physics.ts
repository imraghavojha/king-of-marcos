// The engine's world for bodies: one for all of them, stepped once a frame. It has nothing in it but people and what is near them.
import type RAPIER from '@dimforge/rapier3d-compat';
import { Body, type Truth } from './body.ts';
import type { Ground } from './ground.ts';
import type { Bones, Pose } from './parts.ts';

export class Physics {
  readonly world: RAPIER.World; readonly api: typeof RAPIER; readonly bodies: Body[] = [];
  constructor(api: typeof RAPIER) { this.api = api; this.world = new api.World({ x: 0, y: -9.81, z: 0 }); this.world.integrationParameters.numSolverIterations = 4; }
  body(bones: Bones, size = 1, mass = 80, pack = false) { const b = new Body(this.api, this.world, bones, size, mass, pack); this.bodies.push(b); return b; }
  /** One picture. Every body that is not off needs its pose and its truth. */
  step(dt: number, pose: (b: Body) => Pose, truth: (b: Body) => Truth, ground: Ground) {
    let any = false; for (const b of this.bodies) if (b.state !== 'off' && !b.frozen) any = true; if (!any) return;
    const n = dt > 1 / 45 ? 2 : 1, h = Math.min(dt, 1 / 15) / n; this.world.timestep = h;
    for (let i = 0; i < n; i++) { for (const b of this.bodies) if (b.state !== 'off') { const t = truth(b); b.bound = t.acts; ground.who = b.who; b.before(h, pose(b), t, ground); } this.world.step(); }
    for (const b of this.bodies) if (b.state !== 'off') { b.dt = dt; b.show(pose(b)); }
  }
}
