import { gait } from '../../src/shared/gait.ts';
import { played } from './tower.ts';

// Walk 1.6, jog 3.5, sprint 6 (src/shared/gait.ts): nothing here may need the old 7.65. In a file of its own, because the switch is one for the
// whole program.
gait.on = true;
played(1, 2);
