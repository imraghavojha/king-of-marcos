import RAPIER from '@dimforge/rapier3d-compat';

// The one physics engine of the game: for the rules (solo worker, server, lab), for the prediction of the local player and for what is only drawn.
// Its code comes with the file, so there is nothing to fetch, and whoever imports this can use it at once.
await RAPIER.init();
export default RAPIER;
export type { World as Engine, Collider, RigidBody, KinematicCharacterController, PhysicsHooks } from '@dimforge/rapier3d-compat';
