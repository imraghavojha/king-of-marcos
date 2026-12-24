const say = (speaker: string, line: string) => ({ speaker, line });
// What somebody would really say, and mostly to somebody else. Nobody describes the hall.
export const lines = {
  // Outside
  names: say('dhruv', 'He can’t even read. He’s doing them by jersey number.'),
  many: say('aadin', 'How many is that? No, don’t count.'),
  back: say('mohit', 'There’s a tunnel from the pool. I had weights here Tuesdays.'),
  bread: say('raghav', 'Bread goes in there. So can we.'),
  shot: say('dhruv', 'Okay. So now they’re coming out here.'),
  idleOut: say('mohit', 'Any door. I don’t care which.'),
  // The pens
  first: say('neighbour', 'Over here! No, get him first, he’s got the keys!'),
  coach: say('neighbour', 'Those are my dogs. They took my dogs.'),
  nurse: say('neighbour', 'Who’s bleeding? Sit down. Sit.'),
  janitor: say('neighbour', 'I’ll lock the front. I’ve locked it nine thousand times.'),
  student: say('neighbour', 'Give me the mic. Give me the mic!'),
  idlePens: say('aadin', 'There’s still people in there.'),
  march: say('mohit', 'They’re leaving. All of them. Go, go.'),
  // Small things
  laces: say('neighbour', 'Under, then pull. No. Your other left.'),
  saint: say('neighbour', 'Are they gone? I’ve been sitting like this since half-time.'),
  father: say('neighbour', 'It’s her coat. She’ll say she isn’t cold. She’s cold.'),
  // The doors
  horn: say('dhruv', 'That’s them. They’re back for dinner.'),
  shut: say('neighbour', 'There’s no other way out. I’ve been here four days.'),
  plan: say('raghav', 'Then nobody gets in. Drop the scoreboard on that tunnel.'),
  up: say('mohit', 'Up! It’s closing, get up!'),
  brake: say('raghav', 'Easy. Let it down easy. That’s not me doing that.'),
  jump: say('dhruv', 'Get on it! Get on the board!'),
  runs: say('aadin', 'Hold on to something!'),
  idleUp: say('raghav', 'There’s a walkway over the court. Stairs are behind the top row.'),
  // In the dark
  dark: say('dhruv', 'Lights. They found the breakers.'),
  clock: say('neighbour', 'When that hits zero it’s the same horn. The same one that sends them home.'),
  listen: say('aadin', 'Shh. Left aisle.'),
  buzzer: say('raghav', 'Somebody could just go down there and lean on it.'),
  cover: say('neighbour', 'Okay. I’m going down there. Yell if they come.'),
  rows: say('neighbour', 'They fold out, too. Wait till they’re right in front.'),
  idleDark: say('mohit', 'Stay up here. Let them come to us.'),
  // Out
  same: say('aadin', 'Same horn. Look at them. They’re just going.'),
  walk: say('raghav', 'Nobody run. Guns down. Walk.'),
  idleStar: say('neighbour', 'I’m not leaving till everybody’s out.'),
};
