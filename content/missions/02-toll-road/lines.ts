import type { Action } from '../../../src/sim/mission.ts';

// People who have been wet for two days. `player` is whoever is closest.
const say = (speaker: string, line: string): Action => ({ speaker, line });
export const lines = {
  // The line
  look: say('player', 'That’s the whole bridge.'),
  behind: say('player', 'They’re behind us, too.'),
  hold: say('player', 'Hold on to something.'),
  over: say('player', 'Is everybody still in the truck?'),
  walked: say('player', 'I liked that truck.'),
  idleLine: say('player', 'We can’t sit here. Through them or down the bank.'),
  tires: say('player', 'That’s all four tires. Out. Back the way we came.'),
  // The strip
  horn: say('player', 'Somebody’s leaning on a horn. Under that sign.'),
  clerk: say('clerk', 'One wagon, no horses. Write it down.'),
  idleStrip: say('player', 'The burger place. There’s people in there.'),
  walt1: say('walt', 'You’re not with them. Oh, thank God, you’re not with them.'),
  walt2: say('walt', 'They took the cars, not the keys. But there’s a gate under the bridge.'),
  rosa: say('rosa', 'My sister runs the motel on the other side. She’s got the lights on.'),
  // The gate
  chain: say('player', 'That chain’s still on it. Get the truck over here.'),
  hooked: say('player', 'It’s on. Go. Go!'),
  waltDrives: say('walt', 'I got the wheel! Just keep them off me!'),
  wet: say('player', 'It’s roof beams. Shooting it isn’t going to do anything.'),
  falls: say('walt', 'Timber!'),
  idleGate: say('walt', 'You could pull it. Or go round and crank it from their side.'),
  // Bring them in
  follow: say('rosa', 'Stay in front of us. Please stay in front of us.'),
  late: say('walt', 'We got it open! Which way did you go?'),
  lost: say('rosa', 'Leave the car. Run, run!'),
  idleOut: say('player', 'The motel. Care Inn, on the left.'),
  // The motel
  count: say('rosa', 'Nine, ten. Eleven. That’s all of us.'),
  outside: say('player', 'There’s a guy in the parking lot. By himself.'),
  tray: say('steward', 'The Quartermaster asks if you have eaten.'),
} satisfies Record<string, Action>;
