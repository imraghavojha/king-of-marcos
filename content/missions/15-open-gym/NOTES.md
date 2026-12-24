# Open Gym: how it is built

PLAN.md says what it is. This says where things are.

| File | What |
|---|---|
| `places.ts` | Ground of the acts and marks. `hall(u, v)` is a point in the courts, which stand at 45 degrees |
| `herd.ts` | Forty-four horses. Where each one is follows from its number, the way out and the seconds since they broke loose. Used by the simulation and by the picture |
| `ride.ts` | The big moment: the way through the building, four pens that carry the horses, eight steps |
| `works.ts` | The three jobs, doors, herd, line of riders, captain, banner. All memory is in saved counters |
| `index.ts` | The nine acts: stable, ready, stampede, ride, field, duel, officers, ridge, last |
| `lines.ts` | What is said |
| `src/client/stage/herd.ts` | Draws the horses, 36, 22 or 12 of them by tier, the nearest first |
| `src/client/stage/missions/15.ts` | Lanterns, dust, the groom, the banner |
| `src/client/stage/film/scenes/open-gym.ts` | Opening and ending |
| `tests/missions/gym.test.ts` | One test for each way it can be played wrongly |

**Built differently from the plan**
- There are 44 horses that run, not 200.
- The sprinklers and the goals on wheels are not there. The cart with a brick and the horses are.
- *A leg up* does not exist in the engine yet.

**The ride**
- Whatever stands on a piece of the course goes with it, vehicles too. So each horse stands in a pen nobody sees, its rider stays in the saddle with both hands free, and nothing in the engine had to change.
- The pens stay level. Tilted, the horses slide out of them on the ramps.
- The hooves must stay on the deck of the pool until its edge. If the pen sinks earlier, the deck holds the horse back and it falls out behind.
- `AT` holds the seconds at which the first horse reaches door, corner, pool, glass, grass and field. Steps, sounds and pictures take their times from it, so the way can be moved without touching them.

**The captain** is the finished boss in src/sim/bosses/rider.ts. The act ends when he is beaten or after two minutes, sooner for somebody he has already ridden down.

**Blanco:** both sets, hall and garage, have to be on, or the siege stair is missing. The soldiers' map ends at its glass doors, so the men inside are placed one by one in `house`.

**Rules that are easy to break**
- `heights` belongs to every act: whoever walks straight up to Holland has not won. Only the banner leads there.
- `officers` and `ridge` must not contain the field, or walking onto the grass would skip the charge.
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
- Men in it have `steady` = 4e9. `deaf()` takes them off the list of the lured each tick, or the engine walks them back to where they heard something.
- Led horses are vehicles with `held` = 0: nobody can get on, nothing pushes them. `release()` gives them back.
- `BROOM`, `spotOn`, `sweeps` are used by the picture too. Whoever moves the free-throw line in the opening (15.ts, "a man in an old coat") has to move `LINE`.
