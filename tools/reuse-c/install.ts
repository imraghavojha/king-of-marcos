import { experiment } from '../../src/sim/offers.ts';
import { hands } from './hand.ts';
Object.assign(experiment, hands(process.env.KOM_HAND ?? ''));
if (process.env.KOM_LENS) {
  const { lensExperiment } = await import('../../src/client/core/camera.ts');
  lensExperiment.solve = (await import('./lens.ts')).alternative;
  lensExperiment.mode = process.env.KOM_LENS;
}
