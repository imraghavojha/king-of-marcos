import type { WeaponId } from './types.ts';

/** An explicitly bare campaign start has no slots until the first pickup. */
export function startingWeapons(weapons: readonly WeaponId[] | undefined, campaign: boolean): readonly WeaponId[] {
  return weapons && (campaign || weapons.length) ? weapons : ['pistol', 'pumpShotgun', 'huntingRifle', 'knife'];
}

export type ReloadStep = { action: 'open' | 'insert' | 'chamber'; ticks: number };
export interface WeaponSpec {
  damage: number;
  /** Maximum effective range and start of linear damage loss, metres. */
  range: number;
  falloff: number;
  rpm: number;
  pellets: number;
  /** Hip cone and repeating [yaw, pitch] pattern in radians. */
  spread: number;
  recoil: readonly [number, number][];
  penetration: number;
  magazine: number;
  reload: ReloadStep[];
  perShell: boolean;
  noise: number;
  knockback: number;
}
function weapon(
  damage: number,
  range: number,
  rpm: number,
  spread: number,
  kick: number,
  penetration: number,
  magazine: number,
  reload: number,
  noise: number,
  knockback: number,
  pellets = 1,
  perShell = false,
): WeaponSpec {
  const open = Math.floor(reload * 0.28),
    close = Math.floor(reload * 0.21);
  return {
    damage,
    range,
    falloff: range * (pellets > 1 ? 0.25 : 0.45),
    rpm,
    spread,
    pellets,
    recoil: [
      [0, kick],
      [kick * 0.3, kick * 0.87],
      [-kick * 0.45, kick * 0.8],
      [kick * 0.19, kick * 0.95],
    ],
    penetration,
    magazine,
    perShell,
    noise,
    knockback,
    reload: reload
      ? [
          { action: 'open', ticks: open },
          { action: 'insert', ticks: reload - open - close },
          { action: 'chamber', ticks: close },
        ]
      : [],
  };
}
export const WEAPON_STATS: Record<WeaponId, WeaponSpec> = {
  //                 damage, range, rpm, cone, kick, pen, mag, reload ticks, noise, impulse
  knife: weapon(100, 2.05, 210, 0, 0, 0, 1, 0, 0, 4),
  pistol: weapon(58, 72, 330, 0.025, 0.017, 0.62, 15, 39, 65, 3),
  revolver: weapon(122, 105, 195, 0.021, 0.043, 1.4, 6, 66, 90, 6),
  pumpShotgun: weapon(36, 46, 78, 0.074, 0.065, 1.08, 7, 21, 98, 3.8, 10, true),
  doubleBarrel: weapon(46, 45, 300, 0.082, 0.082, 1.2, 2, 43, 105, 4, 13),
  autoShotgun: weapon(32, 45, 225, 0.068, 0.034, 1.03, 10, 61, 90, 3, 9),
  huntingRifle: weapon(176, 320, 65, 0.017, 0.047, 3.2, 5, 64, 125, 9),
  leverAction: weapon(128, 175, 124, 0.019, 0.038, 2.2, 9, 24, 100, 7, 1, true),
  carbine: weapon(68, 185, 720, 0.029, 0.011, 1.85, 30, 48, 100, 4),
  battleRifle: weapon(108, 255, 465, 0.026, 0.026, 2.75, 20, 58, 120, 6),
  fiftyCal: weapon(340, 480, 50, 0.032, 0.103, 8, 5, 90, 200, 19),
  beltFed: weapon(78, 225, 810, 0.045, 0.015, 2.3, 100, 138, 150, 5),
  grenadeLauncher: weapon(175, 110, 60, 0.022, 0.06, 0, 1, 40, 72, 14),
  grenade: weapon(165, 38, 54, 0.03, 0, 0, 3, 39, 5, 13),
  dynamite: weapon(300, 32, 38, 0.03, 0, 0, 2, 53, 5, 24),
  propane: weapon(240, 14, 30, 0.04, 0, 0, 1, 60, 7, 19),
  firework: weapon(85, 83, 180, 0.071, 0.02, 0, 6, 48, 90, 10),
  crossbow: weapon(131, 100, 48, 0.016, 0.011, 1.55, 1, 37, 7, 5),
  poleaxe: weapon(155, 2.65, 72, 0, 0, 2, 1, 0, 5, 10),
};
export function damageAt(w: WeaponSpec, metres: number) {
  if (metres > w.range) return 0;
  return w.damage * (1 - (Math.max(0, metres - w.falloff) / (w.range - w.falloff)) * (w.pellets > 1 ? 0.8 : 0.48));
}

/** Loose shells and bolts are carried in a pouch, independent of tube size. */
export function startingReserve(id: WeaponId) {
  switch (id) {
    case 'doubleBarrel':
    case 'crossbow':
      return 24;
    case 'grenadeLauncher':
      return 8;
    case 'propane':
      return 2;
    default:
      return WEAPON_STATS[id].magazine * 4;
  }
}
