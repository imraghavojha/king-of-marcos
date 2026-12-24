import type { Action } from '../../../src/sim/mission.ts';

// People who have been wet for two days. `player` is whoever is closest.
const say = (speaker: string, line: string): Action => ({ speaker, line });
export const lines = {
  // The line
  look: say('player', 'That’s the whole bridge.'),
  behind: say('player', 'They’re behind us, too.'),
  hold: say('player', 'Hold on to something.'),
  over: say('player', 'Is everybody still in the truck?'),
  walked: say('player', 'Okay. So we walk.'),
  idleLine: say('player', 'We can’t sit here. Through them or down the bank.'),
  tires: say('player', 'Spikes. All over the road. Turn around.'),
  volley: say('sergeant', 'Open! Loose! Close up!'),
  gap: say('player', 'They open up to shoot. That’s when we go.'),
  // The strip
  horn: say('player', 'Somebody’s leaning on a horn. Under that sign.'),
  clerk: say('clerk', 'One wagon, no horses. Write it down.'),
  idleStrip: say('player', 'The burger place. There’s people in there.'),
  walt1: say('walt', 'You’re not with them. Oh, thank God, you’re not with them.'),
  walt2: say('walt', 'They took the cars, not the keys. But there’s a gate under the bridge.'),
  rosa: say('rosa', 'My sister runs the motel on the other side. She’s got the lights on.'),
  load: say('walt', 'They sorted all of it. We got room for one.'),
  doors: say('walt', 'Shop doors. Wire them on the front.'),
  chest: say('rosa', 'That’s my insulin. That’s everybody’s everything.'),
  gas: say('walt', 'Propane. Okay. Nobody rear-end me.'),
  receipt: say('keeper', 'This one is for the paper. And this one is for the pen.'),
  drill: say('sergeant', 'You. Always you. Again!'),
  // The gate
  steam: say('walt', 'She’s boiling! Get the hood up, there’s a jug behind the seat!'),
  waltFixes: say('walt', 'Fine. I got it. I got it. Ow.'),
  hammers: say('player', 'You hear hammering?'),
  built: say('player', 'They built that in ten seconds.'),
  chain: say('player', 'That chain’s still on it. Get the truck over here.'),
  hooked: say('player', 'It’s on. Go. Go!'),
  waltDrives: say('walt', 'I got the wheel! Just keep them off me!'),
  falls: say('walt', 'Timber!'),
  idleGate: say('walt', 'You could pull it. Or go round and crank it from their side.'),
  // Bring them in
  follow: say('rosa', 'Stay in front of us. Please stay in front of us.'),
  late: say('walt', 'We got it open! Which way did you go?'),
  lost: say('rosa', 'Leave the car. Run, run!'),
  // The deck
  ramp: say('walt', 'They’re coming down the new ramp. They’ll be at the motel before us.'),
  keys: say('rosa', 'That’s my sister’s truck by the ramp. Keys are under the mat.'),
  idleRamp: say('player', 'Put a truck across it. Nobody gets down here.'),
  behindYou: say('walt', 'Heads up! Truck! Truck!'),
  part: say('sergeant', 'Not on the new part! Off! Get off it!'),
  moves: say('player', 'Did you feel that?'),
  still: say('player', 'Nobody move. Nobody breathe.'),
  window: say('walt', 'Back window! Get out the back!'),
  climb: say('teo', 'Come on, come on. Look at me, not down.'),
  liked: say('player', 'I liked that truck.'),
  gone: say('sergeant', 'Leave them! The road’s gone! Back to the bridge!'),
  stand: say('walt', 'Well. They’re not using that exit.'),
  // The motel
  count: say('rosa', 'Nine, ten. Eleven. That’s all of us.'),
  outside: say('player', 'There’s a guy in the parking lot. By himself.'),
  tray: say('steward', 'The Quartermaster asks if you have eaten.'),
} satisfies Record<string, Action>;
