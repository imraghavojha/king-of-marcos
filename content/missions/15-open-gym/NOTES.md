# Open Gym: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts and marks. `hall(u, v)` is a point in the courts, which stand at 45 degrees |
| `herd.ts` | Forty-four horses. Where each one is follows from its number, the way out and the seconds since they broke loose. Used by the simulation and by the picture |
| `ride.ts` | The big moment: the way through the building, four pens that carry the horses, eight steps |
| `works.ts` | The two jobs, doors, herd, line of riders, banner. All memory is in saved counters |
| `field.ts` | What the stampede has done to the cavalry, and their captain: how he comes, waits, is thrown or rides away. His four pens |
| `home.ts` | The ride up to Holland, an hour later |
| `words.ts` | Who may speak and when. See "One voice" |
| `index.ts` | The nine acts: stable, ready, stampede, ride, field, duel, officers, ridge, last |
| `lines.ts` | What is said |
| `src/client/stage/herd.ts` | Draws the horses, 36, 22 or 12 of them by tier, the nearest first |
| `src/client/stage/missions/15.ts` | Lanterns, dust, the groom, the banner |
| `src/client/stage/film/scenes/open-gym.ts` | Opening and ending |
| `tests/missions/gym.test.ts` | One test for each way it can be played wrongly, and who speaks when |
| `tests/missions/ground-15.test.ts` | The hollow below the gym and the road home, on the real ground |
| `PROOF.md` | One game before and after the critic, second by second |

**Built differently from the plan**
- There are 44 horses that run, not 200.
- The sprinklers and the goals on wheels are not there. The cart with a brick and the horses are.
- *A leg up* does not exist in the engine yet.

**The ride**
- It begins within 11.5 m of the four with saddles (`horses`), not at the door of the hall: from there they are small, and the men at the desk stand beside whoever comes in.
- Whatever stands on a piece of the course goes with it, vehicles too. So each horse stands in a pen nobody sees, its rider stays in the saddle with both hands free, and nothing in the engine had to change.
- The pens stay level. Tilted, the horses slide out of them on the ramps.
- The hooves must stay on the deck of the pool until its edge. If the pen sinks earlier, the deck holds the horse back and it falls out behind.
- `AT` holds the seconds at which the first horse reaches door, corner, pool, glass, grass and field. Steps, sounds and pictures take their times from it, so the way can be moved without touching them.

**One voice.** The screen shows only the newest sentence, for 1.5 s and 55 ms a letter. So nothing in this mission uses `lines` as an action any more.
- `word(id, when, keep)` is a beat: the sentence comes once, while `when` is still true, and only if the one before it has been read. If that takes longer than `keep` seconds it is not said at all. An order therefore cannot come after the thing has happened.
- `tell` is the same from inside a hook, `shout` does not wait: only warnings ("Get off the floor!", the casks, "Oh no.") may cut somebody short.
- `remind` is the nudge of an act. It names what is still left, twice at most, and never what is done.
- What has been said is kept in the checkpoint: nobody says it again to somebody who has fallen.
- `hear` runs before the beats of each act and `speak` after them. A new act needs both, or its sentences stay in the queue.
- Leave the first four seconds of a new picture without a word.

**The field.** If the herd has gone over it, seven seconds (`REST`) in which nobody attacks: three knights run after three horses, one sentence. Then the charge, in three passes (`passes.ts`), about a minute with their captain:
1. A line forms 99 m away where one can see it, as soon as somebody is within 75 m of the middle of the field (`SEEN`), or after 45 s: it does not ride at an empty field. A trumpet, 1.8 s in which nothing moves, and it rides through. The ground shakes harder the nearer it is. They bear round after whoever runs, until they are 34 m away, and from there on one can get out of the way.
2. They wheel, divide, and come from the left and 1.7 s later from the right.
3. Their captain, alone (`field.ts`, the act `duel`).
A hit is 20, once in each pass, also when it comes from two sides, so whoever stands still for all of it lives. From knee to knee it is 3.3 m, and a horse takes 1.7 of them: between two of them there is room. Timber stops a horse: stand behind one of the four racks, and at most two riders in each pass are thrown (`refuses`), and the horses are yours. Nobody fights on the way, the riders are led (`rides`, `gallops`). It is not the stampede: that one runs with the player, this one runs at him. There is no ditch on this field, although the order asked for one.

**The captain** is the finished boss in src/sim/bosses/rider.ts. Three ends, each with its sentence: his horse is frightened twice and somebody holds her or sits on her; he is shot; or a hundred seconds are over (70, 45, 24 for whoever he has ridden down before) and he turns round and rides home. Until `rider()` is called he stands like a statue: `captain()` uses that on purpose.

**The ride home.** The banner is the end of the fighting. An hour is left out, and with it the way down through the house: everybody sits on a horse behind Blanco Hall, the hill in front. Nobody there fights. It takes 23 seconds. It begins beyond the low wall at z = 97, which stops a horse, and the arrow lies first on the bend (`BEND`) and then on the hill: straight ahead are gardens.

**Before Blanco.** `housed()` asks for a roof over somebody's head. The outline alone (`indoors`) reaches a metre beyond the south-east wall. `homewards()` sends everybody home who is still awake on the field, or groups from the streets behind the gym come after the players. The act saves 75 m before the door, and again in the house.

**Below the gym** is a hollow without a way out. `lift()` in `home.ts` puts whoever has fallen into it back on the floor after two seconds.

**Blanco:** both sets, hall and garage, have to be on, or the siege stair is missing. The soldiers' map ends at its glass doors until one of them is open. `officers` opens three, see "Officers".

**From others**, from memory, no frames and no code
- *Uncharted 4*, the drive in Madagascar: after the big chase one breath and a joke, and the chapter is over within minutes. That is why the field laughs and the ride home has no fight.
- *Red River* and every western since: the hero does not walk back through the house. The film cuts, and he is on a horse in the evening.
- *Shadow of the Colossus*: nobody explains the weak place before you have seen the animal flinch once. `shy` comes at the first rear and not earlier.

**Rules that are easy to break**
- `heights` belongs to every act: whoever walks straight up to Holland has not won. Only the banner leads there.
- Every act waits for the one before it (`enter: 'done'`). Nobody reaches `field`, `duel` or `officers` by walking there: the ride and the captain wait, and the banner's rope cannot be cut before `officers`.
- The herd takes the front if it is open, then the first open door, and otherwise breaks the arcade gate. Only through the front does it cross the field, and then it rides down its own cavalry. Survivors run after 33 s.
- `last` is one second in which nobody can fight. Without it the player was killed during the ending and the mission started again.
- `film/stampede` gives the player back after 4.5 s, before a horse can reach anybody.
- The two seconds between the noise and the herd are the point of the whole act. Do not shorten them.
- Door panels are found by place, because their numbers change with every build of the gym.

## Life

Ten small situations after docs/LIFE.md, in `life.ts`, drawn in `src/client/stage/missions/15-life.ts`, tested in `tests/missions/life-15.test.ts`. Nobody needs any of them, none has a goal or a word on the screen. The first four run from the first second (the broom from second 16, when the opening gives the groom back), the others from `duel` on, the lantern from `officers` on.

| | Where | Cause | What goes on | What one can do | What stays |
|---|---|---|---|---|---|
| Broom | Courts, free-throw line | One does not leave a hall like that | He sweeps it end to end, a horse sees to it that he begins again. 50 s | Sweep the last metre with him: he takes the bar off the front doors and goes home. Step on the line: he begins again. Alarm: he drops it and runs | A clean line, the broom at the wall, the front open. Through the front the herd rides down its own cavalry |
| Rome | Cardio deck, treadmill at the front windows | A vow | A pilgrim walks to Rome, a clerk writes down the miles. 42 s | Stop the belt: he has arrived, and men on the weight floor come to look. Shoot: he falls off and both run | The strokes on the deck, his boots |
| Mare | Yard behind the gym | Colic. She must not lie down | A student of the town leads her in circles since last night, her groom watches. 60 s | Hold the rope for seven seconds: she is well. Shoot: she stands for five seconds | The mare. Healthy, she waits at Read Street with a first-aid kit when the officers' act begins |
| Goal | Near corner of the field | "Guard the goal" | He guards it, knocks at both posts, looks into the net. 40 s | Relieve him: he leaves his poleaxe and goes. Walk round it: free. Walk through it: he calls halt, and whoever pushes him has a fight | The goal, the ball, the poleaxe |
| Beds | Blanco, top floor, the hall of eight | Three snore | The fourth goes from bunk to bunk and turns them over. 40 s | Tie the laces in the row of boots: after a shot only one comes, the others fall over them and go. Otherwise all four | The strokes on the floor |
| Wall | Blanco, garden floor, two rooms with one bath | They were in the wrong rooms when the army moved in | Two students knock through the wall and count the guards. 34 s | Knock: he goes round through the bath to the other one. Shoot: silence for fourteen seconds | A first-aid kit, two lists of strokes |
| Window | Blanco, garden floor, and the grass below it | He broke his leg under his horse | His groom leads her under his window, and he raises his hand. 40 s | Bring him water: the horse is yours. Shoot: he shouts, the groom runs | The horse |
| Laundry | Blanco, cellar | The dryer | The armourer holds up what became of the old war banner. 44 s | Pull with him: it tears and he goes home. Stand there: he points at the dryer. Shoot: under the bench, then away | Ammunition. When the great banner is down, the small one hangs in its place |
| Stake | Road up to Holland | Its rider fell yesterday | His helmet on a stake, and his horse does not leave it. 48 s | Take the helmet: she comes with you. Shoot: she runs and comes back | The stake and the candle |
| Lantern | Kerb at the bend below the ridge | Nobody knows | A man sends five beats to Old Main, and the tower answers two. 24 s | Send it yourself: it gives all five back, and he goes. Shoot: he runs, and it answers all the same | The lantern |

- All memory is in the saved counters under `life/`, `at/life/` and `n/life/`. The clock of each is `life/<id>/from`.
- `life()` calls the engine's `gestures()` in every tick. Without it whoever prays or sleeps never gets up again.
- Men in it have `steady` = 4e9. `deaf()` takes them off the list of the lured each tick, or the engine walks them back to where they heard something.
- Led horses are vehicles with `held` = 0: nobody can get on, nothing pushes them. `release()` gives them back.
- `BROOM`, `spotOn`, `sweeps` are used by the picture too. Whoever moves the free-throw line in the opening (15.ts, "a man in an old coat") has to move `LINE`.

## Officers

The act in Blanco Hall, in `blanco.ts`, drawn in `src/client/stage/missions/15-blanco.ts`, tested in `tests/missions/blanco-15.test.ts`. Outside it is a fight. Inside it is a house at dinner, and as long as nobody shouts it stays one.

**How it goes.** A ride of 190 m behind men who run home. The lawn, a fight of under a minute, or round it. Then the house, quiet or loud. Then six seconds at the rope with everybody on their way up.

**Their plan.** The officers knew this day would come and wrote it down (four sheets on the third floor, in the room of the clerk). It has five sentences, and each of them is a hole:

| Their sentence | What they do | The hole |
|---|---|---|
| The boy rings the bell | He nods ten seconds, looks six. Whoever he sees, he runs for the bell | Take the hammer, and he has to run up two floors. Stop him, and nobody rings. Ring it yourself, from where you are not going |
| The watch takes the stair that is loud | Three to seven men at its head, casks down the open well | There are two stairs and one watch. A shot, a bottle, a pane of glass moves them, five seconds later |
| The mess holds the door, the lawn holds the grass | Three under the gallery. The rest stop at the doors | Whoever is in has nobody behind him |
| The third stair is closed with pans | Two strings across the builders' stair | Walk, and nothing rings. Or cut them |
| Whoever puts the light out is found | Two go to the switch with a lantern | Then there are two fewer upstairs, and nobody sees further than four metres |

**On the stairs** (`stairs.ts`), once everybody is awake, with the same men:
- Two of the watch wait one floor lower with the cupboard of the mess. It creaks for two seconds, goes down the last flight before the third floor and breaks on the half landing. 24 and a push for whoever is on that flight. Back round the corner, and it was a noise.
- The levy shuts the door to the roof and holds it with his weight. Leaning on it for 2.6 s opens it (two are faster), so do eleven shots through the wood, or a charge. It moves with every push and springs back, so that one sees a man and not a lock. He gets tired and does not recover: when he did, whoever fell down the stair or had to fight in between never got through, not even the control of the lab (0 of 7 games finished).
- He falls on his back and asks for his life. For five seconds the men at the mast wait how that ends. Let him go, and he runs over and says so, and all of them go down on their knees. Shoot him, or shoot at them, and they fight.
- Whoever has a pose is passed over by the engine, also when he falls. That is why his fall is made by hand in `keeper`.
- The marker (`before`) lies in front of the door as long as it is shut, and on the threshold for whoever is through. Behind the shut door it made people push at the wall next to it.
- `handrails`: a rail on the inner side of every flight of both stairs. Somebody who looked at the marker and not at the steps walked into the well, four floors. At the top one more rail closes the landing above the last flight (`heads`); there it was open for 1.75 m.
- `inHut`: on the last landing one is not on the roof yet. Without it the watch ran to the mast and nobody held the door.

**The ways up.** Each one works alone and needs one idea.

| | Way | Idea | What is against it |
|---|---|---|---|
| 1 | Front stair (west), from the open portal | Wall side, out of the well. Quiet: while the levy warms his hands (16 of 27 s) | The watch, casks |
| 2 | Back stair (east), from the back door with the keg | Be loud in front and go up behind: bell, bottle, or a friend | One floor lower down, longer |
| 3 | The light: the main switch in the cellar | In the dark the watch is two men short | They come down that way |
| 4 | Builders' stair (north end), from the laundry | Slowly | The strings |
| 5 | Lower chest, balcony, the captain's open door | Climb while the man on the roof is at the fire (57 of 91 s) | He leans over |
| 6 | Their own stair at the south wall | It stands on six legs. Go up while its head looks at the fire, or shoot a leg away: everybody runs to look | Then it is gone |

**Rules**
- Everything is in the saved counters under `hall/`. Clock of the bell `hall/bell`, of the watch `hall/post/at`, of a cask `hall/cask/<side>/at`.
- `awake` is somebody who fights with the engine's own head. `ours` is somebody who lives here (pose). `rise()` turns the second into the first, `watch()` turns him back after six seconds without anybody in sight.
- A cask falls down the middle, reach 1.55 m. The stair is 1.7 m wide round it: at the wall one hears it and nothing else happens. Five on each stair, then they have none left.
- What carries: a jog 5 m on the same floor, a sprint 10, a bang 30 and more, one floor up or down half of it. Walking and crouching carry nothing. On a stair every step goes up the well. Numbers come from `src/shared/gait.ts`.
- The house's own flights hold 3200 in this act instead of 352. With 352 two shells at the men on the landing took a flight away, and the way up with it: that is where the machine stayed. A charge still brings one down, and then `beacon` shows the other stair.
- The act saves once, a second after everybody is inside (`hall/saved`). Whoever falls on the stair begins again in the lounge, not on the field.
- `beacon` leads floor by floor, first to the stair, then to the next landing. A light three ceilings up says nothing about where the stair is.
- The three doors are opened as broken panels in the first tick. That also gives the soldiers' map the whole house: without it nobody inside can walk.
- The bell cannot stand in the kitchen, where it would be prettier. The soldiers' map does not reach it.
- The act is `quiet`: no groups by chance, no reinforcements. Whoever stands on the lawn stands there because their plan says so. With them the machine fought up to four minutes on the grass before it saw the house.
- It begins on the field, 190 m from the door, after a duel that costs every round. So `respite()` sends whoever is still there home for good, and puts two boxes of ammunition and a horse next to each player. Only for those who are more than 90 m away. The men of this act stay (`HERE`): the captain falls 107 m from the first of them, and they ran as well.
- The first group stands on the slope where the ways from the field and from the captain meet, the second at the first fire, 15 m beside the way (with three and four players nearer to the door, see below). When they stood on Read Street and in the middle of the lawn, the way up from the field had 26 to 44 s with nobody within 25 m.

**Three and four players** (`reserve.ts`; with one or two nothing in it runs). One game with four, seed 1, before it was changed:
- `officers`, 52 of 118 s dangerous, five near in 5 % of it: two riders stand in the portal against the four of the door. The six of `colours` sit at their fire 26 m off, `readmen` on the slope behind them, the watch behind each other at the head of the stair.
- `ready`, `stampede` and `ride`, 138 s dangerous, five near in 4 to 15 %, but within 25 m in 86 to 100 %: they are there, on the yard, and are shot on the way in. 17 blows begun, one hit.
- `duel`, 66 s dangerous, never five near: it belongs to the captain and stays as it is. So does the charge in `field`.

What moves: `colours` stand in the corner between the portal and the east wing (`CORNER`, 11 m from the door, unseen from it). Whichever group wakes first calls the nearest other one after 1.5 s and the last one, from the other side, after 9 s (`lawn`). Those of the watch without a task of their own wait round the landing of the third floor and rise together (`landing`). The men are the same and so is their number.

**From others**, from memory, no frames and no code
- *Dishonored*, Lady Boyle and the brothel: several ways into one house, each with its own idea, and the reward is that the front of the house never learns of it.
- *Hitman*: a guard who is not sure yet (`notices`), the bottle, and that a noise takes one man away and not all.
- *The Raid*: a house whose upper floors know that you are in it, and that they are waiting is worse than that they come.
- *Die Hard*: open shafts, floors that are being built, a plan on paper that has a hole.
- *Left 4 Dead* and *Half-Life 2*: the open door is lit and the closed ones are not. The porch lamps, the keg and the light on the captain's balcony do that here.
- *Home Alone*: pans on a string. Nobody has to explain them.
- *Donkey Kong*: a barrel one hears before one sees it, on a way one knows.
