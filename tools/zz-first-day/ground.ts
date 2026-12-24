// Heights around the wall, for the pieces of the breach.
import { levelFor } from '../lab/level.ts';
import { Game } from '../../src/sim/index.ts';
const level = (await levelFor('16-first-day'))();
const g = new Game({ seed: 1, mission: level.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] } as never, level as never), w = g.world;
const xs = [-332, -330, -328, -326, -324, -322, -320.5, -319, -317, -315, -313, -311, -309, -307, -305, -303, -301, -299, -295, -290, -280, -270, -262];
console.log('z\\x  ' + xs.map((x) => String(x).padStart(6)).join(' '));
for (const z of [26, 30, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54]) console.log(String(z).padEnd(5) + xs.map((x) => { const y = w.groundHeight(x, z, -4.2); return (y.toFixed(2) + (w.blocked(x, y + 0.02, z, 0.3, 1.7) ? '#' : ' ')).padStart(7); }).join(''));
