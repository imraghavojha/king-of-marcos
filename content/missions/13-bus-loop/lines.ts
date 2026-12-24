const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // Rain
  horn: say('raghav', 'That’s a bus. Somebody’s actually driving a bus.'),
  looters: say('dhruv', 'He’s got a shopping cart. Of candles.'),
  idleRain: say('raghav', 'It’s behind the building. Through, under, I don’t care.'),
  // The queue
  driver1: say('driver', 'I’ve got room for eighteen and I count zero.'),
  // Nine from the ballroom, five from Jackson, four from the roof, in any order. The eighteenth is `full`.
  count: { 4: say('driver', 'Four.'), 5: say('driver', 'Five.'), 9: say('driver', 'Nine.'), 13: say('driver', 'Thirteen. Keep them coming.'), 14: say('driver', 'Fourteen. Keep them coming.') } as Record<number, { speaker: string; line: string }>,
  driver2: say('driver', 'Ballroom. Jackson, second floor. And some genius on the garage roof.'),
  found: {
    ballroom: say('student', 'Is it a real bus?'),
    jackson: say('student', 'We thought you were them.'),
    deck: say('student', 'I am not leaving the car. Okay. I’m leaving the car.'),
  },
  down: say('driver', 'Down! Everybody down!'),
  up: say('driver', 'And up. Same order. Who was behind you?'),
  tower: say('dhruv', 'What is that? What is that behind Jackson?'),
  alone: say('driver', 'They’re coming out by themselves. Cover them!'),
  idleQueue: say('driver', 'I can wait. That thing can’t.'),
  // The tower
  full: say('driver', 'Eighteen. That’s everybody. Now somebody get up there and get that thing out of my way!'),
  seat: say('driver', 'That’s my seat. The garage is that way.'),
  idleTower: say('driver', 'Top deck! It’s going to put that bridge down on the top deck!'),
  bridge: say('raghav', 'It’s aiming at us. That whole bridge is aiming at us.'),
  hook: { ...say('driver', 'There’s the eye. Get my cable on it and I’ll do the rest!'), must: true },
  winch: say('driver', 'Get him off that winch!'),
  ladders: { ...say('aadin', 'Ladders! On the left! Push them off!'), must: true },
  hooked: say('driver', 'Got it! Hold on. No. Don’t hold on. Run!'),
  quiet: say('dhruv', 'Tell me somebody saw that.'),
  // Out
  go: { ...say('driver', 'You drive. I’ll count.'), must: true },
  crew: say('driver', 'Not yet. You’re not all in.'),
  pedal: say('driver', 'The pedal on the right. It’s a bus, not a horse.'),
  late: say('driver', 'My sister’s got a van. She’ll get the others. Go!'),
  spare: say('driver', 'I’ve got the keys to another one. Don’t ask.'),
  route: say('driver', 'Tower Hall. Down Comanche, left on Woods.'),
};
