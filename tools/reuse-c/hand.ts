// One synchronous, reusable picker. Never give the simulation the rendered scene.
import { RayIntersector } from '@pmndrs/pointer-events';
import { Mesh, Object3D, SphereGeometry } from 'three';
import { BehaviourTree, State } from 'mistreevous';
import { createMachine, transition } from 'xstate';
import type { Offer } from '../../src/sim/offers.ts';
import type { Inventory } from '../../src/sim/state.ts';
import type { PlayerState, Vec3 } from '../../src/shared/types.ts';
import { eyeHeight } from '../../src/shared/movement.ts';

const origin = new Object3D(), ray = new RayIntersector({ current: origin }, {});
const ball = new SphereGeometry(1, 16, 12), pool: Mesh[] = [];
let n = 0, closest: Offer | null, near: number;
const feet = new Object3D();
function begin(p: PlayerState) {
  n = 0; closest = null; near = Infinity; feet.position.fromArray(p.position);
  origin.position.fromArray(p.position).y += eyeHeight(p) - 0.09;
  origin.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
  origin.updateMatrix();
  ray.startIntersection();
}
function add(o: Offer, at: Vec3, urgent: boolean) {
  const mesh = pool[n] ??= new Mesh(ball);
  n++;
  mesh.position.fromArray(at);
  const distance = mesh.position.distanceToSquared(feet.position);
  if (distance < near) { near = distance; closest = o; }
  mesh.scale.setScalar(o.on?.[0] === 'car' ? 0.45 : 0.25);
  mesh.updateMatrixWorld();
  mesh.userData.offer = o;
  ray.executeIntersection(mesh, urgent ? 1 : 0);
}
function pick(mode: string, fallback: Offer | null, emergency: boolean) {
  const hit = ray.finalizeIntersection(origin).object.userData.offer as Offer | undefined;
  if (emergency) return fallback;
  if (mode === 'area') return hit ?? closest;
  // The closest car surface must not steal something lying on the vehicle.
  if (!mode.includes('raw') && hit?.on?.[0] === 'car' && fallback?.on?.[0] !== 'car') return fallback;
  return hit ?? fallback;
}

// Store only the canonical grip/expiry in the save. No clock, actor or tree cursor in player state.
const machine = createMachine({
  initial: 'free', states: {
    free: { on: { PRESS: 'spent', HOLD: 'holding', MISS: 'waiting' } },
    waiting: { on: { PRESS: 'spent', HOLD: 'holding', EXPIRE: 'free' } },
    holding: { on: { CANCEL: 'spent', RELEASE: 'free' } },
    spent: { on: { RELEASE: 'free' } },
  },
});
const snapshots = Object.fromEntries(['free', 'waiting', 'holding', 'spent'].map(value => [value, machine.resolveState({ value, context: {} })]));
type Signal = 'PRESS' | 'HOLD' | 'MISS' | 'EXPIRE' | 'CANCEL' | 'RELEASE';
function step(k: Inventory, event: Signal) {
  const prev = k.grip === 'spent' ? 'spent' : k.grip ? 'holding' : k.early !== undefined ? 'waiting' : 'free';
  return transition(machine, snapshots[prev], { type: event })[0].value;
}
// A selector with no RUNNING children. Re-evaluate from the root on each simulation step.
let event: Signal, result = '';
const yes = (name: string) => { result = name; return State.SUCCEEDED; };
const tree = new BehaviourTree(`root { selector {
  sequence { condition [release] action [free] }
  sequence { condition [start] action [holding] }
  sequence { condition [miss] action [waiting] }
  action [spent]
} }`, {
  release: () => event === 'RELEASE' || event === 'EXPIRE', free: () => yes('free'),
  start: () => event === 'HOLD', holding: () => yes('holding'),
  miss: () => event === 'MISS', waiting: () => yes('waiting'), spent: () => yes('spent'),
});
function decide(_k: Inventory, signal: Signal) { event = signal; tree.step(); return result; }

export function hands(mode: string) {
  return {
    pointer: mode.includes('ray') || mode === 'area' ? { begin, add, pick: pick.bind(null, mode) } : undefined,
    advance: mode.includes('tree') ? decide : mode.includes('state') ? step : undefined,
  };
}
