# 6 · Home Court, as it is

Twelve acts, one building. The acts are in `index.ts`, the way in with their own horn in `horn.ts`, the keys in `keys.ts`, the dog in `scent.ts`, the hold before the fall in `siege.ts`, the way out with the eight in `lead.ts` and `missing.ts`, what one prepares in `ready.ts`, the roof in `roof.ts` and `ladder.ts`, what the eight people do in `people.ts`, the army in `army.ts`, the bridge, the board and the stands in `board.ts`, the big moment in `fall.ts`, all distances in `places.ts` (hall metres: x from the west stand to the east stand, z south, 0 is the court).

| Act | Goal | Ends when |
|---|---|---|
| yard | Blow their horn | the horn is blown, by us or by him, and the way is free; or somebody already stands in the hall. With two or more the second horn is blown by itself after 25 s |
| doors | Get inside | somebody stands on the floor of the hall |
| keys | Get his keys | somebody has the ring: off his belt while he kneels over his shoe, or off the floor. Behind his back as well. Woken, he throws it down after 14 s |
| pens | Open four pens | all four are open |
| out | Lead them out | the bar is off the last door, and the army stands behind it |
| missing | Find the student, Bring the student back | she is back through the south gate (by herself: 110 s if nobody has found her, 70 s after she has her inhaler) |
| ready | Barricade the hall | 6 s after the last of the four things; or somebody who has done at least one goes up on the bridge; or 62 s for whoever does nothing, 13 s later for each thing done |
| board | Drop the scoreboard | the big moment is over. Before it three groups by three ways (`siege.ts`); the way up stays open for ever |
| dark | Hold out until zero | the clock is at zero (80 s), or somebody has leaned on the buzzer for 6 s, or the student has for 12 s |
| zero | Press the buzzer | the button has clicked |
| roof | Up to the horn | the cable is spliced (1.8 s) |
| star | Everybody to the star | everybody stands there, or one does and 25 s have gone |

**What is only here.** The building fights for whoever knows it: a board of four tons, stands that shut and can be let out again into whoever stands in front, a breaker that blinds for five seconds, a buzzer that is the army's own order to go home. The people one frees help from the first second, and nobody has to carry them: coach (dogs), nurse (a bag every 40 s by the bench), janitor (the front door stays locked for the first 45 s of the dark, the breaker is ready again in 14 s and not 26. By then all eight are free, so this is so in every game), student (the microphone, and later the buzzer).

**Whom first.** Every pen is answered from another side and by another idea, with the plans of `src/sim/groups`, and who is out already changes it. Coach (NW): penitents out of the tunnel in a cloud of their own smoke. Nurse (SW): a shield wall with a crossbow from the weight room, but a bag for the rest of the mission. Janitor (NE): the kennel, and if the coach is out, the dogs go home. Student (SE): the forecourt in step behind a drum, and if the janitor is out, the front door is locked and nobody comes. Student: everybody of theirs stands still for four seconds.

**The opponent.** Outside a camp of two hundred round its fires, with a man in twenty five who carries something. In the hall the jailers at their table and two on the towers. Then the siege: a ram, eighty men through one tunnel, and at the end groups of three to five, each through another door, with torches, one of them with a drum over the court. In the dark one listens for the door, and then for the end of the stand they come up at.

**The reversal.** They came in to get people out. The crowd comes home, there is no other house, and the prison is the fortress. The second one is small: the horn that ends every game here is the one that sends them home.

**Ways that work.** One begins in the yard behind the pool, at the back of the house: the forecourt has a glass front, and from there nobody had a fair way round. In by the pool and the weight room, the loading dock, the north gate or the front, with or without a shot. A shot empties half the table and brings the yard round the house. To the bridge by either stand. In the dark: wait, or keep the court clear so that the student can go down, or lean on it, or let the stands out when they are close. In the middle of any act one can walk out and come back, nobody ends anything by it. Whoever lies on one spot for forty seconds more than sixty metres from the hall is put back where the mission began: there are ditches out there.

**With two, three, four.** Other doors at the same time and other men (climbers and penitents from two on, a shield wall with a crossbow from three, hookmen from four), three more men round the house for each of them after a shot, two more at each pen. Never more health, nothing needs two hands at once. What falls to them by itself: one at the breaker, one at the motor of the stands, one who listens, one near the table.

## The new parts, and why these
The old version was one fight on foot from beginning to end. What was good stays the heart of it: the pens, the board, the dark. Nothing new is another wave.

- **The keys** (`keys`). The man with the laces was a small thing one walked past. Now the ring is on his belt. Wait until he kneels at the bars and take it, and nobody in the hall has noticed that you are there. Wake him, and he has to be caught, or he gets tired of it.
- **The way out** (`out`). All eight, in two runs: across the lane, then through the pool. One goes ahead, looks which way the lantern walks, and waves; if he only stands there, they come by themselves after 4 s. It was four waves of four, and after the second one had to go back the way he had just come, which nobody understood. The plan is good, and it is the wrong one: behind the last door the whole army is coming home by that road. There is a dog (`scent.ts`). It stands at the end of the lane from the beginning, on a rope with a man, and one can see it. When they run past it lifts its head, and when the last of them is in the pool it puts its nose down (`scent/hears`), stands 2 s, walks to the end of the lane, sniffs 1.8 s, and runs. Whoever only stands about in the hall is found there after 45 s.
  - Ways: shut the two leaves of the pool behind the last of them (it scratches 4 s and goes round by the weights, 8 s and more won). Bread from their table, thrown (it eats 14 s, forgets and goes home, even when it had somebody already). Quick and quiet: when all of them lie before 2.5 s are over, nobody comes. Or a shot: then three come at once from behind and two more 9 s later from the other side. Who they are changes with two, three and four players.
  - The door never shuts on those who are still running for it, and opens by itself when the last door does: they have to come back that way.
  - `out` has `quiet: 'no waves'`. The dog is the pressure, not the director.
- **The one who is missing** (`missing`). *Not in the brief.* Seven come back. The student cannot run without what is in locker twenty-two, and has gone back for it. It is the same changing room, only that they are now looking through it and the corridor belongs to them, so one leads her round by the weights. Why her: her father sits outside with her coat, she has the microphone, and in the dark she goes down to the table by herself. After this one knows whom one is afraid for.
- **The hold before the fall** (`board`, `siege.ts`). Up to the brake it is half a minute of way, and they have three ways in and try them one after the other, each where he is just then. The ram has split a plank and four push through under the beams while he crosses the court (3 s). Hooks on the rail and ropes while he is on the steps (10 s). Then those who found the door he came in by himself (17 s). Each is heard 2.5 s before anybody is in. Whoever has barred the weight room and the north gate gets all of them through the one plank. Ways: fight on the floor first, or run: whoever does not stop is up there in 70 s without a shot. After the three they come when the last ones are nearly beaten, and for a minute not while somebody is near the steps. With the brake it ends, and the court belongs to the crowd in `army.ts`.
- **What you prepare** (`ready`). Weights across the south gate, a chain round the north one, wax in front of the west stand, sixty basketballs in a cage. Each comes back exactly once, on the bridge or in the dark. And then six seconds in which there is nothing more to do but listen to the ram.
- **Zero, and nobody goes home** (`zero`). *Not in the brief.* The clock says 0:00, all of them stop and look up, and there is no horn. More come in with torches, look at the clock, and stop too. The button is on the table between them. Whoever walks is one of them. Run, and the first of them turns his head; run on, and they have understood. And the button clicks.
- **The roof** (`roof`). One of them has understood what sends the others home, and has cut the cable. Up the ladder over the bridge, and there is the whole town, the whole camp round its fires, and one man with a sword. No waves, one duel, and then two seconds with tape and teeth. Down by the rope of the banner, or back by the stairs.

**It is always the same place, and each time another one:** the hall as a prison, as a house one leaves, as a fortress, as a dark room with a clock, as a room full of men who wait, and from above.

**The curve.** Quiet in, one fight at the pens, quiet and full of fear on the way out, somebody one is afraid for, work, the big moment, the dark, a room in which nobody may run, the wind up there, and home. The big moment has 66 s of work and waiting before it and seven seconds of dark with nothing in it after it.

| Straight through | before | now |
|---|---|---|
| minutes (seeds 1, 2, 3) | 5:25, 5:10 (14:43 on the Mac, with help) | 8:58 to 10:19, mean 9:36, with seeds 1 to 6, here; not measured on the Mac yet |
| acts | 5 | 12 |
| kinds of play | fighting, holding | sneaking and stealing, fighting, leading people, rescue, preparing, the big moment, holding, pretending, climbing, a duel |
| longest of one kind | the fight on foot, nearly all of it | preparing, up to 1:44 |
| longest nothing | 11 s, 0 s | 9 s |

## The big moment
The bridge under the roof, 11 m over the court. They let the board down, the brake slips, the bridge tips towards it and they are on the board. A cable goes and one corner drops, and the hall fills under them: the loading door has given, eighty men run in below, spread out, stop one after another and look up. The next cable goes. The board tips over to the west like a door, what lies on it slides past them and over the rim, its rail tears off, and they slide after it and hang from the rim by their hands over the crowd. The bridge comes down beside them. Then what is left lets go: 3.75 m free fall, and a jerk that throws it nearly level. They pull themselves up, it swings out to the west and back, and before it runs everybody takes hold of the rail in the east. It goes into the west stand, across the tunnel: rows of seats fly, its housing tears open, its lamps burst, it is thrown up by the rows and ends askew, and then the dust goes up to the roof. They are thrown onto the lower rows, and the lower rows shut. Up, and one look back.

Nine steps, about 36 s: brake, snaps, tears, drops, swings, runs, hits, shuts, quiet. All times are `T` in `board.ts`.

- **Hands that hold.** The west rim has `up`, `holds` and `apart`: nobody lets go, everybody comes up after the jerk and not before, and each of the four has a place of his own. The rail is a climbing line with speed 0. Whoever does not slide over the rim by himself is taken along (`catch`), and whoever stands about before it runs goes to the rail on his own feet (`grabs`).
- **The lens** stands beside the board while they hang, and in the rows south of it when it strikes. Whoever moves the mouse, aims or shoots has it on his shoulder at once.
- **Contact.** What flies at the crash starts beside the board and flies away from it (`06-fall.ts`): it lies between z -2.2 and 3.2 there. The bridge breaks into six lengths where it lands, and they stay on the court.
- Whoever jumps down onto the court while it swings is fetched as soon as it leaves (`under`): the board would hide its own end from him.
- Whoever is not there after 7 s is brought. Whoever stands at an outer end of the bridge slides in: both ends tip.
- What matters is always under or in front of them, and big. Lost players come back after 2 s with others, after 6 s alone.
- Rails over the head on the bridge and on the board. A player who backs away from what is under him would climb out otherwise.
- It is a piece on a timetable, not physics. So everybody sees the same, and a save in the middle of the swing is the same swing.

## Life
Ten small situations, in `life.ts`. It is a quarter past three on the fourth afternoon of a prison in a basketball hall. Each runs without anybody, none is needed, none of these six men begins a fight, and nothing of it runs once the horn sounds in the west.

| | Where, and why | What goes on | Use it, or spoil it | What stays |
|---|---|---|---|---|
| 1 | North-west pen. He has never had laces, and the prisoner has nothing else to do | Fourteen steps, back, one foot up: "Under, then pull. No. Your other left." Five steps on it is open again. Meanwhile strokes on the floor, fourteen and a gap | Come in while he kneels at the bars: both shoes are one bow, and he is out of it for 14 s. Come in while he walks: he is there at once | The strokes. Somebody knows how long his round is |
| 2 | Scorer's table. He cannot read, and she cannot bear to hear it | From the fifth name on the student calls the right one out of her pen, and he repeats it, better | Take the book when he has gone: under the star eight names are read out as they should be. Leave it: nobody reads | An empty table |
| 3 | Weight room. The machine counts miles, so it is a road | A penitent walks barefoot on a treadmill, another counts and rings each mile. When his feet drag he is read a verse | Stop the belt: he has arrived. He prays, leaves his bread (health), and the two of them talk. Hurt him: the other gets up | A belt that says 26.2, or one that runs on empty |
| 4 | Lockers. He was the mascot, and he was in here when they came | He sits between two candles with a basketball for a head. A penitent brings bread and kneels. When nobody is there he pushes the ball up and eats | Speak to him: "I've been sitting like this since half-time." Bread, cartridges, he walks out, and the looters next door have seen a saint walk and do not lift a hand. Shoot: he runs, and his head rolls after him | Two candles and half a loaf |
| 5 | The wall of the pool, where one begins. His daughter was at the game. **Quiet** | He gets up, goes towards the pool door with her coat, stands there, does not dare, comes back, writes one more line on the parcel | Take it: "She'll say she isn't cold. She's cold." In the dark she then leans nine seconds and not twelve. Shoot: he is behind the wall and leaves it lying, and it can still be taken | He is under the star at the end, whatever happened |
| 6 | Row fourteen, west, where the eight will sit. Somebody had planned something for half-time. **Quiet** | Nothing any more. Two coats, a rolled banner, a cup, a small open box | Take the box: at the end one of the eight goes down on one knee | Two coats |
| 7 | Free-throw line. Last night the jailers played the prisoners, eleven to nine | A ball, strokes on the floor, a helmet in the net | Look at the ring and throw: it goes in. The helmet comes down with what it stood for (cartridges). Two who take turns have a game (40 health). In the dark it is a noise, and they go to it | A helmet on the court |
| 8 | North gate. They took the coach's dogs. This one came back every time, so they tied him up | He scratches at the sill, and stands up whenever the loudspeaker says one of the names | Untie him: he runs to the pen, then up to his master, and in the dark he growls at a door three seconds before it opens | An empty bowl |
| 9 | Fire at the south-east corner. It rains into the horn, and nothing comes out but spit | He hangs it up, warms his hands with his back to it, tries it, and two hundred men laugh at him | Take it while he warms his hands: after a shot nobody calls the yard. He looks for it everywhere and tells no one | A post |
| 10 | Lobby. They took the telephones from the eight, and since then somebody calls every one of them | One lights up, he holds his helmet over it. The eighth time he has one in his hand, and it speaks, and he nods | Take the box: two to throw, and in the dark eight small lights up in the stand. A shot: he gets up | He is glad to be rid of it |

Three from soldiers' days (1, 9, 10) and one that is half theirs (2), two from the town (4, 5), two from last night (6, 7), one that warns (8), one that is only strange (3). The light one is 4. The loud mission has two quiet ones, 5 at its very beginning and 6 in the middle of the siege.

`small.ts` holds what missions 5 and 6 share for this: a man who minds his own business, a thing one can press again, a round that goes on.

## What I studied, and what was taken
- **Uncharted 4, the clock tower.** The machinery is walked on while it works, it breaks one part at a time, and the fall goes through the place one has just climbed ([GamingBolt](https://gamingbolt.com/15-most-memorable-moments-and-sequences-from-uncharted-4/4), [WhatCulture](https://whatculture.com/gaming/uncharted-4-20-amazing-moments?page=3), [Reverse Shot](https://reverseshot.org/features/2228/uncharted)). Taken: one part at a time, and one sees from above where it will end. I found no source with seconds. Ours come from what the seven players in the lab could follow.
- **Metal Gear Solid V, Ground Zeroes.** A small camp, seen whole before one goes in, with the way in and the order left to the player ([Game Developer, prospect and refuge](https://gamedeveloper.com/design/prospect-and-refuge), [Slant](https://www.slantmagazine.com/games/metal-gear-solid-v-ground-zeroes), [Digital Trends](https://digitaltrends.com/game-reviews/metal-gear-solid-v-ground-zeroes-review)). Taken: four ways in, and people who help as soon as they are out.
- **Left 4 Dead, the hospital lift.** The players start it themselves, by a thing in the level, and it ends by a thing in the level, not by a count of dead ([Valve Developer wiki, panic events](https://developer.valvesoftware.com/wiki/L4D_Level_Design/Panic_Events), [mapping notes](https://developer.valvesoftware.com/wiki/L4D_Mapping_Notes)). Taken: both. The door one looks at, then the one beside it.
- **Aliens, the tracker.** Fear of what is counted and not seen ([Space.com](https://www.space.com/entertainment/space-movies-shows/aliens-at-40-here-are-26-reasons-why-james-camerons-sequel-is-still-the-greatest-sci-fi-action-movie-of-all-time/amp/), [JoBlo](https://www.joblo.com/aliens-marines-massacre/), [Fangoria](https://www.fangoria.com/?p=117387)). Taken: a number that goes down is the only light, and doors are heard before anybody is seen.
- **Kingdom of Heaven, the surrender; Uncharted 2, the museum; the prison light.** As remembered, without a source.

## Differences from PLAN.md
- The board cannot be dropped in the first act. It is the big moment, and a player who used it up alone would take it from the others.
- No hot water: the hall that stands there has none. In their place a fourth door, in the north.
- The door does not end the act. It only brings men, and it never becomes a treadmill: the next group comes when the last one is nearly beaten and 18 s (from the fifth on 30 s) have passed, for the first minute not while somebody is near the steps, and never the same plan twice running. In both stands lie ammunition and a bandage for as long as it takes.
- The student in the dark is new. It is the way to be faster than the clock without leaving one's place.
- There is a roof hatch now after all: a ladder over the west steps, built as a piece of the course.
- Nobody sits in the free-throw circle in the film. The pens stand on both sides of it, so the camera sits there and they sit behind the bars.

## What to look out for
- The floor of the lane has a crack a millimetre wide at x 615 (z 98 to 111). A patrol (`going: 'walk'`) that puts a foot in it takes the floor for gone and wakes (`src/sim/population.ts:623`). No patrol may cross it: the dog's post is on this side.
- **Where a group appears that is sent for.** The engine takes any ground of any act near the place named, and does not look at the height. The ground of the acts used to reach down to the slope under the floors, and with the new roof up to the roof: one group in three came in thirteen metres above its door or walked round the house under the floor for half a minute. So `outside`, `yard`, `northSide`, `jowers` and `hall` are now flat, `bowl` is only the space between the stands, and the roof belongs to no act. Do not make them higher.
- **To make men stop** (`rest` in `small.ts`): posing is not enough. A squad that marches goes on marching, one that is held back comes by itself after a while, and one with an old wound takes it for a new one and gets up. All three have to be cleared.
- `a.hold` holds nobody. For the student's order and the breaker they now brace and look round as after a bang (`a.deaf`), at any distance.
- Loaded from a save in `dark` or later, the board falls once more in the first seconds, unseen.
- Something to pick up in the stand must lie on the step and not on the slope of the plan: a hand's breadth lower and `reachable` finds a wall in between. `bag` in `people.ts` does that, and puts nothing where something still lies. The nurse's bags could not be taken before, by anybody.
- When the board hits, whoever is left in the hall runs. One who had given up and knelt at the door for thirteen seconds was enough to spoil the quiet: people shoot at him and do not look.
- After the horn everybody in the hall lowers his weapon and goes, whoever sent him, not only the groups of the dark.
- `phone: false`: the friend who rings whoever plays alone talks about birds, and in the dark one listens for doors.
- The hall has slits of five centimetres beside both aisles, hollow ground under the east half and open landings. `board.ts` closes them (`strips`, `joint`, `foundation`, `galleries`). If the building is made anew, run `home-court.test.ts` first.
- The shutters at the ends of the bridge wait until nobody stands under them: one that comes down on a player pushes him out over the rail.
- `siege0` to `siege3` are the men of the hold, `flood*` and `pushers` those of the fall. `scatter()` in `army.ts` sends away everybody whose name is not one of the latter, so the hold must never use these names.
- From below only a rope or a bolt reaches somebody on the steps. Men with swords stay at the foot and look up, however many there are.
- No wave of the dark before 45 s may hang on the lobby: that door is locked in every game.
- In the dark nobody walks across the whole court any more to be shot at: 30 to 60 m took them 15 to 25 s, and in the games of the bots not one blow ever landed on whoever was alone. One hears the door, then nothing for six seconds, then a chain (south end of the west stand) or a shield along the seats (north end), and there they are. Only the drum and the last five come over the court.
- A group with a plan stops 20 to 35 m away and does not come up the rows. So in the dark only the drum has one, and it has the time for it.
- No `pavise` in a drum or a hook band. In the lab he stopped at shooting range, the band stayed `loose` and never began. A man-at-arms takes the same place.
- `solid.ts`, `walkers.ts`, `nerve.ts` and `host.ts` are used by nearly every other mission.

## Not known
Whether anybody notices the small things, or finds them funny, only somebody who plays can say. Bots walk past all of them. The gestures, the ball on the mascot's head and the place of every small thing in the hand are calculated and have not been seen.

Bots show that it works, that nobody can miss the moment and that every way comes to an end. They do not show whether the drop feels like one, whether 80 s of dark are tense or long, whether anybody understands without being told that the order of the pens matters, or whether the shut stands are read as a danger or as a push from nowhere.
