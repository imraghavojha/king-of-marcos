const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // The stable
  smell: say('dhruv', 'Is that… does the gym smell like a farm?'),
  inside: say('raghav', 'They’re keeping the whole cavalry in there. On the courts.'),
  idleStreet: say('aadin', 'Front doors, the arcade, the yard round the back. It’s a gym. Everybody gets in somehow.'),
  // Before anybody rides
  groom: say('groom', 'Not so loud. Please. They’ve been awake for two nights.'),
  groom2: say('groom', 'You want them gone? So do I. Take the four in the middle. The rest follow the grey.'),
  jobs: say('aadin', 'Okay. Saddles, somewhere. A way out that isn’t the front. And that man on the climbing wall has a horn.'),
  saddles1: say('dhruv', 'Four saddles. They’ve hung them on the treadmills.'),
  winch: say('mohit', 'They water them in the pool. There’s a ramp. Who puts a ramp in a pool?'),
  sunset: say('raghav', 'All that glass. You can see the sun go down from the water.'),
  hornGone: say('raghav', 'Got his horn. Nobody’s calling anybody now.'),
  uneasy: say('groom', 'Easy. Easy! They’ll go through the wall if you do that.'),
  // The courts
  many: say('mohit', 'That’s two hundred horses. On a maple floor.'),
  idea: say('raghav', 'Open a door. Then make a noise. Then don’t stand there.'),
  board: say('dhruv', 'That scoreboard’s got a horn. Shoot it.'),
  hush: say('aadin', 'Oh no.'),
  go: say('raghav', 'Get off the floor!'),
  idleCourts: say('mohit', 'They’re nervous already. One loud thing would do it.'),
  // The ride
  saddles: say('aadin', 'Those four have saddles on. Why do those four have saddles on?'),
  ride: say('raghav', 'I have never done this. Nobody’s ever done this. Go!'),
  pool: say('mohit', 'That’s the pool. That’s the POOL!'),
  free: say('dhruv', 'I’m alive. The horse is alive. Who’s got my hat?'),
  // The field
  line: say('dhruv', 'There’s a line of them. At the far end. They’re just… standing there.'),
  horn: say('aadin', 'Here they come. Here they come!'),
  loose: say('mohit', 'Look at that. Knights, chasing their own horses.'),
  horses: say('raghav', 'There’s a horse here that likes me. Or hates me. I’m getting on it.'),
  idleField: say('raghav', 'Across the field. Or round it. Not through the middle of them.'),
  // The captain
  captain: say('raghav', 'That’s not one of the others. He’s waiting till we look.'),
  shy: say('mohit', 'It’s not him, it’s the horse. She’s scared of noise. They’re all scared of noise.'),
  // The officers
  banner: say('raghav', 'That’s their banner. On the roof. As long as it’s up, they come back.'),
  idleBanner: say('dhruv', 'Up to the roof. It’s one rope at the bottom of the mast.'),
  down: say('mohit', 'They’ve stopped. They’ve all just stopped.'),
  // The ridge
  up: say('aadin', 'Up to Holland. I want to see it from there.'),
  idleRidge: say('raghav', 'All the way up. Past the water tower.'),
};
