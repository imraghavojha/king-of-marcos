# Gladiator

You are caught, and the army has a stadium. See [PLAN.md](PLAN.md) for the map, the rounds and the ways it can break.

- `places.ts`: the bowl in its own metres, the acts' ground, the seats, the cell doors.
- `crowd.ts`: seven blocks of spectators, what each of them likes, what they throw, how they turn.
- `evening.ts`: the rounds, the break-out, and everything that can happen out of order. It runs every tick in all four acts.
- `champion.ts`: round four. [CHAMPION.md](CHAMPION.md) is the design. Hits decide a phase, his health only shows how many are left.
- `riders.ts`: round two. A charge is a line that is fixed at the horn and marked with torches; carts, stakes and the fallen tower end it.
- `siege.ts`: makes the Guild's tower solid, upright and lying down, and lets blows against its wall count. `beforeEngines` in src/client/core/camera.ts uses the same box.
- `king.ts`: what happens to whoever reaches the box, and what he does about it later.
- `camp.ts`: the ring, everything around it, and what of it stops you.
- `moment.ts`: the tower and the mast. `src/client/stage/bowl/tower.ts` draws them.
- `lines.ts`: the herald and the few others who speak.

Memory lives in the saved counters. `fav/0` to `fav/6` is the crowd, `round` the fight, `broken` the tick the evening stopped being a show, `cause` why.

`tools/heavy.sh node --experimental-strip-types --no-warnings tests/missions/gladiator-runs.ts all` plays it with eleven kinds of player, `coop` with parties, `gladiator-moment.ts` plays only the tower. `sh tests/missions/gladiator-copy.sh` makes a frozen copy to film in; there seed 777 starts at the tower. `node tests/missions/gladiator-film.mjs driver` records one of them in the real client, silently.

**Fair.** `fair()` in evening.ts: after a blow from somebody out of sight nobody strikes for 2.5 s and nobody shoots for 4 s. After a heavy one 1.3 s. In the first rounds part of each blow is given back. Measured with tests that count hits from behind, not with a feeling: before, a fighter went down 15.6 times in ten minutes, now 5 to 6.

**Plate** has to take back everything a blow does, not only the health: `stun`, `flinch`, `panic` and `morale`. Any of the four stops him where he stands.

**Favour** is shown and never written on the screen. The prop `mood0` to `mood6` carries a block's posture in x and its favour in y, `love` the average of all. From that come the torches in the stand (`stage/bowl/love.ts`: a won block burns from top to bottom), who stands up, what is thrown, the drums, and the king: bored he eats with his side to them, above 24 he stands at the edge and looks down.

## Life

`life.ts`, after docs/LIFE.md. `src/client/stage/missions/04-life.ts` draws what is held and what stays, `tests/missions/life-04.test.ts` plays all of it. It runs beside `evening` in every act, reads the evening's counters and never writes one. Its own are `line/`, `falls/`, `wall/`, `dogs/`, `tame/`, `odds/`, `girth/`, `tape/`, `waltz/`, `count/`, `call/`, `cart/`. Nobody is spawned by the mission's setup: the people appear in the first tick of an evening that begins under the stand or in the ring, so the moments of the tower are, to the last digit, what they were. When the show breaks everybody goes home and nothing in there can be used any more, but the lamp and the blankets outside can.

What is left alone, as the owner of the mission asked: 5 to 10 put nothing inside the lists and nobody dies in there because of them, nothing solid stands in the passage (x 54 to 69, z 10 to 46), and in the act "The tower" all of it is silent. Only those who were already on their way home go on walking, and dogs and squires that had been borrowed for the last round are given back. The first four do reach into the ring: the line machine, the wagon with Walter's bag, two levies of round 1 and the dogs under the lids.

Measured before: 36 games without one encounter outside the arena, and somebody alone went down 8.7 times in ten minutes. So whoever looks around first is better prepared: 1, 2, 4, 6 and 8 each make one round easier, 3, 5 and 7 give something to heal or to fight with, 9 and 10 help on the way out. Nothing of it is needed. What it is worth to somebody alone has not been measured, because the players of the lab do not go looking for it.

| | Where, and why | What goes on | What one can do | What stays |
|---|---|---|---|---|
| 1 | The walk under the east stand, x 52.4, z −3 to 42. It is Thursday, so the line is painted for Saturday, as every Thursday. | A groundsman paints 45 m, kneels, looks along it with one eye, pushes the machine home and begins again. 114 s. | Walk through it wet: he looks at your shoes and does two metres again. Hold his string at the far end: in the first round he comes through the tunnel with it and stands at the fence, and in the second he pulls over the line machine under the horses. Shoot: he crouches, there is a blot, and he begins at the beginning. | The line. It leads to the way out. Shoes in it, if it was you. |
| 2 | The bay behind the north cell. The two weakest of the first round, waiting. | One strikes, one learns to fall, badly, then well, then with a prayer and an arm. 30 s. | Come in: one is a guard and the other is dead, until you go. Stay twelve seconds: they ask you to try. A finger on the chest: he does the long one, and in the first round two of the levy fall at the first touch. Shoot: soldiers, one after the other. | Straw. |
| 3 | The south bay, behind the planks. Somebody called Walter lived here for eleven nights. | A candle, a bed, a shirt with a number, and on the wall the ring in chalk, with a cross. | Rush by: the candle goes out and reading takes longer. Read it: the light under the wagon in the ring is brighter. What lies there is there for whoever has not read it too. Take the shirt: the families know the number and throw something early. Strike the wall: the plaster comes down. | The hollow under the wagon, or crumbs. |
| 4 | The north end. The Guild's dogs, before their work under the lids. | They are fed by name. For the smallest the bucket is empty, every evening, and its keeper halves his own bread. 46 s. | Run past: they bark, he points, they stop. Stand still for eight seconds: the smallest comes and sniffs. Empty the bucket for them: in the last round the first three that come out of a lid sit down beside you, or one, if it was only sniffing. Shoot: they are loose before he has got up. | An empty bucket. |
| 5 | By the barrels outside the lists. The Boar will bet on anything. | Two of them quarrel over a slate, point at the ring, count, write. 28 s. | Walk past: you are looked over like a horse. Put something on yourself, for the next round: not one fall in it, and the Boar likes you and puts something to heal beside the barrel. Down once, and they laugh. Shots in the ring are nothing to them, one at the barrels is. | The slate in the grass. |
| 6 | The saddle rack behind the south gate. Four girths have to hold tonight. | A groom sews, fetches water, sews. 40 s. | Come close: he looks up. Loosen one while he is at the water, or while somebody else stands beside him: the first rider falls on his way from the door to the gate. In front of his eyes: he ties it double. Shoot: he runs. | A strap on the ground. |
| 7 | By the wall on the way up. The home team's trainer has been told to do his work, so he does it. | He tapes a man of the household and a man of Orsola, and washes his hands. 50 s. | Stay nine seconds: you are asked to sit. Sit down: healed, and after each of the first three rounds he puts a bottle down outside the lists, by the gate to the cells. Shoot: he is under the table, and nobody is taped any more. | A sock. |
| 8 | The passage behind the cell, two metres wide. There is a ball at the new year. | Two squires learn to waltz, stop to count, bow. 36 s. | Come upon them: they look at a wall. Bow: it is a ball, and in the last round the first two squires stop outside the gate and salute, for 45 s or until they are struck. Shoot: three seconds in which nobody has seen anything, and then two spears. | Two helmets on the floor, until they have gone up. |
| 9 | Outside the east gate. He has counted people in and out for thirty-one seasons. | An old usher looks at his clicker, goes to the door, looks in, comes back. 26 s. | Go through: you are one. Put up his lamp: after the tower those who are still locked up and have nobody to follow come to it one by one. Shoot: he has to begin at nought. | The lamp. When seven are out the number is right. |
| 10 | In the dark under the wall, thirty metres on. Walter had got out. Then he counted, and went back in. | Nobody. A cart, blankets, a bottle, one blanket on the slope, a candle at the gap. | Look at it: a loose wire, and its lamps come on. A blanket for each of you. Drive it. Hit it: the horn goes and the old man loses count. | Two blankets, for those he went back for. |

Taken from others, as an idea, from memory, and never as a text or a picture: soldiers who go on with their own evening until they notice somebody (the guards of Thief and Hitman), a stranger whose small favour comes back an hour later (Red Dead Redemption 2), a room that tells who has lived in it (Gone Home).
