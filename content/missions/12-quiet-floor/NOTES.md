# Quiet Floor: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground, ways up and down, everybody with ears, the front of the south lobby |
| `ears.ts` | What can be heard and how far, what a brother does about it, the bell, and how it gets quiet again |
| `blind.ts` | The Archivist on floor 5, and the lit floor |
| `door.ts` | "Push until alarm sounds", the four readers, getting out |
| `src/client/stage/missions/12.ts` | Candles, bell, door, sign. `dark()` says whether they are out |
| `src/client/stage/film/scenes/quiet-floor.ts` | The ending. The opening `film/pen` belongs to the film author |
| `reserve.ts` | Three and four players: from where the men come who are sent for |
| `tests/missions/quiet-floor.test.ts` | One test for each rule of sound |

**Rules that are easy to break**
- The brothers belong to `ears.ts`, not to the engine: `own()` keeps every other thing from waking them. A bottle still turns their heads, because lure.ts does that.
- A thrown thing never starts the bell. Everything else that is loud does, by way of a man who walks to the rope: hearing 1 s, walking 8 to 12 s, pulling 1.4 s.
- `dark` has only the upper floors as its ground. With the lower ones in it, the act before it is skipped.
- The open stair ends on floor 4. Floor 1 opens only to the hollow under the grand steps, where people get lost. `BOARDS` in places.ts closes it.

## Life

Ten small things that go on whether anybody comes or not (`docs/LIFE.md`). `life.ts` plays them, `src/client/stage/missions/12-life.ts` draws what they hold, `tests/missions/life-12.test.ts` has a test for each. None is needed, none rings by itself.

| Place | Cause | What goes on | What one can do | What stays |
|---|---|---|---|---|
| 4, first table (-402, 38) | It is written down, so it is copied | A monk copies an exam from 2019. At the third answer he stops, looks it up at the counter, and corrects it | Take the page while he is at the counter: he looks for it under the table for 26 s and hears nothing | The page is gone, and he goes on from memory |
| 4, from the lifts to the south-east stair | The books are wanted upstairs by morning | Two men carry four chests, one after another. Every 13 m the one in front has to rest, and turns round | Walk in their wake: within 5.5 m nobody hears a foot. Cut the strap of the next one: it bursts between the desks, every head turns, both kneel for 30 s | Four chests under the window |
| 5, east window (-394, 47.5) | He was to keep watch | A novice sleeps. Eight seconds he snores, five he holds his breath | Walk by while he snores: not even the Archivist hears it. Cover him: no more pauses for 90 s. Wake him: he calls, and somebody comes | The blanket. The Archivist pulls it up himself when he passes |
| 3, the aisles by the open stair | One volume of forty is missing | A priest looks for it. His lamp comes out to the landing every 14 s for two seconds | Take the volume off the cart on 2, put it in the gap: he finds it, sits down with his back to the stair and reads | He reads until the end |
| 2, slot to the breezeway (-394, 31) | The date in them has passed | A woman brings back library books, one at a time, when the guard at the gate is more than 11 m away. The novice inside takes each for a gift | Push one of the three on the ground through: it falls when one wants it to, and heads inside turn to it | The cart fills up |
| 2, foot of the open stair | They went up last night so that he would not hear them | Eleven pairs of shoes | Leave your own: running is heard like walking. Put them on again | A twelfth pair |
| 2, 3, 4, loudspeakers | A battery that nobody has found | "The library closes in fifteen minutes." Four times, 11 s each, from second 100 on, every 150 s | Nobody on these floors hears a foot meanwhile. The microphone at the desk on 2 calls the next one at once. Shot, it is silent for good | After the fourth it is closed |
| 4, last window before the stair (-385, 66) | Nine nights, and nobody else to talk to | A monk plays chess by lamp against somebody across the Quad | Move a piece while he fetches wax: he stares at it for 34 s, and it is mate | The queen. The far lamp goes on asking when it is dark here |
| Half landing between 4 and 5 | Somebody has to know when one can go | A student counts the Archivist's rounds on the wall. He holds up his hand when he is near, and waves when he is not | Take his bottle. Make a noise: he was never there, for 45 s | Later he sits outside in the Quad |
| 6, empty hall, table (-407, 8.5) | Half a charge was left in it | A brother listens to music, keeps time on the table and hums | Walk past, he hears nothing. Pull the plug: nine seconds of orchestra, and on 5 the Archivist comes to stand under it | He sits there and is afraid |

**Rules that are easy to break**
- `hushed(c)` is the only place where a foot becomes silent or soft. In index.ts it is put round `ears` and `blind`. Whatever else listens in this mission has to be given it as well. A shot is never covered.
- My men count towards the two who may be on their way to the rope at the same time, and `ears.ts` counts only its own. So at worst it is four.
- A brother of `ears.ts` does not look at one of my dead, because `body()` there knows only `BROTHERS`. Mine look at both.
- Everybody here belongs to `own()`. Nobody of them ever fights. When the bell rings they sit under their tables.
- Two for two players: one pulls the plug on 6 while the other crosses 5; one moves the piece while the other watches the man fetch his wax.

## The fire

The big moment (`docs/SETPIECES.md`, row 12), an act of its own between `dark` and `door`. It begins when the list has been taken, whether the bell has rung or not.

| File | What |
|---|---|
| `well.ts` | Everything in metres: what falls and when, the banner and the jump as lines, the places where the players are awaited, the blind man's way |
| `fire.ts` | The thirteen steps, who does what, how whoever stays behind is taken along, what is left of it in the acts after |
| `src/client/stage/missions/12-fire.ts` | Flames, pages, banner, sheet, bell, smoke, and the people in the grass once the soldiers are gone |
| `tests/missions/fire-12.test.ts` | Unheard, after the bell, without the Archivist, four players, started behind it, and the pictures |

**Why it burns.** The scribe at the last desk has not slept for nine nights. His head sinks, his elbow moves the candle, and over it the pages of a week hang on a line to dry. Nobody has done anything, and somebody who came through unheard gets it as well.

| Step | What happens | What one does |
|---|---|---|
| nods, line | A pen stops, and it has not heard anybody. The flame walks along the pages, over their heads, to the only door | look, run |
| beam, spark | A beam comes down across the way, then the passage behind them is shut | duck under, run on |
| far, banner | The middle of the house goes, 7, 6 and 5, with everything they have finished. The banner for the last day unrolls into it | stop at the edge |
| slide | Two floors down on the banner, and at each edge the shelves come over the edge | `slide` |
| smoke, rows, cane | Dark and smoke on 5. The blind man goes ahead, hands on shoulders behind him. Five rows of shelves fall after them | follow the sound that meant "stand still" all week |
| sheet | The two men with the chest hold the cloth they carried it in | jump, 4.4 m |
| bell | It tears loose and goes ringing through the open stair to the cellar | look up |
| pages | It snows. Nobody says shh | nothing |

**Everybody does what belongs to him.** The Archivist knows the way in the dark. The sleeper walks behind him. The two carriers carry. The novice at the slot, who took every book for a gift, gives twelve back through it to the woman outside. The student who counted the rounds fetches the four readers down to the lobby. If the Archivist is dead a novice leads, with his handbell. If a carrier is dead the next brother holds the sheet.

**And then.** Away from the well, along floor 4 to the corner stair in the south, and to the alarmed door. The four readers and the boy wait in the lobby and come along. The open stair is no way out: it is hard to climb, with or without a fire.

**What is from where**
- *The Name of the Rose:* the cause is small and lies with those who love the books, and the blind man is the only one who is at home in his library. There he starts the fire. Here he leads them out.
- *Uncharted 3, the burning chateau:* taken from it: the way closes behind the player, each floor is another task, and the fire is always one room behind.
- *Real library fires:* open stack wells carry heat from floor to floor like a chimney. So it is the middle of the house that burns first, the upper edges before the lower ones, and the way to safety is off to the side.

**Rules that are easy to break**
- Every step waits until somebody has had it in view for 20 ticks (`minds`), at most 7 to 14 s. That is what makes it impossible to miss. Change `atMost` and run `moments 12` with seeds 1, 2 and 3.
- `late` and `stand` must lie outside the area that `behind` closes, or everybody is brought there twice a second for ever.
- The flames may singe only those who stay (`burns`). When they once did it 2.5 s after `fire/cane`, whoever followed the blind man was hit from behind, turned round and lost him.
- The blind man waits at (-4.4, 2) in the frame of the well. Further on, a partition hides him from whoever comes late.
- What falls is `building: 26`, the index of the box, not the number of the house.
- The piece `cane` and the people behind it move by the same numbers (`led`). Whoever changes `LEADS` changes both.
- `peopled(house)` runs the house once, so that a game that starts here has the people it needs.
- The bell is gone for good after `fire/bell`. `ears.ts` could still send somebody with a horn. The mark `boy` keeps him back.
- Not more than 11 real flames at once (`blaze`). There are 22 of them in the whole game, 8 on a small machine. The rest are pictures of flames.

## Three and four players

`reserve.ts` and `near`, `PAIRS` in `hold.ts`. With one or two nothing of it runs. One game with four, seed 1, before it was changed:
- `quiet` after the bell, 167 of 196 s dangerous, never five near, five within 25 m in 67 %: six men come in one row from the seal, two or three floors below, and arrive one at a time.
- `dark`, 53 of 96 s, never five near, 64 % within 25 m: the same row, still on its way from floor to floor.
- `door`, 208 of 263 s, five near in 36 %: every ten seconds four or five men from a point 27 to 33 m off, always one way at a time. The row of three ways never has two of them in it at once.

What moves: whoever comes to the bell starts on the nearest stairs nobody can see (`steps` in `../nearer.ts`), three at once and three from another side nine seconds later. At the door the same eight groups start at the doors themselves, 20 to 23 m off, two and two: the second from another side eight seconds after the first, then a pause.
