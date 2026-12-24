import { frozen } from '../quad-math/frozen.ts';

// The way north in mission 16 goes through the house, and its people come down the lane behind it.
await frozen('quad-derrick', 2309, {
  'm16/way0': [-324, -7.2, 30], 'm16/way1': [-324, -7.2, -6], 'm16/way2': [-299, -3.6, -16], 'm16/lane0': [-285, -4, -52], 'm16/lane1': [-330, -4, -50],
  'm16/fire': [-312, 5, 30], 'm16/railNorth': [-321.6, -6.9, 44.9],
});
