# Bus Loop: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts, marks, the ways people, tower and bus take. The people's ways come from a search over the real floor |
| `crowd.ts` | The three groups, the arrows on the queue, the bus. All memory is in saved counters |
| `home.ts` | The drive home: men who jump aside, the one at the door, the wreck, the driver's words |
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
- The garage's columns, decks and stairs cannot be shot away (`holds` in bridge.ts). A column fell after a dozen stray rounds of the crew, and with it the edge of the roof on which `tower` is played.
- The garage's stair has no railing between its flights. `RAILS` in places.ts adds one. Remove it when the building has its own.
- `structures` in places.ts is a pavement over a trench 9 m deep behind the student centre. Remove it when the ground cut of `lbj-center` fits the building.
- An empty bus drives itself, waits for people within 40 m, and goes home after 40 s without anybody. The engine's patrol starts its route again at the end, so `steer` takes the route away there.
- No porters indoors: they are too wide for the doors and walk on the spot.

**The bridge, second version**
- The first wave stands on the bridge before it comes down: two pavises, the one with the hook, five more, and two on the outside who go over the side when it hits. The second wave comes when three are left, or after 16 s.
- The moment begins along the wall (`wallside`), three metres before it, and the marker lies just beyond the wall and not before it (`SIGN`). With the walk at human speed somebody was there, had turned round again and gone before it began.
- The tower only comes up when everybody on the roof has had the street before him for two and a half seconds, and for longer than he did not (`looked` in bridge.ts), at the latest after ten: whoever turns away or is hit just then still gets to see it.
- When it tips, it hangs still at `HANGS` until everybody stands on the roof again (`home`), at most eighteen seconds after it began. It fell by the clock before, while somebody was still climbing back over the wall. The hold moves both start times of `keep`, so that what stands loose on it waits too.
- `tips` begins 1.3 s after the hook bites, as soon as he looks along the bridge, so he is still on the tower when it leans. It used to wait until he stood on the roof with his back to it. It falls when everybody is home, and whoever hangs below the lip is not home: the deck would be before his lens.
- Two ladders for a crew, one (`ladderNear`) for somebody who is alone: the second was the same thing over again, with the hook already in his hand. In the one game compared this took the act from 184 s to 126 s. Both left of the bridge: right of it the roof has a gap. Climbers are helped over the parapet and stumble four metres in, because beside the wall they would look for another way. Push a ladder and it is gone.
- A man at a winch holds the iron eye out of reach. It comes down when he falls, or after 12 s.
- `clearDecks` keeps the stairs empty while everybody looks at the tower. Two who came up behind the players were enough to turn them round.
- Nobody can sit in the bus during `tower`: a test player drove it to and fro for five minutes.
- `COVER` in places.ts is the collision for what src/client/stage/siege/roof.ts draws. A test compares the two.

## The other line

`turn.ts`, tests in `tests/missions/turn-13.test.ts`. The turn in the middle of `queue`. Until then one fetches people and shoots; then nobody shoots, and one gets rid of somebody without a shot; then the last ones come running through a war that has begun again, and have to be covered. Three stretches in place of one.

**What brings it about is the queue itself.** As soon as two groups are on their way, at least one of them fetched by a player, and the first one stands at the kerb, the line can be seen from all over the loop. For somebody slow one group is enough after 150 s, so that nobody fetches people for more than three minutes at a stretch. A few of the king's men see it (3 and one for each player). They have learned in this town that there is something at the end of a queue. They stand behind the stop sign, which is in front of the bus door. The last group sees them too and does not dare to come past them. When they are gone it comes by itself: nobody has to walk that third way, but somebody may, also while the others get rid of the line. Whoever was fetched before stands at the kerb, and is not counted in before the door is free.

**The last group** sees them too and does not dare to come past them. When they are gone it waits 25 seconds to be fetched (`PATIENCE` in crowd.ts), and the marker leads there. Then it comes by itself. It can also be fetched while the others get rid of the line. A group that was fetched before stands at the kerb, and the last of the three is not counted in before the door is free.

**What it does to the length.** `queue` takes 3:32 in the mean instead of 4:34, and the whole mission 10:53 instead of 11:37 (`curve 13`, 24 games each). `PATIENCE` decides it: at 1.5 s in place of 60 the mission was at 9:40, which is too short.

**The way to the roof.** As long as nobody of the crew is up there, the marker for the group on the top deck shows the lit stair at the corner, as in act `tower`. On the group itself it was seen through three ceilings, and the players of the lab stood right below it for up to three minutes.

**While they stand there it is quiet.** No arrows, nobody new is sent, and whoever is awake within 70 m lowers his arms: nobody shoots at a line with his own people in it. Whoever is hurt from then on fights on. When it is over, those men wake up again.

| Way | How | What stays |
|---|---|---|
| the sign | take it and walk. They follow, one behind the other, at up to 3.3 m/s; more than 10 m ahead they lose it and wait. It can be put down where there is room for the whole line. Shooting drops it | a line behind a sign, till the end of the act and longer |
| the talk | hold use for 1.5 seconds beside the first one: this is the line for taxes | nobody |
| the fight | hurt one of them, or fire within 4 m of them | whoever wins, beside eighteen people |
| nothing | they have had enough after about 50 s with somebody near; 150 s at the very most | nobody |

The way leads to the sign, then to a place under Jackson (or, if the last group comes from there, before the student centre), and back to the men if one has lost them. With four, one carries and the others keep their fingers still, which is harder. The distances are 22 to 32 m: 14 to 20 s at a walk of 1.6 m/s, 6 to 9 s at a jog of 3.5 m/s, at which they just keep up. A sprint of 6 m/s loses them.

If nobody has fetched anybody, or everybody is in the line at once, there is no other line.

## Life

`life.ts`, staging in `src/client/stage/missions/13-life.ts`, tests in `tests/missions/life-13.test.ts`. An army has met a system that everybody obeys and nobody explains. Nobody waits for a player, nothing here is a condition for anything. The men are soldiers of the simulation. The driver on his round, the woman at the bend and the man at the parapet are props nobody can press, so that their place is in the save and in every snapshot.

| | Place | Cause | What goes on | What one can do | What stays |
|---|---|---|---|---|---|
| 1 `count` | the line at the kerb | a deserter saw people being fetched, and stood behind them | the driver walks along the line and counts, stops at the last one, holds his head, goes back and begins again | use: he hands over his bolts and may stay, and the number is right from then on. A shot right beside him: he runs | a helmet on the kerb. One more in the bus, or not |
| 2 `number` | the shelter at the bend | her line has another number, and it has always come | she sits, gets up, looks at the front of that bus, sits down again | use the number on the shelter's board: it hangs in the windscreen, and it is her bus. Three frights: she goes home | something warm on the bench, and a seat taken. Without it she is still there when you leave |
| 3 `lookout` | parapet of the garage, one below the top deck | he sold tickets here and knows every car that comes in | he walks between two places and looks up the drive. 4.5 s before the arrows his lamp turns red | strike his saucepan: whoever has not noticed anybody below turns round. A shot beside him: 40 s without a warning | strokes on the wall |
| 4 `crossing` | Matthews Street, behind the student centre | three men have orders to go over there, and the sign says wait | every nine seconds the sergeant presses the button. White: they hurry over. Then they wait to come back | press it for them: they go and do not come back. Shoot: they are furious, and wait for the sign before they come. Shoot the sign: they never come | a dead sign |
| 5 `soup` | the ramp from the first to the second deck | the cook of mission 3 has sent the cart: second deck, at five. It has been empty for a week | a porter pushes it up, is sent away at the top, and brings it down again | come close: he takes the lid off and shows it. Use the cart: it runs down by itself, whoever stands in its way sits down, and heads turn below. A shot: he runs, the cart stays | the cart on its side at the foot, and the last thing that was in it |
| 6 `camp` | four parking bays, one below the top deck, by the stairs | four of those who wait lived here last night, and took their shoes off at the white line | nobody is there. Shoes in pairs, a stove, something that steams less and less | drink from it. Lift the mat: a key, and what was locked away. A shot tips the pot | no shoes, once the people of the top deck have come past |
| 7 `lamp` | the second deck | the lamps there go on when somebody moves. One man has found out that they see him | he stands until it is dark, lifts his arms, and there is light. He kneels. The lamps see everybody else as well, you too | stand still beside him for ten seconds: it goes out for both. Pull the fuse: dark for good, and he goes. A shot: he runs, and light runs with him | what he brought to it |
| 8 `drill` | the student centre, second floor | tomorrow they are to go by bus, and none of them ever has | six chairs in rows. In, sit, a curve to the left, a curve to the right, out | sit down on the free one: they take you for a passenger. A shot: they get off in the right order, and only then they go | a chair on its side |
| 9 `luggage` | the student centre, third floor, along the wall to the ballroom | they left their bags to keep their places | eleven in a line that points the way to people | open the last one. A shot: they fall like dominoes, and that is heard | two that nobody has taken |
| 10 `hours` | a stop on the way to Comanche, south-west of the road | a priest has found the book of hours of this place in a glass case | they sit and pray, stand up when it is time, salute an empty road, sit down. When you drive past, it has come | take the page: they go after the bus on foot. A shot: they duck, then run | candles and bread under the sign |

Two can share 3 and 4 (one strikes or presses, the other one goes past) and 5 (one lets go above, the other one waits below). 2, 6 and 9 are the quiet ones.

The men of 1, 4, 5, 7, 8 and 10 fight nobody unless somebody hurts them, those of 4 after a shot, when the sign lets them. A noise leads none of them away.

## After the critic

reports/critique/13.md, "Five changes". Tests in `tests/missions/home-13.test.ts`.

1. **One of the crew drives.** The marker is the bus until somebody sits in it, however long that takes. The empty bus stands for 40 s, and as long as somebody is within 16 m (height counts threefold). After that it follows whoever walks at 3.4 m/s, and after 40 s without anybody near it comes after them at 8.5. It never goes home alone. It goes only after somebody who is ahead of it, and never while somebody within 60 m is still behind it: whoever was held up at the loop ran after it for two minutes and never got nearer than 25 m. Whoever sits at the wheel and does nothing hears after 5 s which pedal it is.
   **Up the garage, for a crew.** Act `tower` has one marker for everybody. It goes landing after landing before whoever is highest (`upstairs`), and back only if nobody is left on that storey. It used to follow the first player alone: when he went back for somebody it fell to the foot of the stair, and the others turned round on the second floor, for up to nine minutes. Whoever has been on the stair for 25 s, as long as an undisturbed climb takes, has it to himself (`climb`): the men on it run, until the bridge is down. Until then the men of every street came up behind the crew, twenty-five of them on the flights and around. With four players one lay at the foot, whoever was helped up fell again, 13 downs in five minutes, and three of the four had a handful of rounds left.
   **Not alone at the wall.** Two neighbours (`wall0`, `wall1`) stand at the wall on both sides of him, go behind the sandbags when the bridge comes, and come forward again to see the tower go. Their places are `WATCH` in bridge.ts, none within 1.5 m of where a player stands to look.
   **Not before.** In `queue` and `tower` the driver keeps his seat: nobody is offered the wheel (counter `shut/<bus>`, read by `enter`), and whoever presses the key all the same stays where he stands and hears him. When everybody is fetched the mark is the bus. People got in and left it 45 m away behind the brick house, and in `out` the mark led straight through that house.
   **Something to do while the towers come.** `wallHurt` lies where the bridge will come down. In step `comes` the marker leads to him and then to `SAFE`; whoever carries him there puts him down without a key. The bridge waits as long as somebody has him on his back (15 s at most) and 4.5 s more for the way back. After that, or if nobody came, he gets away by himself and cannot be lifted: in the fight the key took him and not the ammunition beside him. `SAFE` lies away from everything one picks up.
   **First down from the garage.** As long as somebody is up there and the bus is still at the loop, the marker leads down the stair, landing after landing (`downstairs`), for whoever is furthest down, and never back up. If it has not moved for 12 s somebody is left behind, and then it leads him, step by step, until he is down (`WAITS`): the first one was at the foot, and the last one stood two floors up, pushed against the railing over the mark and got nowhere for a minute and a half. With the marker on the bus people walked through the gap the bridge had torn, straight above it, hung from the edge and did it again, up to two minutes. The bus waits for them, at most two minutes, and 25 s more from the foot of the stair, and it does not burn meanwhile. Whoever hangs from the edge pulls himself up after 4 s (`climbs`). Whoever is still up there after 50 s has the stair to himself (`uncork`): the men on it run, and the chase goes on when the last of the crew is down. The mark stays with the bus once a friend has driven it off. Whoever is still up there then has the light: lamps over the roof and oil lamps in the corners of the stair (`OVER_ROOF`, `DOWN` in 13.ts), each seen from the one before, dark behind the last of them. It was unlit, and people went over the wall. In one of four games with four players it had ridden up the stair, and nobody got past it for two minutes.
2. **The way** leads through the middle of the wreck, `edge(27, 12)`. The wreck has no collision, its planks are pushed aside by src/client/stage/siege. At (-779, -27) lies an island whose kerb stops a bus on the slope, so the way runs inside the bend there. A test player is home in about 50 s.
3. **Beside it:** whoever stands in the way of a driven bus throws himself aside, some later than others, spearmen not at all. Once it is through the wreck one of them holds on to the door for 11 s, or until it brakes hard or he is hurt.
4. **The group on the deck** comes by itself 6 s after the tower stands, unless the king's men stand in line at that moment.
5. **The driver counts** after every group. There is a line for every sum that can come about; "Eighteen" belongs to the ending.
6. **The first act** wakes only when somebody is seen or heard, or after 75 s. The horn is no beat any more, or the hint about the way would never come.
7. "And up" comes when the last arrow has landed. Four volleys, none in act `tower`.

