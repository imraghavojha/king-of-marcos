import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = 'refs/shots/stage';
mkdirSync(out, { recursive: true });
const missions = {
  '01-quiet-hours': [
    [
      'door',
      { id: 'Help next door', at: ['neighbour', 1.7, -0.8, -1.7], to: ['neighbour', 0, 0.42], active: ['door'] },
    ],
    ['ladder', { id: 'Get downstairs', at: ['out'], to: ['ladder', 0, 2.4], active: ['unhook'] }],
    ['crossing', { id: 'Hold the courtyard', at: ['court'], to: ['clinic', 0, 1], hour: 7.24, seconds: 62 }],
  ],
  '02-toll-road': [
    ['van', { id: 'Find the ambulance', at: ['siren', -2], to: ['glass', 0, 1.1] }],
    ['tow', { id: 'Hook the tow line', at: ['cable', 1.4, -0.6, 1.5], to: ['cable'], active: ['winch'] }],
    ['cart', { id: 'Break the toll line', at: ['grille'], to: ['cart', 0, 0.95], active: ['tollCart'] }],
  ],
  '03-dine-in': [
    [
      'supper',
      {
        id: 'Stay for supper',
        at: ['booth'],
        to: ['table', 0.36, 0.34, 0.38],
        phase: 'supper',
        seconds: 8,
        active: ['bread'],
      },
    ],
    [
      'parcel',
      {
        id: 'Stay for supper',
        at: ['booth'],
        to: ['table', 0.36, 0.31, 0.38],
        phase: 'supper',
        seconds: 28,
        aim: true,
      },
    ],
    [
      'chain',
      {
        id: 'Bury him under supplies',
        at: ['prep'],
        to: ['chain', 0, 0.46],
        phase: 'rack',
        active: ['pullChain', 'shootLatch'],
      },
    ],
  ],
  '04-new-year': [
    ['breaker', { id: 'Restore power', at: ['relay'], to: ['breaker', 0, 1.2], active: ['breaker'] }],
    ['terms', { id: 'Enter the ring', at: ['dais', 0.5, 0, -3.3], to: ['dais', 0, 1.25], hour: 23.93 }],
    [
      'fuse',
      {
        id: 'Lure him over fireworks',
        at: ['fuse', -2.5, -1.14, 0.61],
        to: ['fuse'],
        phase: 'midnight',
        active: ['lightFuse', 'touchOff'],
        hour: 23.93,
      },
    ],
  ],
  '05-still-water': [
    ['pier', { id: 'Slip the mooring', at: ['slip'], to: ['landing'], pickups: [['crossbow', ['landing']]] }],
    ['spring', { id: 'Look through the glass', at: ['reflection'], to: ['reflection', -1.6, 0, 0.83], boat: true }],
    ['last', { id: 'Put out the lamp', at: ['lamp', -2, 0, 2], to: ['lamp', 0, 1.36], active: ['hood'] }],
  ],
  '06-home-court': [
    ['roll', { id: 'Watch the roll call', at: ['court'], to: ['scorer', 0, 0.96] }],
    [
      'pen',
      {
        id: 'Open the pens',
        at: ['gateNW', 1, 0, 1],
        to: ['gateNW', -1, 1.1],
        active: ['cell/NW', 'cell/SW', 'cell/NE', 'cell/SE'],
      },
    ],
    ['buzzer', { id: 'Hold down the buzzer', at: ['court'], to: ['scorer', 0, 0.87] }],
  ],
  '07-high-water': [
    ['crib', { id: 'Pull the middle pin', at: ['pontoon', 0, 0.23, 1.54], to: ['crib2', 0, 0.8], active: ['dam/2'] }],
    ['rescue', { id: 'Throw him a line', at: ['eastSteps', 1.21, 0, 2.58], to: ['eastSteps', 1.17, 0.8] }],
  ],
  '08-command-performance': [
    ['terms', { id: 'Rehearsal', at: ['lectern', 0.5, 0, 3.5], to: ['lectern', 0, 1.18], phase: 'terms', hour: 17.37 }],
    ['play', { id: 'Rehearsal', at: ['house'], to: ['lectern', 0, 1.03], phase: 'play', hour: 17.37 }],
  ],
  '09-top-down': [
    [
      'roof',
      {
        id: 'Rehearsal',
        at: ['roofA'],
        to: ['plantEast', 0, 1],
        props: [['exit/roof', ['plantEast', 0, 1.16]]],
        weather: 'overcast',
        hour: 14.1,
      },
    ],
    ['crossover', { id: 'Rehearsal', at: ['banquet'], to: ['conference', 0, 1], weather: 'overcast', hour: 14.1 }],
  ],
  '10-epiphany': [
    [
      'trial',
      {
        id: 'Rehearsal',
        at: ['witness', 4.3, 0, 1.5],
        to: ['bench', 0, 1],
        phase: 'trial',
        weather: 'lightSnow',
        hour: 14.1,
      },
    ],
    [
      'release',
      {
        id: 'Rehearsal',
        at: ['bench', 4, 0, 2.3],
        to: ['witness', 0, 1],
        phase: 'release',
        weather: 'lightSnow',
        hour: 14.1,
      },
    ],
  ],
  '11-last-mile': [
    ['fuel', { id: 'Load the fuel', at: ['loading', 1.3, 0, 2], to: ['loading', 0, 0.71] }],
    ['cooler', { id: 'Pack the cold box', at: ['cooler', 0.2, 0, 1.4], to: ['cooler', 0, 0.28] }],
  ],
  '12-quiet-floor': [
    ['pin', { id: 'Cut the bell rope', at: ['bell'], to: ['rope', 0, 0.45], active: ['silence'] }],
    [
      'cart',
      { id: 'Wheel the books south', at: ['railNorth', 0.4, 0, 2], to: ['railNorth', 0, 0.6], active: ['cart'] },
    ],
    ['folio', { id: 'Turn the page', at: ['page', 0.4, 0, 1.43], to: ['page', 0, 0.61] }],
  ],
  '13-bus-loop': [
    ['chairs', { id: 'Release the ballroom doors', at: ['ballroom', 0.51, 0, 2], to: ['ballroom', 0, 0.67] }],
    ['aisle', { id: 'Find the missing student', at: ['doors', 1, 0, 3], to: ['doors', 0, 1] }],
    ['bay', { id: 'Find the missing student', at: ['doors', 2.8, 0, -6.6], to: ['doors', -1.2, 1, -4.81] }],
  ],
  '14-office-hours': [
    ['sheet', { id: 'Collect the white sheet', at: ['westWall', 2, 0, 2], to: ['westWall', 0, 1], active: ['sheet'] }],
    ['flags', { id: 'Walk up the Quad', at: ['upper', 0.4, 0, 3], to: ['upper', 0, 1.8], hour: 17 }],
  ],
  '15-first-day': [
    [
      'rope',
      {
        id: 'Hold the rope',
        at: ['standard', -2, 0, 1],
        to: ['crown', 0, 1.2],
        phase: 'king/passage',
        active: ['rope/handhold'],
      },
    ],
    [
      'horse',
      {
        id: 'Hold the rope',
        at: ['crown', -2, 0, 1],
        to: ['crown', 2, 1.28, -0.3],
        phase: 'king/passage',
        progress: 0.83,
        active: ['rope/handhold'],
      },
    ],
    ['rack', { id: 'Pick up the papers', at: ['rack', 0.7, 0, 1.7], to: ['rack', 0, 0.48], hour: 9.46 }],
    ['seat', { id: 'Make room', at: ['seat201', -0.25, 0, -1.82], to: ['seat201', 0, 0.89], hour: 9.46 }],
    ['class', { id: 'complete', at: ['seat201', -0.25, 0, -1.82], to: ['seat201', 0, 0.89], hour: 9.46 }],
  ],
};
for (const [mission, list] of Object.entries(missions)) {
  const num = mission.slice(0, 2);
  if (process.argv.length > 2 && !process.argv.slice(2).includes(num)) continue;
  const path = out + '/' + num + '.json';
  writeFileSync(
    path,
    JSON.stringify(
      list.map(([name, beat], i) => ({
        out: out + '/' + num + '-' + name + '.png',
        eval: 'window.beat(' + JSON.stringify(beat) + ')',
        wait: i ? 1300 : 2400,
      })),
    ),
  );
  const result = spawnSync(
    process.execPath,
    [
      'tools/bench/shot.mjs',
      '--query',
      'play&mission=' + mission + '&tier=low&only=render,terrain,buildings,vehicles,stage',
      '--eval',
      'tests/stage/eye.js',
      '--shots',
      path,
      '--size',
      '1088x612',
    ],
    { stdio: 'inherit' },
  );
  if (result.status) process.exitCode = 1;
}
