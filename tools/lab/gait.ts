import { gait } from '../../src/shared/gait.ts';

// The lab plays with the new way of moving (src/shared/gait.ts). LAB_GAIT=1 plays the old one, to compare. In tests: node --import ./tools/lab/gait.ts.
gait.on = process.env.LAB_GAIT !== '1';
