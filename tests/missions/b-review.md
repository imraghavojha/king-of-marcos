# Missions 6 to 10, second pass

Judged from bot runs and from stills of full bot-played films in the real client. No person has played these missions, and nobody has judged the sound. Films are in `tests/missions/b-footage/`, which git ignores. Remake one with `node tests/missions/b-film.mjs <6-10> 1 3 -final`.

| Mission | Novice solo | Regular solo | Regular time | Regular downs | Skilled solo | Teams |
| --- | --- | --- | --- | --- | --- | --- |
| 06 Home Court | 8/8 | 14/16 | 6:49 | 1.1 | 8/8 | 24/24 before the last ammunition change, 4/4 regular after |
| 07 High Water | 8/8 | 8/8 | 6:26 | 0 | 7/8 | 23/24 |
| 08 Command Performance | 8/8 | 8/8 | 5:30 | 0.8 | 8/8 | 20/24 |
| 09 Top Down | 8/8 | 8/8 | 7:42 | 2.0 | 7/8 | 24/24 |
| 10 Epiphany | 7/8 | 8/8 | 7:06 | 1.1 | 8/8 | 24/24 |

Missions 6, 7 and 8 are under the seven-minute standard for the bot. `readyEarly` took out waiting that used to count.

## 06 Home Court

**Review.** The best idea is the building itself: a basketball arena turned prison, with a scoreboard to drop and a buzzer that turns an army round. The loading door opening on three hundred men is a real reversal, and walking everyone out of the front is a good ending. The middle is less inventive. Two holds on the same floor, one facing west and one east, are close relatives, and the arena is large enough to feel empty between waves.

**Fixed.** Freed prisoners never left their pens, so they now follow tested routes. Any lobby door leads into the lobby fight. The east hold moved clear of the fallen scoreboard. Mid-fight ammunition lands inside the holds. The safety net against walls is gone.

**Remains.** By the scorer's table, in the west hold and at the buzzer, a large block can fill the lower half of the view and hide the player. The two holds need a stronger difference. Two of sixteen regular runs still fail there.

## 07 High Water

**Review.** A mission with a clear physical goal: pull the pins, let the river go. The dam, the wave and the dry riverbed give it a shape no other mission has. After the wave it struggles to top itself, and the bandstand fight is competent rather than memorable. A regular player is never in real danger.

**Fixed.** The first pin has a hookman in place of the crossbowman. The bandstand is a new objective with a drum holding the cut-off men together. The ending is a quiet stand at the water with no marker.

**Remains.** Too gentle for regular players (no downs in eight runs) while novices go down 4.3 times. The closing view shows bodies and plaza as much as water, and the last hold faces a brick house.

## 08 Command Performance

**Review.** The strangest and most distinctive of the five. You watch a play about the massacre, then take the actors' places and perform it, weapons lowered, kneeling on your mark. The Herald's second act now has an idea: his spotlight hunts you, a weight falls where it settles, and you lead it onto the turntable. It is also the shortest, and the rule of that fight is taught by one near miss, which some players will not read.

**Fixed.** The theatre is no longer free: about one down a run. Second act rebuilt around turntable, spotlight and falling weights. Playing the part is new. The audience sits on the raked seats, and the balcony sees past the curtain.

**Remains.** Five and a half minutes, and its longest quiet stretch averages 65 seconds against a standard of 60. Four of twenty-four team runs stop in the boss fight, where the bots cannot find a way out of the trap holes. With real input a player climbs out in 0.6 seconds.

## 09 Top Down

**Review.** The strongest pace of the five. You fight down a tower that is coming down above you, and the last of it falls after you have turned to look. The descent changes often enough to stay tense. The interior is dark and smoky, and some floors are hard to tell apart.

**Fixed.** Shorter roof. No soft lock when the corner falls. A new stop at the sawn columns. The final fall waits until the player is clear, in full view. The workaround for debris through intact floors is gone.

**Remains.** The tower leaves no rubble pile of its own, so the stage adds mounds. Interior light needs a pass.

## 10 Epiphany

**Review.** Rooftops, shops, snow and a courthouse, ending with a list of names and the people on it walking out. It has the best ending of the five. The road there is busy, with many short objectives, and the breaches blur together by the third.

**Fixed.** Refitted to the finished Square. Breaches find walls by position, so a rebuild cannot break them. The awning no longer sets off fireworks. After the page, the player goes back in, opens the waiting room and counts everyone out.

**Remains.** Three breaches could be two. One novice run in eight fails.

## Requests

- Simulation: people walking to a goal stop at low furniture they can see over. Tested routes work around it here, but every mission with freed people will meet it.
- Vehicles: `assets/built/vehicles/parked.json` has no parked row within 75 m of the Square or Sewell Park, so neither mission uses parked cars yet.
- City: a rubble pile for JC Kellam after the collapse, and more interior light.

## Changed outside `content/missions/06..10` and `tests/missions/b-*`

- `src/client/stage/missions/06.ts`, `08.ts`, `09.ts`, `src/client/stage/venues.ts`, `src/client/stage/blocking.ts`
- `tools/city/heroes/theatre-center/show.mjs`: both spotlights aim at the prop `spot` while it is active
- `content/missions/SIGNALS.md`: sections 06 to 10
