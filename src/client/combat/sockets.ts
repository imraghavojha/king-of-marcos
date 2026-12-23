import type { Vec3, WeaponId } from '../../shared/types.ts';
import dimensions from './sockets.json' with { type: 'json' };

export interface WeaponSockets {
  right: Vec3;
  left: Vec3 | null;
  muzzle: Vec3;
  port: Vec3;
  magazine: Vec3;
  sight: Vec3;
}

function sockets(id: WeaponId): WeaponSockets {
  const [length, bore, support, height] = dimensions[id];
  const handgun = id === 'pistol' || id === 'revolver';
  const scoped = id === 'fiftyCal' || id === 'huntingRifle' || id === 'battleRifle';
  return {
    right: [0, 0, 0],
    left: support ? [handgun ? -.022 : 0, height, -support] : null,
    muzzle: [0, bore, -length],
    port: [handgun ? .016 : .028, bore, handgun ? -.048 : -.082],
    magazine: [0, -.052, handgun ? 0 : -.13],
    sight: [0, bore + (scoped ? .068 : handgun ? .017 : .038), handgun ? .026 : .045],
  };
}

export const SOCKETS = Object.fromEntries((Object.keys(dimensions) as WeaponId[]).map(id => [id, sockets(id)])) as Record<WeaponId, WeaponSockets>;
