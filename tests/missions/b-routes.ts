// node --experimental-strip-types tests/missions/b-routes.ts [mission]: can a player walk each planned leg in the compiled city?
import { city, ground } from './b-places.ts';
import { route } from './b-path.ts';
import type { Mission } from '../../src/sim/mission.ts';
import { World } from '../../src/sim/world.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import type { Vec3 } from '../../src/shared/types.ts';

const legs: Record<number, string> = {
  6: 'start>front>lobby>stairFoot>stairHead>aisleNE>footNE>court start>dock>concourse>aisleSW>footSW>court start>passage>lockers>weights>court court>cellNW court>cellSW court>cellNE court>cellSE court>guardSouth court>guardNorth court>dock',
  7: 'start>yard>jackets start>lawn>northSteps>northBridge>tables>westLawn>courts start>southBridge>westLawn lawn>stage>eastSteps westLawn>westSteps>crib1 eastSteps>crib3>crib2>crib1 pontoon>westSteps',
  8: 'start>westDoor>lobby>lectern>pit>house lobby>gantryWest>catwalkWest>booth>catwalkEast>gantryEast catwalkWest>ringWest catwalkEast>ringEast northDoor>shop>dockWest>lectern dockEast>lectern lobby>dressingA>dressingB>studio eastDoor>gantryEast southDoor>studio',
  9: 'start>plantEast>roofB>banquet>conference>viewing banquet>counter roofB>hillDoor>hillStair counter>canopy>steps',
  10: 'start>yard>roofWest>roofMid>roofView>roofEast>alley>alleyMouth>street alley>wall1 saloon>saloonBack taproom>taproomBack streetEast>taproom pub>pubBack pub>bench alleyMouth>bench',
};
const only = Number(process.argv[2]);
for (const id of CAMPAIGN.slice(5, 10)) {
  const n = Number(id.slice(0, 2));
  if (only && n !== only) continue;
  const { areas, start, ladders } = await import('../../content/missions/' + id + '/places.ts') as { areas: Mission['areas']; start: Vec3; ladders?: Mission['ladders'] };
  const at = (k: string): Vec3 => (k === 'start' ? start : areas[k].center);
  const w = new World(city([start, ...Object.values(areas).map((a) => (a as { center: Vec3 }).center)], 60), ground(), ladders);
  for (const chain of legs[n].split(' ')) {
    const names = chain.split('>');
    for (let i = 1; i < names.length; i++) {
      const r = route(w, at(names[i - 1]), at(names[i]));
      console.log(id.slice(0, 2), r.reached ? 'ok  ' : 'STOP', names[i - 1], '>', names[i], Math.round(r.length) + ' m', r.reached ? '' : 'at ' + r.end.map((v) => v.toFixed(1)).join(','));
    }
  }
}
