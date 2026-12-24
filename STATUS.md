state: pictures
step: the last part is done: over the roofs into the dome, nobody can miss it, no riders at the wall. Pictures and a film, please
## Take over
- `content/missions/10-epiphany/` (new: `moment.ts`, the big moment)
- `content/missions/SIGNALS.md`, section 10 only
- `src/client/stage/missions/10.ts`
- `tests/missions/epiphany.test.ts`

`build` is merged (ed2a0a7). How it works and what is easy to break: `content/missions/10-epiphany/NOTES.md`.

**What is new**
1. **The way over the roofs, the hit, and down with it into the hall.** New act "Follow the star". Her switch also lights the big dead star on the saloon's mast. A plank leads from her balcony to the roofs, and there is a ladder in the saloon's alley. When the crew stands under the star, a burning stone hits the mast. It falls across the whole street into the dome. The roof behind them goes in, and they run over the mast, sixty metres long, thirteen above the street. In the dome they stand on the planks over the well, her star beside them, forty candles under them. Then all of it goes down, onto the judge.
2. **It cannot be missed.** It waits until they are there, turns them to it, and whoever is missing is set down with the others. Whoever goes straight in through the door gets the hall's own version: it starts when they stand in the rotunda, the stone comes through the dome and the ring falls in front of them. Mast and star stay up outside.
3. **Riders at the north wall.** Three things: the gap between the regions of the street and the hall, exactly at that door, is closed. The air under the mast is a region too. And as soon as nobody is off the ground any more, riders ride home and are taken away out of sight.
## Tested
**`npm run lab -- moments 10 --draw`: seven of seven see it.** In the last line the crew went in through the door, so that is the hall's version.

```
10-epiphany
plays along       saw it  deck 2,22,4 100%, mast 0,58,0 77%, mast 0,60,-2 100%, bridge 2,2,0 100%
looks away        saw it  deck 2,22,4 100%, mast 0,58,0 70%, mast 0,60,-2 100%, bridge 2,2,0 100%
stops             saw it  deck 2,22,4 100%, mast 0,58,0 98%, mast 0,60,-2 100%, bridge 2,2,0 100%
runs back         saw it  deck 2,22,4 99%, mast 0,58,0 59%, mast 0,60,-2 100%, bridge 2,2,0 66%
shoots elsewhere  saw it  deck 2,22,4 100%, mast 0,58,0 59%, mast 0,60,-2 100%, bridge 2,2,0 100%
goes down         saw it  deck 2,22,4 100%, mast 0,58,0 65%, mast 0,60,-2 100%, bridge 2,2,0 100%
stays behind      saw it  place -178,-23,728 58%, 2nd: place -178,-23,728 99%
```

The way through the door is not what the lab plays by itself with one player. I put the player in the rotunda with a copy of the lab: six of seven see it. "Runs back" does not (6 %): he turns against the pull. The finished mission 04 fails that habit too.

**`npm run lab -- 10 --seeds 3 --minutes 3 --budget 300`**: 41 of 41 finish, nobody by accident, at most 1 s of quiet, no moment missed.

```
10-epiphany
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
control                   1 of 1                       0     25      7.2
moment, plays along       1 of 1                       0      0      0.0
moment, looks away        1 of 1                       0      0      0.0
moment, stops             1 of 1                       0      0      0.0
moment, runs back         1 of 1                       0      0      0.0
moment, shoots elsewhere  1 of 1                       0      0      0.0
moment, goes down         1 of 1                       0      0      0.0
wanderer                  3 of 3                       1     19      2.6
moment, stays behind      1 of 1                       0      0      0.0
jumper                    3 of 3                       0     31      3.3
runner                    3 of 3                       0     27      4.0
sitter                    3 of 3                       0     31      2.2
vandal                    3 of 3                       0     32      2.7
backtracker               3 of 3                       0     28      4.4
driver                    3 of 3                       0     27      2.5
speedrunner               3 of 3                       0     27      3.1
trespasser                3 of 3                       0     24      2.0
pacifist                  3 of 3                       0     29      3.1   1
pair                      3 of 3                       0     28      4.4
  1  soldiers stacked    houses                      1 games   two men in one place for 3 s   (-236, -19, 639) 3:22 pacifist 1

41 games, 185 minutes of play in 254 s (795 s of computing). Lists: content/missions/<mission>/LAB.md
```

The one line that is left is the engine's. Replayed from the recording of the same line one build earlier, same place and second: #412 and #413, group `director`, awake, two men of one wave who run into the same spot in the yard.

**The riders.** Three riders sent to the door while the player is in the hall: before, 33 s each at the wall (-187,-25,708). Now none. A test holds it.

**Four players** played by lab people through the whole moment, two seeds: everybody arrives in the hall alive. 2.7 ms a step on average, p95 6.8, the longest single step 38 ms, when walls open. Each was set down by the game about three to six times on the way, mostly after falling off the mast in a fight.

**Tests**
- `tests/missions/epiphany.test.ts`: 32 of 32. New: over the roofs with one who stays away, the hall with one who stays away, riders, nobody stands where the judge kneels.
- `tests/sim`: 306 pass, 3 fail, all in `slabs.test.ts`. The same three fail with the same messages on an untouched `build` (ed2a0a7). Both type checks are clean.
- `stage`, `film`, `all`, `b-game`, `c-game`, `c-signals`: 140 pass, 2 fail: "03-dine-in" and "04-new-year staging cues have a description". Not my missions.

**Not tested:** nobody has seen the new moment on a screen. Whether the mast reads as a mast, whether the run feels long or short, and every light in it are reasoned, not seen. In 2 of 7 trial games a lab player was still fighting in the street after 150 s and had not reached the roof.
## Pictures, please
Hour 17.7, light snow. Cameras are checked: free air, clear line. For the moment a film of real play is worth more than any picture: `npm run lab -- film 10 --act star`.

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
Nothing stops the mission. Seen on the way:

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
- Brightness of the evening, the reader's voice, and the silence after the shot are guesses until somebody sees and hears them.
- The captain's strength (1300, and 550 for each further player) is tried only by bots and tests.
