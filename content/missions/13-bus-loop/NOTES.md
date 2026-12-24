# Bus Loop: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, the ways people, tower and bus take. The people's ways come from a search over the real floor |
| `crowd.ts` | The three groups, the arrows on the queue, the bus. All memory is in saved counters |
| `bridge.ts` | The siege tower, its way, its bridge and the seven steps of the big moment |
| `index.ts` | The five acts |
| `lines.ts` | What is said |
| `map.py` | Draws plan.png, and those of 14 and 15 |
| `src/client/stage/missions/13.ts` | Everybody in the line, cable, lamps, passengers |
| `src/client/stage/film/scenes/bus-loop.ts` | Opening and closing scene |
| `tests/missions/west.test.ts` | One test for each way the mission can be played wrongly |
| `tests/missions/west-film.mjs` | Records a whole run, silently |

**Rules that are easy to break**
- `tower` has only the garage's edge as its region. With the loop as region, everybody who walks onto the loop would skip `queue`.
- `out` must not contain the loop, for the same reason.
- The ending is `counted` in `ENDS`. The act of that name lasts one second and only stops the bus and the men.
- Every group that reaches the queue is saved (`checkpoint` in crowd.ts). Before, a restart lost all of them.
- The opening act is quiet until somebody is seen, is loud, or has gone 45 m. The film needs 12.6 s.
- People are moved along `groups[].way` by `crowd.ts`, not by the engine's follow mode, whose map ends after 32 m.
- The tower is two pieces of the course: `roller` comes up the drive, `keep` takes its place while nobody can be on it. Then `start` rams and `then` tips.
- Shots and explosives do nothing to it. The bus cannot be destroyed before act `out`.
- When the act begins, the garage is emptied of men nobody is near. On a narrow stair they are a cork.
- The garage's stair has no railing between its flights. `RAILS` in places.ts adds one. Remove it when the building has its own.
- `structures` in places.ts is a pavement over a trench 9 m deep behind the student centre. Remove it when the ground cut of `lbj-center` fits the building.
- An empty bus drives itself, waits for people within 40 m, and goes home after 40 s without anybody. The engine's patrol starts its route again at the end, so `steer` takes the route away there.
- No porters indoors: they are too wide for the doors and walk on the spot.

**The bridge, second version**
- The first wave stands on the bridge before it comes down: two pavises, the one with the hook, five more, and two on the outside who go over the side when it hits. The second wave comes when three are left, or after 16 s.
- Two ladders, both left of the bridge: right of it the roof has a gap. Climbers are helped over the parapet and stumble four metres in, because beside the wall they would look for another way. Push a ladder and it is gone.
- A man at a winch holds the iron eye out of reach. It comes down when he falls, or after 28 s.
- `clearDecks` keeps the stairs empty while everybody looks at the tower. Two who came up behind the players were enough to turn them round.
- Nobody can sit in the bus during `tower`: a test player drove it to and fro for five minutes.
- `COVER` in places.ts is the collision for what src/client/stage/siege/roof.ts draws. A test compares the two.

## Life

`life.ts`, staging in `src/client/stage/missions/13-life.ts`, tests in `tests/missions/life-13.test.ts`. An army has met a system that everybody obeys and nobody explains. Nobody waits for a player, nothing here is a condition for anything. The men are soldiers of the simulation. The driver on his round, the woman at the bend and the man at the parapet are props nobody can press, so that their place is in the save and in every snapshot.

| | Place | Cause | What goes on | What one can do | What stays |
|---|---|---|---|---|---|
| 1 `count` | the line at the kerb | a deserter saw people being fetched, and stood behind them | the driver walks along the line and counts, stops at the last one, holds his head, goes back and begins again | use: he hands over his bolts and may stay, and the number is right from then on. A shot right beside him: he runs | a helmet on the kerb. One more in the bus, or not |
| 2 `number` | the shelter at the bend | her line has another number, and it has always come | she sits, gets up, looks at the front of that bus, sits down again | use the number on the shelter's board: it hangs in the windscreen, and it is her bus. Three frights: she goes home | something warm on the bench, and a seat taken. Without it she is still there when you leave |
| 3 `lookout` | parapet of the garage, one below the top deck | he sold tickets here and knows every car that comes in | he walks between two places and looks up the drive. 4.5 s before the arrows his lamp turns red | strike his saucepan: whoever has not noticed anybody below turns round. A shot beside him: 40 s without a warning | strokes on the wall |
| 4 `crossing` | Matthews Street, behind the student centre | three men have orders to go over there, and the sign says wait | every nine seconds the sergeant presses the button. White: they hurry over. Then they wait to come back | press it for them: they go and do not come back. Shoot: they are furious, and wait for the sign before they come. Shoot the sign: they never come | a dead sign |

Two can share 3 and 4: one strikes or presses, the other one goes past.
