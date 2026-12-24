# Epiphany: how it is built

PLAN.md says what it is. This says where things are and what is easy to break.

| File | What |
|---|---|
| `places.ts` | The stage, the row, the waiting room, four gaps, regions, the ways she and the ten take. Everything measured on the real Square |
| `seats.ts` | Where 380 people stand. Made by a script, checked against the ground |
| `crowd.ts` | Silence, the wave of knees, the fright, the four ways out, the jam, those who stay, those who come back |
| `trial.ts` | The endless list and the five ways it stops (a sixth: the waiting room is opened first). `go` walks a person along a way |
| `houses.ts` | The charge, the ram, a bulb for every house that is free, her window, the files from the lawn, the hooks, the kitchen |
| `breach.ts` | Which panels of a wall a charge takes out |
| `captain.ts` | The judge once he is the guard. Only this file moves him |
| `moment.ts` | The big moment. The mast, her star, the platform behind them, the stone, and when each of them moves. `course` is all of it. Who is where, who is pulled in, what they look at |
| `ring.ts` | The planks in the dome, the iron ring under them, the chain, what it does when it lands |
| `court.ts` | The wooden door, the knocking, soldiers who wait, riders who ride home, the ten, the names |
| `index.ts` | The six acts. `square` is what goes on in the first five, whatever act it is |
| `lines.ts` | What is said, and forty names |
| `src/client/stage/missions/10.ts` | Lamps, bulbs, awnings, dust, the ring and its candles, the other thirty people |
| `src/client/stage/film/scenes/epiphany.ts` | `star` opens, `names` while she reads, `string` closes |
| `tests/missions/epiphany.test.ts` | One test for each way it can be played, the wrong ones included |

**What happens**

1. **Who is reading?** A dark yard behind the row, a voice over a silent crowd. A small awning on the first roof hangs by one pin over two sleepy lookouts: that is the lesson.
2. **Stop the trial.** He reads for ever. The rope, the judge, any shot, walking up to her, coming out behind his chair. Nobody moves for 0.7 s, then 280 run and 100 stay.
3. **The lit window.** She runs to Harvers and turns on a bulb. Through the walls, over the roofs or down the street. Once, a wall comes in from the side where nobody stands.
4. **Follow the star.** Her switch also lights the old star on the saloon's mast. A plank leads from her balcony to the roofs. When all of them stand under it, a stone hits the mast. It falls across the street into the dome, the roof behind them goes, and they run over it, sixty metres long, thirteen above the street. Inside they stand on the planks over the well, with the star beside them, and then the planks go down with them.
5. **Open the waiting room.** One large man under forty candles, or what is left of him under the ring. From the front nothing stops him, a shot in the back of the knee puts him down for 5.5 s.
6. **Names.** She reads them. One does not answer. Then it is light.

**Rules that are easy to break**

- **The crowd is pose 8 (`patrol`), never 6.** The renderer plays its own clips for spectators and lets a third of them cheer. In pose 8 a man shows exactly the `anim` he is given. The same is true for the captain.
- **`steady` 4e9 and `calm` 1 keep a man out of the engine's hands.** `enlist` and `pose(…, 'join')` clear `calm`, so set it afterwards. `hush` also takes such men out of `s.lures` every tick. Without that one broken board sent the whole crowd to have a look, at 17 ms a step instead of 2.
- **A posed man with a wound is woken by the engine in every tick.** `calm` in `court.ts` therefore sets `max` to what he has left.
- **Shots are judged two ticks after they are heard,** because the engine reports the noise before it reports what was hit. Otherwise the shot at the rope counts as any shot.
- **`court` is only what is under the courthouse roof.** With the stage in its region, everybody who walks up to her would skip act 3.
- Harvers' upstairs is not connected to the rest in `g.land`, though people can walk there. She takes `FLIGHT`, a baked way. Soldiers cannot get up there by themselves.
- The waiting room is open to the hall in the model. `structures` closes it. Three ways in: use the door for 6 s, break it, or come through its windows.
- A piece of a `course` may not sink faster than 16 m/s, or people lose it under their feet. `ring.ts` stays below 15.
- **The moment happens once, in one of two ways** (`mo/way`). 1: over the roofs. 2: the crew went straight in through the door, then the stone comes through the dome by itself, the ring falls in front of them, and mast and star stay up outside. Everything else asks `passed(c)`.
- **It waits for them.** On the platform 1.2 s, elsewhere on that roof 4 s, in the rotunda 6 s, always counted from when the last one is there, and at most eight to eleven after the first. Whoever is missing then is set down with the others. If the door is opened first, it comes two seconds later.
- **From the floor of the hall one sees the ring only from within four metres of the well,** and only when it has dropped three. That is why `inHall` is so narrow down there and why the look goes to where it lands, not to where it hangs.
- **No `break` cue on a piece somebody stands on:** the engine takes it out of the world. The camera is never led by more than 34° up or down, so nothing that matters may be steeper than that.
- The mast is as wide as it is (2 m) and exactly north to south because people walk off anything narrower or slanted. Its way through the air is the area `over`; without it the director sends riders after whoever runs there.
- `last` is the star a second time. `star` goes with the mast, `last` with the planks, and they change places on the planks in one step.
- `hunt` men belong to `riders` in `court.ts`. As soon as nobody is off the ground they ride home and are taken away out of sight.
- What lasts is repeated as `now/…` every four seconds for whoever joins late. Give a new lasting thing its name in `remind`.
- `freed/square` lights the Square in the campaign. It is sent when she turns the bulb.

**Not there yet**, of the plan and of row 10 in docs/SETPIECES.md

- The engine and its crew who shoot the stone. One hears it come, sees it burn, and sees what it does.
- Nobody is put there to stop them on the mast. Whoever hunts them already may still shoot from the street.
- Her hands on the bulb and the glove on the wrist. The scene has the bulb, the light, the sound and the look, no acted hand.
- The judge keeps his sword in his hand when he lays it down: the figure has no empty hand.

**Costs**, on the real level with one player: the trial standing 0.3 ms a step, the first four seconds of the flight 1.3 to 1.4 ms (p95 3.7, longest 5.4) and 31 KB/s, after half a minute under 1 ms. The big moment with four players: 2.7 ms on average, p95 6.8, longest 38 on one step while walls open.
