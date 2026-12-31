# 5 · Still Water, as it is

Eleven acts, one lake, no fight that anybody wants. The acts are in `index.ts`, the hill door and the choir in `choir.ts`, the ballroom in `room.ts`, everything that listens in `quiet.ts`, the theatre in `house.ts`, what sleeps under it in `pit.ts`, the boardwalk in `walk.ts`, the sky ride in `cable.ts`, all distances in `places.ts`.

| Act | Goal | Kind of play | Ends when |
|---|---|---|---|
| shore | Follow the bell | walking | somebody has left the car park: to the hall, the slip, the boat or the water |
| coats | The boat key | pretending | the hill door is open |
| hall | Past the choir | sneaking, then the big moment | the ballroom has gone into the lake. It cannot be walked round: the key hangs in it |
| lake | Stop three bells, with one of their boats near | driving, sabotage | all three are still, by a hand on the clapper or because nobody is left to ring them, and the watch is content |
| sky | Not a sound | driving, silent | it has turned, and somebody has gone down |
| house | Follow the knocking, and do not be heard | diving, sneaking, rescue | the lake has carried them out |
| reeds | Over the water | sneaking, then running | somebody is over |
| far | The last lamp | talking | the old man has shown what he wants |
| ride | Bring them home | climbing, riding | the three are home and so are they, or nobody is left who could wind them back |
| call | Bring them home | signalling, listening | the last boat is on the sand. With friends it begins during `ride`, so little or nothing is left of it |
| lamp | Put it out | a decision | somebody has put it out |

**What is only here.** Noise is counted: motor above 3.4 m/s, shots, bells. It drains away when they are quiet. Over the limit come a warning, three seconds, then boats, and the second one from behind. Bells are a tool: pull one, and everybody goes there instead. A boat whose bell is still has nothing to steer by.

**The opponent** is a boat that searches, and one lamp that only follows. It keeps twenty metres, stops when they stop, and can be shot out for six seconds. After that it is five metres nearer.

**The reversal.** Over the light somebody rings a hand bell. The lamp behind them goes under without going out, and the hand bell and its boat are gone. From then on noise calls *it*, not boats, and it does not ask whose noise it was: ring a bell, shoot at the shore, and it takes the Brothers for you. On its way up it hits their own hull once, two seconds after it has turned: one certain price, early. After that it bumps three times before it takes water.

**Ways that work.** Through the hill door in one of their coats, or knock without one and meet the ushers. Three bells in any order, by hand, by shot, from the boat or swimming; past the boats that come to look at walking pace, by ringing one somewhere else, or by shooting them empty, which brings the next. Through the narrows by boat behind a bell that rings elsewhere, or under them, diving. Under the light over the benches (short, and under their lamps) or through the pit (long, dark, and something is lying there). Past what has woken up: swim slowly, or knock on the pipe and then be quick. Over the strings slowly, or cut them. Round the lake on foot: the bells stop by themselves, one after the other, and the old man asks all the same. His three men brought home, or his body: both ways the lamp can be put out. Nobody can be stranded: whoever swims for eight seconds without a boat gets an empty one, drifting. Whoever walks 140 m into the fog on foot comes out at the ticket booth.

**With two, three, four.** One steers and hears nothing but the motor. One looks down through the glass and is the only one who sees where it is after the turn. Two watch the fog. In `ride` some hang over the lake while the others keep the lamp for the skipper. More players bring other boats: marksmen on the watch boat from three on, one more searching boat for each. Never more health, and nothing needs two at once.

## The big moment
The floor tips towards the lake. A boat comes in and the lake follows. The six steps take about 49 seconds in the seed 0 recording (listen, gives, slides, flood, out, sinks). Seconds count from the start of the piece `room`.

| s | What happens | Where |
|---|---|---|
| before | Water knocks, dust falls in threads, a crack runs through the rows, squares of the tin ceiling drop. The choir hears it first: heads up, then a third falls, a third runs for the hill door, a third holds on | `warns`, `LETS_GO` |
| 1 | The roof light comes in, and a shaft of day with it. Its iron frame holds: light comes in and nobody gets out | `lid`, `hole`, `bars` |
| 4 | The lobby gives way under the lake side. The hill side hangs on, so the floor tips by 13 degrees. Chairs go first, tables, stacks and the piano on the bank, on both sides of the crew and never over them | `room`, `loose`; `terrace`, `footing` |
| 7–12 | Down the bank. At 10 the bay strikes the tour boat, which swings round and stays with its bow in the windows | `bay`, `barge` |
| 12–18 | The lake comes in through the bay, runs up the floor, and lifts them | `flood`, stage: `surge` |
| 18 | The frame gives. Whoever has his head at the ceiling beside the hole goes out with the water, everybody else at 21 | `bars`, line `glass` |
| 19–28 | Three of the choir climb out as well: one kneels, one lies, one stays at the hole with his arm down in it. From under the boards the others knock, further away each time. The roof lies a hand above the lake. Then boards of the dance floor come up under the hole and close it, and nobody falls back in | `saved.ts`, `raft` |
| about 25 | Something longer than the roof passes on the open side, low, for three seconds | `out`, `deep/passes` |
| then | Its wake lifts the roof and drops it. The end over deep water fills, a wash takes the crew off (`washed0` to `washed3`), and the torn end rises above the water. The swimmers have time to turn and see the windows before the final 4.2-second plunge. The three from the roof wade to the flat bank on the right and sit there as long as somebody looks at them | `sinks`, `saved.ts` |

The hill door jams, the wall behind is solid, and the lips of the hole can be caught only once the frame has gone. `wayOut` shows nothing until the water is there, because there is no way until then. The camera follows the projecting bay as the floor tips.

The floor comes down on the terrace of the hotel, with its railing and the stairs to the boats, and they go without rubble (`terrace`: its stones are five metres high, and what they broke into filled the hall); it goes on over the stump (`footing`), and at 10 it takes the boathouse next door along (`dock`). The lamps of the lobby go out with the drop, because the hall slides through where they hang. Ground, paths and bushes are left out inside its walls by `src/client/world/inside.ts`, a cut in the materials of ground, masonry and plants that only this mission has. The room is on the map of roofs while it moves (`roofMap`), or fog and sky would stand in it. Two trees of the bank stand in its way: it knocks them down in front of it (`hollow.ploughs`, vegetation/damage.ts). Tables, stacks, piano, bar and drums belong to the prop `bandstand` until it breaks, so nobody walks through them; from then on they slide (`loose`).

Whoever or whatever the lake takes goes down into it (`pulled.ts`: `pull` for a man, `founder` for a boat with its crew). Do not use `retire` where somebody can see it.

During `flood` the camera follows the surge across the floor to the bandstand. During `out` it turns towards the low end of the roof and the wake beyond it.

## The new parts, and why these
What was good stays the heart: the ballroom, the bells, the lamp that is no lamp. Each new part changes what one already knows.

- **The hill door** (`coats`). The coat was a small thing one could miss. Now it is the ticket: they let in who looks as if he had come out of the lake. Without one, the ushers answer the first knock in force.
- **The choir** (`hall`). Who leads them turns round every ten seconds, for three and a half. Kneel and one of them kneels there. Move, and he stops singing. The second time two chairs are pushed back.
- **The boats with the lamps** (`lake`). Two from the start, each with two men on deck. They steer by the bells: one that falls silent brings the nearest boat, and it goes round it for nine seconds with its lamp. Any louder noise does the same, and so does a motor above walking pace. So a bell is also the bait: ring one at the other end and the boat goes there. At the wreck the first one only stares and calls until somebody shoots or makes real noise, because there the crew cannot leave yet. Sunk or empty boats are not replaced by themselves: only the next noise brings one more out of the fog, nine seconds after it. The right answer to the watch means nobody comes to look.
- **The watch asks** (`lake`). After the second bell three strokes come out of the fog: is he still there? Now one has to ring the bell one has just stopped. Before, silence was always right. No answer, and they come.
- **The theatre** (`house`). The student who went swimming at midnight has been knocking for seven hours. Three boxes of air, and one swims it: crouch is down, jump is up, fourteen seconds. Their lamps go over the seats and have poles, and in the pit it is dark and something sleeps there. In the second box a hook comes through the lid and finds heads, so one ducks. It comes back over her box while somebody works at the grate. The third bell hangs right above: whoever goes up and rings it has the boats on their way there, and then it comes for them. Alone one ducks. The iron lies at the far end of the stage, nearer to the second box than to hers. Follow the bubbles to the iron and back. Hold for 1.5 seconds to pry open the grate. Then their own boat comes down onto it. It has not been hunting her, it brings her air and does not let her go: what one takes for the curtain is it. When it turns round, the lake goes with it, and throws them out at the boardwalk.
- **What sleeps in the pit** (`pit.ts`). After the first box of air the place where it lay is empty. In the second box the water lifts them, once: it has gone past. From then on it goes to noise, like everything on this lake: legs that kick hard are heard 19 m away, and two seconds after it has turned it can be there. It takes the breath down to five seconds, a bruise of 8, and lets go; then it wants nothing from anybody for twenty seconds, and nobody ever dies of it. Whoever swims at an even pace is never heard. The knocking one has been following is what keeps it busy: while she knocks it lies at the far end of the pipe and listens. Once somebody is with her she stops, and the thing is free. The pipe runs through all three boxes, so the crew can knock too: eleven seconds, for oneself or for a friend.
- **The boardwalk** (`reeds`, `walk.ts`, `reeds.ts`). The current throws them out at its foot, and the arrow leads up onto the planks before it leads anywhere else; before that the crew came out of the water twenty metres further on and swam past the whole of it. Four strings with bells, one man in the reeds at each. He goes along beside them on his stretch, up to his neck in the water, and stops half a second after they stop. Whoever walks he leaves alone. Whoever runs is heard: he turns his head, and two seconds later he pulls, and it fetches him first, together with the planks beside him. After that the others think about it for twelve seconds. A string that is cut calls nobody, so one can also cut them and then run. Three rotten planks. For the last forty metres every bell rings and nobody has touched a string. Then those who are left climb out behind them and want to get off the lake too, and the walk goes under behind the last one: it is as fast as he is, takes the others one after the other, and catches only who stops. A run, not a fight.
- **Two traps at the boardwalk.** Every place where the story takes them has to lie in the region of some act, or `hunt()` sends riders after them; for the current and the foot of the boardwalk that is `foot`. And the planks are of very different lengths: the shortest has 0.73 m, so whatever is worked out from the length must also hold for that one.
- **The sky ride** (`far`, `ride`). *Not in the brief.* The old man's lamp was a thing to be shot at and put out. Now he wants something: three of his men sit in a cabin over the lake that moves only if somebody gets into the other one. Halfway the rope slips, and both cabins hang side by side while it passes underneath, seen whole for the first and only time. Whoever pulls the lever waits for friends on the stairs, ten seconds after the last step any of them has come nearer; with two in it already, not for those still on the ground, who have the lamp. Then one depends on him to wind them back, and he does. Why this: the mission had no height and nobody one could take pity on, and the closing film (the lamp goes out, a second one lights up in the lake) hurts more after it. The town had such a ride over this spring once.
- **The last one** (`call`, in `call.ts`). *Not in the brief.* They have come to put the lamp out, and somebody still steers by it: the old skipper, who has been taking people across all morning. He knocks, and it has to burn. A small bell rings, and it has to be dark. After the second bell he stops knocking, because the lake has begun to listen. The third bell is taken in the middle of a stroke, four seconds in, and he lands in the silence after it: loud gets taken, here too, and by nobody's hand. "Put it out" weighs something.
- **Both at once** (`meanwhile` in `cable.ts`). With friends he is heard before anybody has climbed up. Whoever stays below has the lamp to himself while the others hang over the lake. The clock of it stands still while nobody is below, so whoever goes up with everybody misses nothing and gets twelve seconds to climb down before the first bell; so does somebody alone.
- **One voice at a time** (`talk.ts`). A sentence waits until the one before it can have been read, and is dropped if its moment is over. Nobody speaks from the turn of the light until four seconds after it, while the whole creature passes below, or between the last bell and the landing. After every stroke of the big bell everything else keeps quiet for five seconds.

**It is met before it is seen:** the lamp that follows (lake), the back past the roof light (hall), what breathes in the pit, the curtain that wakes, the planks. Whole only from the cabin.

**The curve.** Up to the big moment at two and a half minutes, down to nothing on the water, a slow climb through the light into the theatre, one short run at the end of the walk, and then height and silence. Danger here is mostly a thing and not men. The tool counts men, so its red line stays low.

| Straight through | before | now |
|---|---|---|
| minutes | 4:01, 4:05 with seeds 1 and 2 (6:57 on the Mac) | **9:42, 10:21, 9:49, 9:20** with seeds 1 to 4, none helped on; 10:36 to 11:41 before the critic's cuts. With the slower gait (1.6, 3.5, 6 m/s) 14:00 with seed 1. (`tools/lab/shape.ts`, in the container; not measured on the Mac) |
| acts | 5 | 11 |
| kinds of play | driving, sneaking | pretending, sneaking, driving, sabotage, diving and rescue, escaping, talking, climbing and riding, signalling |
| longest of one kind | the lake | the theatre, up to 2:35, by the list of kinds in shape.ts |
| longest silence | 6 s, 4 s | 20 s, 19 s, 30 s, 21 s with seeds 1 to 4 (cabin, theatre). On purpose: 22 s without a word while the lamp behind them goes under |

**Under water** also at the first two bells and in the narrows: nobody sees whoever is down there, so one can come up behind the men who ring, or pass below the two boats. Without hurry the way over the seats takes 67 % of a breath, the one through the pit 81 %, from her box to the iron and on to the air 61 %.

Nobody can be lost: a pole takes 16 health, the hook 10, and never the last, whoever stays in a box is swept after the others, whoever falls off the walk finds landings or a wave, whoever jumps out of the cabin is not waited for.

## Life
Ten small situations, in `life.ts`. It is seven in the morning on New Year's Day. Each runs without anybody, none is needed, and none of these seven men begins a fight.

| | Where, and why | What goes on | Use it, or spoil it | What stays |
|---|---|---|---|---|
| 1 | Ticket booth. She came for the early shift, and then the lake was full of lamps | Every 24 s the shutter lifts by a hand and somebody looks at the lake. Whoever comes near: light out | Knock once: "We open at ten." Twice: a hand and a bandage. A shot: the bolt | Ten seconds after the last of them she lights her lamp again |
| 2 | Shore. At midnight eight people went for the New Year's swim | Nothing any more. Eight pairs of shoes, one kicked over, wet steps past them to the cars, long ones | Two bottles. On the lake a bottle is a noise somewhere else, and boats go there. After the turn it is something else that goes | The shoes. They all got away |
| 3 | Grass before the hall. Yesterday he gave one of them a crust | A Brother walks his round with five birds behind him. He turns, finger on his lips, they stop, he goes on, they come | Take the bread: they follow you, and scold at every stranger within 17 m. Run at them or shoot: up they go, and the pier looks there | He walks on alone, and stands easier |
| 4 | Cloakroom in the hall. A sign says wet coats are to be handed in | One takes coats and writes them down, one brings his and fetches it again | Take one and wear it: the guards at the stairs and on the pier take you for one of theirs, until you shoot, strike or swim. Each needs his own. A shot: he is behind his counter | The hook is empty |
| 5 | End of the jetty. Somebody has to know how deep it is before the boats go out | He lets a line down, six knots. It goes taut, and runs out of his hands. He takes a longer one | Haul it up, five seconds, faster for two: at the end a swimmer's telephone in its bag, still lit | He never lets one down again. He looks at the water |
| 6 | The jetty beside the boat. He came up out of this lake, and the one who went before him did not | Two cups. He drinks his, pours the other into the lake, and a ring comes back | Drink the second one with him: 25 health, and he looks up to where the key hangs. Shoot him: a lantern and two cups | The second cup stands beside the last lamp |
| 7 | A fourth bell, off the way. The skipper could not bear it, rowed out and wrapped his coat round it | It thuds every seven seconds, and the coat slides. After two and a half minutes it falls, the bell rings, and boats go to it | Take the coat: over your motor it is quiet up to 5.3 m/s instead of 3.4, and later the bell can be rung. Shoot it: it rings at once | A bell that is free |
| 8 | North side of the lake. Forty years on the glass boats. Since three he has been taking people across, one at a time | He poles, listens, poles on, lies flat when one of theirs is near, puts somebody ashore, goes back for the next | Come slowly and he waits, gives something for wounds (40 health), and says whose coat it is. Come loud: he is in the reeds | His kayak and a blanket on the far bank |
| 9 | A log beside the light. They live here | Six turtles in order of size, all looking to the same place in the water | That is where it is. They go under when it comes near, or when there is a noise | They come back when it has gone |
| 10 | Shallow water on the far bank. Whoever cannot swim does not get into a boat, and he is afraid of the water he came out of | One teaches another. In to the hips, back, in again, and every fourth time he floats | Give him the blue ring: he floats, and the men on the pier sit down for it. Hurt one: the other first looks after him, and is angry six seconds later | A Brother in a swimming ring |

Three from soldiers' days (3, 4, 10), two from the town (1, 8), two from last night (2, 7), two that warn (5, 9), one that is only strange (6). The light one is 3. In `far` the pier can now be passed without a shot in two ways.

And when the room goes down the hill, everybody of theirs who did not go with it stops and looks after it, spear or tray in hand. Nobody up there has ever seen a house do that.

**What their hands do** is in `hands.ts`, with the engine's gestures. The slow one sweeps up after a New Year's party. The men before the tanks pray, the rows upstairs kneel, and get up when the room begins to move. One on the stairs empties his boot for ten seconds of every thirty-eight. The guest carries his wet coat over both arms, there and back. The sounder hauls hand over hand, and steps back when it is taken from him. He who poured the cup into the lake waits on his knees for the answer. The pupil backs out of the cold, and when he floats his teacher cheers. The second man on the last pier naps. The keeper holds something small up to his lamp. The three who come home cheer. Whoever is startled needs his time to get up: that is the chance the sleeper and the boot give.

## What I studied, and what was taken
- **Uncharted 3, the cruise ship.** The environment moves while one is on it, and turns on its side in the middle of a fight; it is simulated and played, not shown ([PlayStation Blog](https://blog.playstation.com/2011/06/06/uncharted-3-drakes-deception-e3-2011-preview/), [CGW](https://www.cgw.com/Publications/CGW/2012/Volume-35-Issue-2-Feb-Mar-2012-/Drakes-Deception.aspx), [Naughty Dog at GDC 2012](https://www.naughtydog.com/blog/naughty_dog_at_gdc_2012)). Taken: small things slide first, the floor becomes a wall, glass overhead is danger and then the way out. I found no source with exact seconds for the ballroom itself. The seconds here are our own, from what the seven players in the lab could follow.
- **Silent Hill 2, the walk down.** It is long, nothing keeps you there and nothing happens, and that is the point ([Unwinnable](https://unwinnable.com/?p=49300), [GamesRadar](https://gamesradar.com/silent-hill-opening)). Taken: one minute, one sound beside you, no enemy.
- **Dark Souls, Ash Lake.** Water without an end, trunks standing in it, no music at first ([Giant Bomb](https://giantbomb.com/wiki/Locations/Ash_Lake), [Barzan](https://medium.com/@Doshmanziari/worlds-worth-believing-in-on-demon-s-souls-and-dark-souls-8414cb8b9a8e)). Taken: three upright shapes with one lamp each, and nothing between them.
- **Dead Marshes.** From the film as remembered, without a source: faces under the water that look up, and lights one should not follow.

## Differences from PLAN.md
- The key hangs in the ballroom. In the plan one could take the boat at once and never see the hall, and so miss the big moment.
- No terrace, no boat house: the hall that stands there has neither.
- The four boats that leave for the shore after a shot are boats of the lake, and are missing there later, as planned.
- `phone: false`: nobody rings in a mission in which noise calls something.

## Not known
Nobody has swum the theatre with his own hands yet. No bot has shown whether one sees enough down there, whether one finds the box without the arrow, or whether anybody guesses that crouch is the way down: the one who lies over the light for three seconds hears "Head down, and kick", and no screen names the key. Bots show that it works and that nobody can lose the moment. They do not show whether it is frightening, whether a minute of fog is long or boring, or whether anybody grasps by himself that noise now calls something else.
