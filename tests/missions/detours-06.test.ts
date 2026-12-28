import { loosePhones, water } from '../../content/missions/06-home-court/life.ts';
import { areas, start } from '../../content/missions/06-home-court/places.ts';
import { detours } from './detour.ts';

detours('06-home-court', 'yard', [['bottle', start, water]]);
detours('06-home-court', 'keys', [
  ['phone', areas.lobby.center, loosePhones[0]],
  ['phone', areas.lobby.center, loosePhones[1]],
], 'phones');
