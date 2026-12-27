import type { Fitting } from '../../../src/shared/fittings.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { WRECK } from './flyover.ts';

// The mark is where hands meet the crank, on the south end of the axle.
export const winch: Vec3 = [2554.6, -31.2, -412.08];
export const fittings: Fitting[] = [
  { model: 'gateWindlass', at: winch, yaw: 1.57, size: 1.15,
    visible: s => !!s.props?.some(p => p.id === 'windlass' && p.active) && !s.told?.some(e => e.id === 'gate/falls') },
  { model: 'deckWreck', at: WRECK, yaw: 1.2,
    visible: s => !s.objective || s.objective.id === 'motel' || !!s.told?.some(e => e.id === 'deck/boom') },
];
