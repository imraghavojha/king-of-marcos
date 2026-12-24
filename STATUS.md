state: working
step: length and shape: build merged, measuring the curve before anything is built
## Take over
- `content/missions/10-epiphany/` (new: `life.ts`, `cast.ts`)
- `content/missions/SIGNALS.md`, section 10 only
- `src/client/stage/missions/10.ts`
- `tests/missions/epiphany.test.ts`

`build` is merged (8e9ab0e). One test of yours needs one line, see "Needs from others", first point.

**The ten**, one line each with cause, course, what one can do and what stays: `content/missions/10-epiphany/NOTES.md`.
Snowman with a helmet (your seed) · chalk on the five doors · king of the bean · two watches, one asleep · the grocer and the pavement · the candle in the rear window · eleven knotted coats · the tree she was taken from · bread at the window · forty candles.
Two of them say something about the mission: the strokes on a door are the true number of men behind it, and whoever finds the bag under the coats hears why one of the forty does not answer.

**Found on the way, and mended**
- A quick crew reached the dome while the mast was still slipping outside, so the moment ended before it was over. The ring waits for the mast now, two seconds at most.
- The falling ring could push a player into the floor of the hall, and there he stayed. He is set beside it.
- The boards of the east door would have been a way round the whole evening. They come off only once the dome is open, then they are a way round the judge.
## Tested
**`npm run lab -- 10 --seeds 3 --minutes 3 --budget 800`** (I gave it 800 because a run before had reached only 20 games in 300. It needed 236 s.)

```
10-epiphany
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
control                   1 of 1                       0     25      7.7   
moment, plays along       1 of 1                       0      0      0.0   
moment, looks away        1 of 1                       0      0      0.0   
moment, runs back         1 of 1                       0      0      0.0   
moment, stops             1 of 1                       0      0      0.0   
moment, shoots elsewhere  1 of 1                       0      0      0.0   
moment, goes down         1 of 1                       0      0      0.0   
wanderer                  3 of 3                       0     35      2.5   
jumper                    3 of 3                       0     25      3.0   
moment, stays behind      1 of 1                       0      0      0.0   
sitter                    3 of 3                       0     27      2.8   
runner                    3 of 3                       0     28      2.6   
vandal                    3 of 3                       0     29      3.0   
backtracker               3 of 3                       0     29      3.1   
driver                    3 of 3                       0     28      2.6   
speedrunner               3 of 3                       0     24      4.8   
pacifist                  3 of 3                       0     29      2.7   
trespasser                3 of 3                       0     32      2.2   
pair                      3 of 3                       0     36      3.4   1
  1  soldiers stacked    houses                      1 games   two men in one place for 3 s   (-191, -24, 652) 0:19 pair 2

41 games, 176 minutes of play in 236 s (734 s of computing). Lists: content/missions/<mission>/LAB.md
```

41 of 41 finish, nobody by accident, nothing quiet, no moment missed. The run before this one, on the first version of the ten, found four lines: a crash, a missed moment, a player stuck in the floor. All were real and are mended.

The one line left is not one of the ten. Replayed from its recording: #548 and #549, group `houses/street`, guards of the population who set out on their round and walk into each other. On the merged `build` without my work the lab had two other lines, 42 KB/s for `pair` and two men stacked at (-180,-25,713) in `names`. Neither came back in these 41 games. I have not looked for the cause of either.

**`npm run lab -- moments 10 --draw`**

```
10-epiphany
plays along       saw it  deck 2,22,4 100%, mast 0,58,0 88%, mast 0,60,-2 100%, bridge 2,2,0 100%
looks away        saw it  deck 2,22,4 100%, mast 0,58,0 79%, mast 0,60,-2 100%, bridge 2,2,0 100%
stops             saw it  deck 2,22,4 100%, mast 0,58,0 98%, mast 0,60,-2 100%, bridge 2,2,0 100%
runs back         saw it  deck 2,22,4 99%, mast 0,58,0 78%, mast 0,60,-2 100%, bridge 2,2,0 100%
shoots elsewhere  saw it  deck 2,22,4 100%, mast 0,58,0 100%, mast 0,60,-2 100%, bridge 2,2,0 100%
goes down         saw it  deck 2,22,4 100%, mast 0,58,0 65%, mast 0,60,-2 100%, bridge 2,2,0 100%
stays behind      saw it  place -178,-23,728 82%, 2nd: place -178,-23,728 100%
```

**What the ten cost:** about 0.1 ms a step (one player, standing, 45 s, each measured twice against the untouched mission: 0.31 to 0.41 without, 0.40 to 0.51 with).

**Tests**
- `tests/missions/epiphany.test.ts`: 45 of 45. New: all ten run for 150 s without a player, nobody in a wall, nobody still for more than 35 s but those who sit or sleep; one for each of the ten with its ways to use and to spoil it; one that stands beside each of them and looks at what is drawn; one for the ring. The one for the ring was tried without the two repairs and fails without either.
- `every-1` to `every-8`, `film`: all pass.
- These fail, and the same ones fail on an untouched `build`: `all` (1, 11-last-mile), `stage` (5: 12-quiet-floor, one about the blackout, three that need `assets/built/characters/people`), `c-signals` (3: missions 01, 04, 11), `c-game` (5).
- `tests/sim.test.ts`: 2 of 2. The rest of `tests/sim` I did not run again; nothing in `src/sim` is changed.
- `b-game` "10 both ladders": this one is me, see below.

**Not tested:** nobody has seen any of it. The snowman is made of three light bulbs, the chalk of thin light bars, the coats of shawls. Whether they read as what they are is reasoned, not seen.
## Pictures, please
Hour 17.7, light snow. **First the film of 60 s in which nobody shoots.** Four cuts of 15 s from the start of the mission, seconds are those of the mission's clock:

| Cut | Second | Camera → target | What I want to know |
|---|---|---|---|
| A | 33 to 48 | (-219.5,-21.9,637) → (-226,-22.6,631) | The officer looks round and straightens the helmet. Is it funny without a word? |
| B | 36 to 51 | (-165.2,-23.9,662) → (-168,-24.6,658.4) | Is a pint measure on his head a crown? Do all drink when he drinks? |
| C | 4 to 19 | (-211,-22.6,681) → (-216.5,-23.2,675.6) | A man sweeps, another one lifts his feet. Does one see that this is every evening? |
| D | 55 to 70 | (-173,-24.6,746) → (-177,-25.1,740.9) | Candle after candle, then the wind at 66. Does it hurt a little? |

Then five pictures:

| Second | Camera → target | What I want to know |
|---|---|---|
| 42 | (-176.6,-22.9,670.6) → (-178.7,-23,667.3) | Can one read C + M + B and count two strokes? |
| 34 | (-209.3,-22.3,639.5) → (-209.2,-18,648.3) | Candle in the window, a hand round it (32 to 39)? |
| 20 | (-222,-13.6,667) → (-231,-14.6,669.5) | One asleep, one awake, one made of a staff |
| any | (-184,-25,746) → (-188.5,-22.5,737.6) | Does somebody climb this without being told? |
| any | (-152.5,-24.6,703.5) → (-158,-25,698) | A tree that stops half way up |

Still open from last time, the big moment:

| Step | Camera → target | When | What I want to know |
|---|---|---|---|
| 1 | film, own eyes, from act `star` until `court` | the whole moment | Does somebody who knows nothing go to the roof? Does one understand that the mast is the way? Is there one second in which one does not know where to look? |
| 2 | (-151.5,-20,667.3) → (-160,-20.2,665.2) | act star, at the start | Is the plank off the balcony seen? |
| 3 | (-184.6,-15,653) → (-183.5,-8,672) | `star/on`, 6 s later | Is the star large and warm, on a mast that is real steel? |
| 4 | (-146,-12,684) → (-180.3,-10,694) | film, `mast/struck` to `mast/lies` | Does it fall with weight? Does its tip go into the dome, not through a wall beside it? |
| 5 | (-203,-13.6,666) → (-184,-10,700) | 3 s after `mast/lies` | Does it lie on something at both ends? Any gap? |
| 6 | (-181.6,-10.4,729.6) → (-177.5,-11,726.5) | `bridge/creaks` | Star, planks and ring: one thing that can fall, or parts that float? |
| 7 | (-179.6,-23.6,721.6) → (-178.5,-22.6,727.8) | `ring/lands`, from act `court`, straight through the door | Is the fall worth it from down here? |
| 8 | (-199.5,-13.7,668.8) → (-187,-24.2,700) | act 2, 5 s after a name | Are 380 people one silent crowd? Is the pin over the stage noticed? |
| 9 | film, (-190,-11,669.5) → (-184,-25,694), 10 s | from the shot at the pin | A breath of silence, then a wave outwards? |
| 10 | (-196,-22.5,690) → (-185.4,-23.8,698) | act names, she reads | A row of people who listen, or a queue? |
## Needs from others
**The lead, before you merge:** `tests/missions/b-game.test.ts:105`, "10 both ladders carry a player between street and roof". It walks through *all* ladders of mission 10, and the rope of coats is a third one that ends at a window on the first floor, not on a roof. One line: `for (const l of m.ladders!.filter((q) => q.id !== 'coats')) {`. My own test climbs the coats and goes in at the window. Not my file, so I have left it.

**Residents** (`people.ts`)
- a boy of about twelve of the baggage train, coat too large (now a looter of full size)
- an elderly grocer with an apron and a snow pusher (now `owner`)
- an old woman with a shawl at the window, a hand round a candle (now `elder`)

**Client, `blocking.ts`:** a way for a mission to give a real soldier one of the other poses, for example a signal or a list `id → CrowdPose`. I need `sleep` for the watch on the roof, `write` for the priest and the clerk, `pray` for the man with the candles. Now they sit, work and kneel.

**Models:** a snowball or a snowman, a chalk stroke that does not glow, a coat knotted to a coat, a paper crown would beat my pint measure.

**Engine**
- `director.ts`, `hunt`: riders who lose their man to a building stay at its wall. Mission 10 has its own answer (`riders` in `court.ts`); every other mission with a hall will meet it.
- Two men of a director's wave stop in one place for 3 s, awake (the line under the lab table: #412 and #413, group `director`).
- `heave.ts`: the cue `break` takes the piece out of the world under whoever stands on it. Worth a line in SETPIECES.md.
- `army.ts`, `runFrom`: a man who flees runs in a straight line and stands at the first wall he cannot get round.
- `g.land` does not know pieces of a course. A soldier walked against the foot of the mast for 10 s; I show them round it.
- `nerve.ts`: a posed man with a wound is woken again in every tick. I set his `max` to what he has left.

**Client:** `lines.ts`: `cast['10-epiphany']` is `'witness'`, a person who no longer exists. Take it out.

**Staging author:** a hand that turns a bulb, a hand on a wrist, and a captain who can let go of his sword.
## Open
- The engine that shoots the stone is not there. One sees the stone, not the crew.
- Nobody is put there to stop them on the mast. Easy to add if the film says the run is too quiet.
- "The king drinks!" is the only new line in the street. If it is not understood from across the room, it can go.
- Brightness of the evening, the reader's voice, and the silence after the shot are guesses until somebody sees and hears them.
- The captain's strength (1300, and 550 for each further player) is tried only by bots and tests.
