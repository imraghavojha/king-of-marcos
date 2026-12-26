// The engine's world for one body: he and what is near him, stepped once a frame. Several bodies in one world, switched off and on again as people come and go,
// make the engine fail within a minute ("unreachable", tools/characters/physical/many.mjs); alone in it nobody ever did.
import type RAPIER from '@dimforge/rapier3d-compat';
import { Body, type Truth } from './body.ts';
import type { Ground } from './ground.ts';
import type { Bones, Pose } from './parts.ts';

export class Physics {
  readonly world: RAPIER.World; readonly api: typeof RAPIER; readonly bodies: Body[] = [];
  constructor(api: typeof RAPIER) { this.api = api; this.world = new api.World({ x: 0, y: -9.81, z: 0 }); this.world.integrationParameters.numSolverIterations = 4; }
  body(bones: Bones, size = 1, mass = 80, pack = false) { const b = new Body(this.api, this.world, bones, size, mass, pack); this.bodies.push(b); return b; }
  /** One picture. Every body that is not off needs its pose and its truth. */
  /** The engine has failed: nothing in this world may be touched again. Make a new one. */ broken = false;
  step(dt: number, pose: (b: Body) => Pose, truth: (b: Body) => Truth, ground: Ground) {
    let any = false; for (const b of this.bodies) if (b.state !== 'off' && !b.frozen) any = true; if (!any || this.broken) return;
    /* never a longer step than at 60 pictures a second, however few there are: balance and joints were made for that */ const all = Math.min(dt, 0.1), n = dt > 1 / 45 ? Math.max(2, Math.ceil(all * 60 - 0.3)) : 1, h = all / n; this.world.timestep = h;
    try { for (let i = 0; i < n; i++) { for (const b of this.bodies) if (b.state !== 'off') { const t = truth(b); b.bound = t.acts; b.ahead = (n - 1 - i) * h; ground.who = b.who; b.before(h, pose(b), t, ground); } this.world.step(); }
    for (const b of this.bodies) if (b.state !== 'off') { b.dt = dt; b.show(pose(b)); } } catch (e) { this.broken = true; console.warn('The physics of a body failed, it is made again:', e); }
  }
}
