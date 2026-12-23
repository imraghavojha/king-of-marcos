const say = (speaker: string, line: string) => ({ speaker, line });
export const lines = {
  // Rain
  horn: say('raghav', 'That’s a bus. Somebody’s actually driving a bus.'),
  looters: say('dhruv', 'He’s got a shopping cart. Of candles.'),
  idleRain: say('raghav', 'It’s behind the building. Through, under, I don’t care.'),
  // The queue
  driver1: say('driver', 'I’ve got room for eighteen and I count zero.'),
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
  full: say('driver', 'Eighteen. That’s everybody. And that’s our way out.'),
  hook: say('driver', 'There’s a tow cable by my front wheel. Hang it on something it needs!'),
  hooked: say('driver', 'Hold on to something!'),
  wet: say('mohit', 'It’s soaked. We’re just putting holes in it.'),
  bridge: say('aadin', 'They’re coming across on the top deck!'),
  idleTower: say('driver', 'Hook, leg, gas. In that order.'),
  // Out
  go: say('driver', 'Sit down, hold on, don’t look left.'),
  late: say('driver', 'My sister’s got a van. She’ll get the others. Go!'),
  spare: say('driver', 'I’ve got the keys to another one. Don’t ask.'),
  idleOut: say('driver', 'Tower Hall. Down Comanche, left on Woods.'),
  // Counted
  last: say('driver', 'Fifteen. Sixteen. Seventeen.'),
  one: say('student', 'He’s asleep. In the back.'),
};
