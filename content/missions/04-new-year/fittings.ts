import type { Fitting, FittingState } from '../../../src/shared/fittings.ts';
import { DECK } from './camp.ts';
import { bowl, south, west, yaw } from './places.ts';

const active = (s: FittingState) => s.objective?.id !== 'complete';
export const switchBox = bowl(65, -8.4, 0.26);
export const rostrum = bowl(-42.7, 25.4, DECK);
// The mark is at the firing handle, behind the tank.
export const launcher = bowl(28.52, 31, 0.15);
export const sleds = [
  { at: bowl(15, 67, 0.15), yaw: yaw + 0.2 },
  { at: bowl(20.6, 71, 0.15), yaw: yaw - 0.3 },
];
export const fittings: Fitting[] = [
  { model: 'switchGear', at: switchBox, yaw: south,
    visible: s => active(s) && !!s.props?.some(p => p.id === 'breaker' && p.active) },
  { model: 'heraldDesk', at: rostrum, yaw: west, visible: s => {
    const salvo = s.told?.find(e => e.id === 'stadium/salvo');
    return active(s) && (!salvo || (s.time ?? s.tick ?? 0) - salvo.at < 180);
  } },
  { model: 'shirtCannon', at: launcher, yaw: west, visible: active },
  ...sleds.map((sled): Fitting => ({ model: 'tackleSled', ...sled, visible: active })),
];
