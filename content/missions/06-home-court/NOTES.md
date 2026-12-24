# 6 · Home Court, as it is

Five acts, one building. The acts are in `index.ts`, what the eight people do in `people.ts`, the army in `army.ts`, the bridge, the board and the stands in `board.ts`, the big moment in `fall.ts`, all distances in `places.ts` (hall metres: x from the west stand to the east stand, z south, 0 is the court).

| Act | Goal | Ends when |
|---|---|---|
| doors | Get inside | somebody is in the hall |
| pens | Open four pens | all four are open |
| board | Drop the scoreboard | the big moment is over. The door holds 75 s, then they trickle in; the way up stays open for ever |
| dark | Hold until zero | the clock is at zero (80 s), or somebody has leaned on the buzzer for 11 s, or the student has for 12 s |
| star | Everybody to the star | everybody stands there, or one does and 25 s have gone |

**What is only here.** The building fights for whoever knows it: a board of four tons, stands that shut and can be let out again into whoever stands in front, a breaker that blinds for five seconds, a buzzer that is the army's own order to go home. The people one frees help from the first second, and nobody has to carry them: coach (dogs), nurse (a bag every 40 s by the bench), janitor (the front door stays locked for the first 45 s of the dark, the breaker is ready again in 14 s and not 26), student (the microphone, and later the buzzer).

**Whom first.** Every pen is answered from another side, and who is out already changes it. Coach before janitor: the dogs go home. Janitor before student: the front door is locked. Nurse: shields from the weight room, but a bag for the rest of the mission. Student: everybody of theirs stands still for four seconds.

**The opponent.** Outside a camp of two hundred round its fires, with a man in twenty five who carries something. In the hall the jailers at their table and two on the towers. Then the siege: a ram, eighty men through one tunnel, and at the end groups of three to five, each through another door, with torches. In the dark one listens for the door.

**The reversal.** They came in to get people out. The crowd comes home, there is no other house, and the prison is the fortress. The second one is small: the horn that ends every game here is the one that sends them home.

**Ways that work.** In by the front, the loading dock, the north gate, or the pool and the weight room, with or without a shot. A shot empties half the table and brings the yard round the house. To the bridge by either stand. In the dark: wait, or keep the court clear so that the student can go down, or lean on it, or let the stands out when they are close. In the middle of any act one can walk out and come back, nobody ends anything by it. Whoever lies on one spot for forty seconds more than sixty metres from the hall is put back at the star: there are ditches out there.

**With two, three, four.** Other doors at the same time and other men (climbers and penitents from two on, crossbows behind a shield from three, a hook from four), three more men round the house for each of them after a shot, two more at each pen. Never more health, nothing needs two hands at once. What falls to them by itself: one at the breaker, one at the motor of the stands, one who listens, one near the table.

## The big moment
The bridge under the roof, 11 m over the court. They let the board down, the brake slips, the bridge tips towards it and they are on the board. A cable goes, and the hall fills under them: the loading door has given, and eighty men run in below. It drops to the height of a man, swings on one cable through those who stand there, runs along its truss and goes into the west stand, across the tunnel. They are thrown onto the lower rows, and the lower rows shut. Up. Then it is quiet, and the board lies in the only door that counted. Six steps, about 50 s: brake, snaps, drops, runs, shuts, quiet.

- Whoever is not there after 7 s is brought. Whoever stands at an outer end of the bridge slides in: both ends tip.
- What matters is always under or in front of them, and big. Lost players come back after 2 s with others, after 6 s alone.
- Rails over the head on the bridge and on the board. A player who backs away from what is under him would climb out otherwise.
- It is a piece on a timetable, not physics. So everybody sees the same, and a save in the middle of the swing is the same swing.

## What I studied, and what was taken
- **Uncharted 4, the clock tower.** The machinery is walked on while it works, it breaks one part at a time, and the fall goes through the place one has just climbed ([GamingBolt](https://gamingbolt.com/15-most-memorable-moments-and-sequences-from-uncharted-4/4), [WhatCulture](https://whatculture.com/gaming/uncharted-4-20-amazing-moments?page=3), [Reverse Shot](https://reverseshot.org/features/2228/uncharted)). Taken: one part at a time, and one sees from above where it will end. I found no source with seconds. Ours come from what the seven players in the lab could follow.
- **Metal Gear Solid V, Ground Zeroes.** A small camp, seen whole before one goes in, with the way in and the order left to the player ([Game Developer, prospect and refuge](https://gamedeveloper.com/design/prospect-and-refuge), [Slant](https://www.slantmagazine.com/games/metal-gear-solid-v-ground-zeroes), [Digital Trends](https://digitaltrends.com/game-reviews/metal-gear-solid-v-ground-zeroes-review)). Taken: four ways in, and people who help as soon as they are out.
- **Left 4 Dead, the hospital lift.** The players start it themselves, by a thing in the level, and it ends by a thing in the level, not by a count of dead ([Valve Developer wiki, panic events](https://developer.valvesoftware.com/wiki/L4D_Level_Design/Panic_Events), [mapping notes](https://developer.valvesoftware.com/wiki/L4D_Mapping_Notes)). Taken: both. The door one looks at, then the one beside it.
- **Aliens, the tracker.** Fear of what is counted and not seen ([Space.com](https://www.space.com/entertainment/space-movies-shows/aliens-at-40-here-are-26-reasons-why-james-camerons-sequel-is-still-the-greatest-sci-fi-action-movie-of-all-time/amp/), [JoBlo](https://www.joblo.com/aliens-marines-massacre/), [Fangoria](https://www.fangoria.com/?p=117387)). Taken: a number that goes down is the only light, and doors are heard before anybody is seen.
- **Kingdom of Heaven, the surrender; Uncharted 2, the museum; the prison light.** As remembered, without a source.

## Differences from PLAN.md
- The board cannot be dropped in the first act. It is the big moment, and a player who used it up alone would take it from the others.
- No roof hatch, no hot water: the hall that stands there has neither. In their place a fourth door, in the north.
- The door can hold for ever as far as the mission is concerned. It does not break the act, it only brings men until somebody goes up.
- The student in the dark is new. It is the way to be faster than the clock without leaving one's place.
- Nobody sits in the free-throw circle in the film. The pens stand on both sides of it, so the camera sits there and they sit behind the bars.

## What to look out for
- The hall has slits of five centimetres beside both aisles, hollow ground under the east half and open landings. `board.ts` closes them (`strips`, `joint`, `foundation`, `galleries`). If the building is made anew, run `home-court.test.ts` first.
- The shutters at the ends of the bridge wait until nobody stands under them: one that comes down on a player pushes him out over the rail.
- `solid.ts`, `walkers.ts`, `nerve.ts` and `host.ts` are used by nearly every other mission.

## Not known
Bots show that it works, that nobody can miss the moment and that every way comes to an end. They do not show whether the drop feels like one, whether 80 s of dark are tense or long, whether anybody understands without being told that the order of the pens matters, or whether the shut stands are read as a danger or as a push from nowhere.
