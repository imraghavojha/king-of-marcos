import type { Fitting } from '../../../src/shared/fittings.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { areas } from './places.ts';

const stage: NonNullable<Fitting['visible']> = s => !!s.objective && s.objective.id !== 'page';
const facing = (a: Vec3, b: Vec3) => Math.atan2(a[0] - b[0], a[2] - b[2]);
const below = ([x, y, z]: Vec3, d: number): Vec3 => [x, y - d, z];
const yaw = facing(areas.lectern.center, areas.house.center);

// The mark stays at the loose end of the line. Put the iron on the
// other side of it, leaving the lip of the pit and the ramp open.
export function railFoot([x, y, z]: Vec3, key: string): Vec3 {
  if (key === 'rig/swing') return [x - 0.08, y, z - 0.56];
  const yaw = facing([x, y, z], areas.lectern.center);
  return [x + 0.54 * Math.sin(yaw), y, z + 0.54 * Math.cos(yaw)];
}

export const fittings: Fitting[] = [
  { model: 'breaker', at: areas.lever.center, yaw,
    visible: s => stage(s) && (!!s.props?.some(p => p.id === 'lever' && p.active) || !s.told?.some(e => e.id === 'trap/open')) },
  { model: 'lightDesk', at: below(areas.dimmer.center, 0.99), yaw,
    visible: s => stage(s) && !!s.props?.some(p => p.id === 'board' && p.active) },
  { model: 'lecternStand', at: areas.lectern.center, yaw, visible: stage },
  ...[below(areas.swingRope.center, 0.8), areas.weightRope.center, areas.bolt.center]
    .map((at, i) => railFoot(at, ['rig/swing', 'rig/weight', 'bolt'][i]))
    .map(at => ({ model: 'pinRail' as const, at, yaw: facing(at, areas.lectern.center), visible: stage })),
];
