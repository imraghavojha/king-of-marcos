import * as THREE from 'three/webgpu';
import type { Car } from './car.ts';

const at = new THREE.Vector3();
/**
 * How badly a vehicle is hurt, told from thirty metres: scratched, limping, nearly dead.
 * Hits leave their own marks where they land (impacts.ts). These steps come on top, always in the same order and on the same side,
 * so that everybody in the room sees the same truck and learns to read it.
 */
export const STEPS = [0.75, 0.5, 0.25] as const;
export const step = (health: number): number => STEPS.reduce((n, limit) => n + (health < limit ? 1 : 0), 0);

const MARKS: ((car: Car, front: number, back: number) => void)[] = [
  // Scratched: one eye out, a corner pushed in, the first crack.
  (car, front) => { car.lose(car.part('glassHeadFL')); car.dent(at.set(-0.82, 0.72, front + 0.06), 0.42); car.crack(car.part('glassWS'), 0.22, at.set(-0.35, 1.35, front * 0.35)); },
  // Limping: the bumper drags, the bonnet stands on its catch, a tyre is flat and a tail lamp dark.
  (car, front, back) => { car.hang('bumperF', car.has('glassHeadFR') ? 0.17 : 0.05); car.hang('hood', 0.13); car.dent(at.set(-0.86, 0.8, front + 0.35), 0.62); car.dent(at.set(0.9, 0.75, back - 0.3), 0.45); car.lose(car.part('glassTailRR')); car.puncture(car.spec.wheels.length - 1); },
  // Nearly dead: the bonnet is up, a door is gone, the back bumper hangs, the glass is white.
  (car, front, back) => { car.hang('hood', 0.44); car.lose(car.part('doorFR')); car.hang('bumperR', car.has('glassHeadFR') ? -0.13 : -0.04); car.crack(car.part('glassWS'), 0.4, at.set(0.3, 1.4, front * 0.35)); car.lose(car.part('glassBL')); car.dent(at.set(0.2, 0.95, front + 0.1), 0.6); car.dent(at.set(-0.9, 0.85, 0.2), 0.5); car.dent(at.set(-0.92, 0.75, back - 0.25), 0.4); },
];
const done = new WeakMap<Car, number>();

export function hurt(car: Car): void {
  if (car.kind === 'glassBoat' || car.kind === 'dirtBike' || car.kind === 'golfCart') return;
  const now = Math.max(step(car.health), car.wrecked ? 0 : car.worn); let was = done.get(car) ?? 0;
  if (now < was) { car.mend(); was = 0; }
  for (; was < now; was++) MARKS[was](car, car.model.min.z, car.model.max.z);
  done.set(car, now);
}
