const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // The stable
  smell: say('dhruv', 'Is that… does the gym smell like a farm?'),
  inside: say('raghav', 'They’re keeping the whole cavalry in there. On the courts.'),
  idleStreet: say('aadin', 'Front doors, the arcade, the yard round the back. It’s a gym. Everybody gets in somehow.'),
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
  // The officers
  banner: say('raghav', 'That’s their banner. As long as it’s up, they come back.'),
  idleBanner: say('dhruv', 'It’s one rope at the bottom of the pole. That’s all that’s holding it.'),
  down: say('mohit', 'They’ve stopped. They’ve all just stopped.'),
  // The ridge
  up: say('aadin', 'Up to Holland. I want to see it from there.'),
  idleRidge: say('raghav', 'All the way up. Past the water tower.'),
};
