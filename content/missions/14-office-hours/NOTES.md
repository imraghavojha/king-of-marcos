# Office Hours: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, what the gun can hit, and small structures: McCoy's porch, the gun's bed, every railing on Sima Hall's open stair |
| `crane.ts` | The big moment: mast, arm, load, the twenty-four seconds of its way, and the six steps. `loadAt(t, p)` says where any point of the load is |
| `works.ts` | The machines: doors, bell, boiler, store, gun. All memory is in saved counters |
| `index.ts` | The six acts: site, forge, store, gun, learned, last |
| `bench.ts` | The workshop rule: the talk with weapons down, see below |
| `lines.ts` | What is said |
| `voice.ts` | Who says it, and when: one list, one sentence at a time, see "Who speaks" |
| `src/client/stage/missions/14.ts` | Forge light, printers, yellow smoke, gun, hoist, porch |
| `src/client/stage/workshops.ts` | Models: cannon, carriage, hoist, drums, kegs, printer, firing pins |
| `src/client/stage/film/scenes/office-hours.ts` | Opening, the gun's shot, ending |
| `tests/missions/office.test.ts` | One test for each way it can be played wrongly |
| `tests/missions/screen-14.test.ts` | A player who knows nothing but the goal and the marker |

**The crane** (act `site`). Up the open stair of Sima Hall, onto the load, once round the mast, through the porch and the roll-up door into the forge.
- No drop is faster than 15 m/s. Above 16.5 the game leaves whoever stands on the load behind in the air.
- A passenger does not see what is under the load. Everything they are to see is ahead on the arc, about 50 m away.
- Until the second drop the load stays above the trees (tops at 18.4). Two trees still stand in its last stretch: a live oak at (-670, 320.6) and an elm at (-649.5, 252.5).
- It goes when all are on it, when somebody has stood on it for five seconds, or after 13 s. Whoever is left on the floor is pulled on.
- The marker stands on the landing of the open stair, and seven bullets into one column used to take that landing away. `stair.ts` lets its columns and flights hold 6000 while `site` runs. If a charge brings it down all the same, the marker goes to the stair in the west and `idleSite` is said at once.
- Nobody fights behind a passenger (`watchers`): whoever does makes him turn round, and he sees nothing of the ride. The men in the house stand and look, the six ahead span for 2.8 s before the first bolt, and those under the load run. The marker (`bound`) rides along at the front of the load for the same reason.
- Whoever jumps off the load is back on it after 0.8 s (`holds`).
- It begins on the roof itself (`top` is only 0.7 m high), not on the last landing: whoever is hit there has the stair to think of. With several on the load the marker lies in the middle between them (`between`).
- The step `street` begins with the fall of the load (14.6 s after the brake), not with the rope. Before that the game asked people to look at something that had not begun.
- Without the railings people fall off the stair half a storey at a time. With them everybody is up in about 35 s. The building itself should have them.
- An act with a big moment does not end by walking into the next one. The beat `opposite` lets people go to the store or the gun first.

**Built differently from the plan, because Mitte and McCoy were shells then**
- The store is the aquarium hall in Supple, behind its real windows. The gun stands on the lawn south-east of Mitte, not in a bay. McCoy has a brick porch.
- Mitte's walls do not come in. Attacks come from four sides instead.
- The gun's three targets are powder wagons, the camp and the watchtower.
- *Drop it!* and *their shield* do not exist in the engine yet, so they are not used.

**The prisoner** is drawn with the `student` model, so no line and no goal says he or she. PLAN.md still says she.

## The workshop rule

A talk of 40 to 80 s in the act `forge`, on the crane's heels or for whoever comes to the bench on foot. The model is the supper of mission 3, whose nod and shake it uses. **Cause:** there is powder on the shelf, so nobody draws in the shop, neither they nor we. The prisoner is not sure about leaving: here thirty people write down every word. What changes that lies on the table to the right, with nine notches in its stock.

| What somebody does | What follows |
|---|---|
| answers, lays the gun on the bench in front of the prisoner, nods | **won**: the shop empties, the printers are dead, no bell, the usual time to get out |
| stands and looks at the green tank for a second while the master watches | he asks what there is to see. A second look: **caught**, he opens the valve himself, 3 s less to get out |
| reaches for the chain while he watches | it is out of reach, and he says so once. The talk goes on. While his back is turned the chain is free |
| takes the hands off the table for more than a second, before they are asked to fetch something | "Hands. On the table." Again after twenty seconds, and then it counts as a question without an answer |
| three questions without an answer, or walks out | **silent**: the prisoner is to go on the wagon, and the bell rings |
| "somebody has noticed" (kind, not true), and no nod at the end | **stays**: like silent |
| draws | **drawn**: the fight as it was before, with the bell |

His back is turned for 9.5 s after "Has somebody sent you", and once more for 5 s if nobody brings the gun. All ways lead to `boiler()`, so the act ends as before. `bell()` keeps quiet as soon as the talk has begun. The talk holds the act only once it runs: on foot one may walk past it, by crane one is in it at once. Test: `tests/missions/office-bench.test.ts`, one for each way.

**What the screen says during the talk.** `order()` in `bench.ts` writes goal and marker, every tick, as long as he talks: "Answer him" (marker on him), "Nod, or shake" if a question hangs for more than a second, "Show them the gun" (marker on the gun, then on the bench), "Stand back" when the prisoner has decided, "Get out" once the valve is open. Everything is in the snapshot, so whoever joins late reads the same. Before this the old order "Break the chain" stood there, and whoever obeyed it had ended the talk after 1 to 6 s.

**Goals and prompts outside the talk.** One goal at a time, and it names the next thing the hands do. `site` "Climb to the crane", `forge` "Free the student", `store` "Blow up the store", at the gun `gun` writes it by itself: "Turn the cannon around", "Guard the hoist", "Light the fuse", "Get clear"; then `learned` "Run for the lamp". Every prop has `says`, which is the text beside the key, and no hold is longer than it takes to see that it works.

**The ten minutes' break** lasts 90 s (`rest()`). Whoever the prisoner has sent out stays out and is taken away as soon as nobody sees him. It was 20 s, and then everybody whom nobody had shot stood in the yard: the best end of the talk was punished with the hardest way to the store.

## Who speaks

The screen shows the newest sentence only, and the voices wait for each other. So two sentences in one second are one nobody can read and one that comes too late. `voice.ts` has them all in one list, what saves somebody first. A sentence has a window in which it is true. It is said once, only when nobody else is speaking, and never if its window has closed by then. After the crash through the door nobody speaks for four seconds, after the shot for five. Reading time is 0.9 s and 0.05 s a letter. **A new sentence belongs into that list, not into a beat.** Reminders go through `idle()`, which keeps quiet when what it reminds of is done.

Every second looter on the way home has one of the printed rifles (`guns()` in `life.ts`). Before, no looter there ever had a gun in his hands, and "Was that a gun?" was said by the clock.

**Rules that are easy to break**
- `road` belongs to every act. Otherwise somebody who strolls to McCoy skips the mission.
- `store` is done only while it is the current act: a stray shot must not skip Ingram.
- Props with `work` need a clear line from the chest to their point. Put them a metre above the floor.
- `last` is one second in which nobody can fight, so that nobody dies during the ending.
- Panel numbers of Ingram change with every build. `doors` finds them by place.
- The barrel's direction reaches the client as the place of the inactive prop `aim`.
- What still works makes later fights worse: forge (knights, porters), printers (crossbows, more guns), store (pots, liquid fire).

## Life

Ten small situations (docs/LIFE.md). `life.ts` plays them, `14-life.ts` in `src/client/stage/missions` draws what they have in their hands, `tests/missions/life-14.test.ts` holds them to it. One thought for all ten: an army that has found paper believes in it. It queues, it obeys signs, it goes home at five. Who knows that gets through without a shot.

| Id | Where | Why | What goes on | What one can do | What is left |
|---|---|---|---|---|---|
| wait | site, under the open sky, (-761, 296) | Everybody needs a permit | A priest calls a number every 22 s. It is nobody's. One of three goes and shows theirs, and sits down again | **Stamp** all three: they go home and leave a bandage and a phone. Come close: you are shown the last chair. Shoot: under the chairs, then away | Empty chairs, and he goes on calling |
| hats | site, by the street, (-760, 285) | An accident last night | Nobody there. A wiped tally "days without accident", somebody under a sheet, his hat, a candle | **Put on a hat**: whoever has not noticed anything on the site does not look twice, until a shot falls or the crane goes. Shoot beside it: the shelf falls | One hat less |
| printer | Ingram, upper lobby, (-638, 204) | The levy brings printers, nobody knows why they jam | An engineer has laid one out to the last screw, in order of size. Three more are waiting. He counts, and one is missing | **Find the screw** by the courtyard doors: he opens his box (ammunition). Come close: mind the parts. Run through: it flies, he holds his head and goes. He never fights | The row is complete, or it is not |
| planes | Ingram, gallery, (-621, 213), and lobby below | He is meant to file forms | A levy folds them into planes. One circles down three floors every 24 s. Below, a clerk picks it up, unfolds it, stamps it, files it | **Let one fly**: heads in the lobby turn to the far end. Come close: he offers you one. Shoot: it snows paper | A plane in the far corner |
| hours | Ingram, room 2203, (-653, 213) | It is office hours | Two polite levies ask the professor which way round a part goes in. Weapons stay outside the door | **Put the clock to five**: they say thank you and go home without their crossbow, and there is a bandage. Take the crossbow. Shoot: they run for it, and if it is gone, they run | It is five for good |
| fish | store, side door of Supple, (-737, 170) | The hall is going to burn | A levy carries the fish out, one bucket each. He warns of the window: down, and hands over the ears | **Lend a hand**: the men from inside come out and carry too, and the hall is empty. When the hall goes up: he lies down, counts, and all are alive. Shoot: he runs | Nine buckets |
| flag | gun, (-723, 86) | Safety rules | Red flag up: three recruits lie down, hands over their ears. One is always late | **Raise the spare flag**: for 26 s everybody within 46 m of the gun lies down, whoever comes running too, until a shot falls. Come close and duck: you are the fifth man. Do not duck: they notice | The flag, upright |
| stamp | gun, (-750, 91) | Nobody touches the gun without a permit | The stamp is right, the date is wrong, back to the end of the queue. Every 30 s | **Stamp "work has ended"**: the crew leaves the gun and queues for its copy, 55 s or until a shot. Shoot: the clerk goes under the table, the queue fights | A notice on the table |
| wedge | gun, at the turntable, (-731, 78) | Somebody has sat here all night and worked it out | Nobody there. A chalk arc, a candle where it ends, eleven wrong sheets, a wedge under the platform | **Pull the wedge**: the barrel rolls to the powder wagons by itself in 13 s, no horn, no wave. **Shoot it away**: 6 s, but everybody is up | The wedge in the grass |
| aim | learned, behind Comanche, (-635, 110) | Three have found one rifle | They teach one another to shoot, eyes shut. Whoever shoots lies on his back. The paper has not been hit yet | **Take the cartridges**: then they only look into the barrel. Seen from close by: hands up, and away. Shoot: they fight, but not without cartridges | An unhurt target |

The three around the gun fit together. Two can share them: one raises the flag, the other pulls the wedge.

- Nothing here is ever needed, and nothing is offered while something big goes on.
- The men are the groups `life/<id>`. They are awake and busy, but no fight, until they are called up (`rise`) or sent away (`leave`).
- `wedge` writes `gun/turn`, the same counter the hoist writes. So the hoist goes on where the wedge has stopped, and a wedge is of no use once the chain has run.
- The flag and the queue take men out of a fight by giving them a pose and `steady`. Both give it back when they end. Whoever adds a third thing that holds men by the gun has to ask `life/flag/<man>` first, as `stamp` does.
- What a player has on their head is not drawn. The hat is missing from the shelf, that is all.

### In front of the gun

A way through `gun` without a shot (`way.ts`, drawn by `14-way.ts`, held to it by `tests/missions/way-14.test.ts`). It hangs on `life.ts`.

**The thought.** Wherever the barrel points everybody runs, so the only empty place on the lawn is the one before the muzzle. Whoever stands there is no longer an enemy but a target, and an army that likes to watch stops to see the master hit him.

| Seconds of the hoist | What happens | What one does |
|---|---|---|
| 0 | The barrel moves. Everybody stops, makes a ring round the empty place before it, and points there, the master too. 7 s, then they fight as always | Go there |
| 0 to 9 | They cheer. The ring gets closer. The barrel goes round | Go with it. 13 m from the gun: 1.3 m/s, a walk |
| 9 to 13, the wagons | The arm goes down, all of them put their hands over their ears, **and the match goes out**. They laugh | Whoever has jumped aside has 2.6 s to come back |
| 13 to 21 | It turns twice as fast | 2.6 m/s, a jog, past the recruits and the queue |
| 21 to 25, the camp | The arm goes down, and this time it burns | 3.5 s to step aside. Whoever stays is hit: 75 |
| after | They have hit their own camp, and run, those of the flag and of the stamp queue as well (until 25 December these stood up and threw things at whoever had stepped aside) | |

- Out of the line: 2.2 s in which they shout and point back at it, then they fight. Back in it: 0.4 s, and they watch again.
- A shot by anybody ends it, and for 5 s nobody falls for it. The master dead: it is over for good, and everything is as it was before.
- He only lights it when something is behind you. A ball that hits nothing has to be accounted for on paper. Whoever comes late gets the tower. After the wedge it is the wagons, at the second match.
- If one of them has stopped the chain, they start it again themselves after 2.5 s: they want to see it.
- With friends one in the line is enough for all. The others are left alone, and one of them can light the fuse. Then nobody is hit.
- The three targets, the turning and the prisoner's own match after the full turn are untouched. The master uses her door: he sets `fuse/hers`.
- Men who watch have a mark `way/man/<id>`, a pose and `steady`, like those under the flag. The flag goes first.
