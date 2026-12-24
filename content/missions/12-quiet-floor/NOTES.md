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
