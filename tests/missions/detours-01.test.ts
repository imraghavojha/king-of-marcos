import { flatPhone, officeAmmo, yardBrick, areas } from '../../content/missions/01-quiet-hours/places.ts';
import { ROUND } from '../../content/missions/01-quiet-hours/guide.ts';
import { detours } from './detour.ts';

detours('01-quiet-hours', 'armed', [
  ['phone', [3578, -31.94, -373], flatPhone],
  ['ammo', areas.lounge.center, officeAmmo],
  ['brick', ROUND[3], yardBrick],
]);
