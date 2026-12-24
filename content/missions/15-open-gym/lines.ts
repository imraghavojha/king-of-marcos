const say = (speaker: string, line: string) => ({ speaker, line });
/** Every sentence of this mission, in the order in which its moment comes. When it is said: words.ts, and the beats that call it. */
export const lines = {
  // The stable
  smell: say('dhruv', 'Is that… does the gym smell like a farm?'),
  idleStreet: say('aadin', 'Front doors, the arcade, the yard round the back. It’s a gym. Everybody gets in somehow.'),
  many: say('mohit', 'That’s every horse they have. On a maple floor.'),
  // Before anybody rides
  jobs: say('aadin', 'Okay. Saddles, somewhere. And that man on the climbing wall has a horn.'),
  groom: say('groom', 'Not so loud. Please. They’ve been awake for two nights.'),
  groom2: say('groom', 'You want them gone? So do I. Take the four in the middle. The rest follow the grey.'),
  saddles1: say('dhruv', 'Four saddles. They’ve hung them on the treadmills.'),
  hornGone: say('raghav', 'Got his horn. Nobody’s calling anybody now.'),
  stillSaddles: say('aadin', 'Still the saddles. In the weight room.'),
  stillHorn: say('aadin', 'Still that horn. On the climbing wall.'),
  winch: say('mohit', 'They water them in the pool. There’s a ramp. Who puts a ramp in a pool?'),
  sunset: say('raghav', 'All that glass. You can see the sun go down from the water.'),
  uneasy: say('groom', 'Easy. Easy! They’ll go through the wall if you do that.'),
  // The courts
  idea: say('raghav', 'Open a door. Then make a noise. Then don’t stand there.'),
  board: say('dhruv', 'There’s the fire alarm. And that scoreboard’s got a horn.'),
  idleCourts: say('mohit', 'They’re nervous already. One loud thing would do it.'),
  hush: say('aadin', 'Oh no.'),
  go: say('raghav', 'Get off the floor!'),
  // The ride
  saddles: say('aadin', 'Those four have saddles on. Why do those four have saddles on?'),
  ours: say('aadin', 'They’ve left us four. With our saddles on.'),
  ride: say('raghav', 'I have never done this. Nobody’s ever done this. Go!'),
  pool: say('mohit', 'That’s the pool. That’s the POOL!'),
  free: say('dhruv', 'I’m alive. The horse is alive. Who’s got my hat?'),
  // The field
  loose: say('mohit', 'Look at that. Knights, chasing their own horses.'),
  line: say('dhruv', 'There’s a line of them. At the far end. They’re just… standing there.'),
  horn: say('aadin', 'Here they come. Here they come!'),
  horses: say('raghav', 'There’s a horse here that likes me. Or hates me. I’m getting on it.'),
  idleField: say('raghav', 'Across the field. Or round it. Not through the middle of them.'),
  // The captain
  captain: say('raghav', 'That’s not one of the others. He’s waiting till we look.'),
  shy: say('mohit', 'It’s not him, it’s the horse. She’s scared of noise.'),
  throwIt: say('mohit', 'Throw something. A bottle, right at her feet.'),
  thrown: say('raghav', 'He’s off! Get to his horse before he whistles!'),
  beaten: say('dhruv', 'He’s kneeling. Is that… are we good?'),
  leaves: say('raghav', 'He’s leaving. He’s had enough of us.'),
  // The officers
  home: say('mohit', 'Look at them run. All the same way. That’s where they live, isn’t it?'),
  banner: say('raghav', 'That’s their banner. On the roof. As long as it’s up, they come back.'),
  door: say('raghav', 'They rode a horse in through the door. The door’s just open. Go!'),
  back: say('dhruv', 'Somebody’s propped the back door open with a keg.'),
  stairs: say('raghav', 'Stairs. Straight ahead, at the back.'),
  stairsBack: say('raghav', 'Stairs. On the right, all the way up.'),
  quiet: say('aadin', 'Listen. Forks. They’re having dinner. They don’t know we’re in here.'),
  bell: say('mohit', 'That’s not for dinner.'),
  silent: say('dhruv', 'He’s looking for the hammer. I’ve got his hammer.'),
  casks: say('dhruv', 'They’re rolling barrels down the stairwell! Stay on the wall side!'),
  plan: say('aadin', 'It’s the whole hall on paper. The bell goes, and all of them run to the one staircase that’s loud.'),
  pans: say('mohit', 'Pots and pans. On a string. Slowly.'),
  dark: say('raghav', 'Lights are out. Now somebody has to come down here and find the switch.'),
  crash: say('mohit', 'There goes their staircase. And there they all go to look at it.'),
  bag: say('aadin', 'They’re not coming in after us. They’re just… guarding the doors.'),
  mast: say('dhruv', 'It’s one rope. At the bottom of the mast.'),
  idleDoor: say('dhruv', 'Blanco. Front door’s open. The rope’s on the roof, and the stairs are inside.'),
  idleHall: say('raghav', 'Two staircases. They can’t sit on both of them.'),
  down: say('mohit', 'They’ve stopped. They’ve all just stopped.'),
  // The ridge
  up: say('aadin', 'Up to Holland. I want to see it from there.'),
  idleRidge: say('raghav', 'All the way up. Past the water tower.'),
};
export type LineId = keyof typeof lines;
