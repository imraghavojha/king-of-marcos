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
| `ring.ts` | The bridge, the iron ring, the chain, the stone through the dome. `course` is the piece people ride on |
| `court.ts` | The wooden door, the knocking, soldiers who wait, the ten, the names |
| `index.ts` | The five acts. `square` is what goes on in the first four, whatever act it is |
| `lines.ts` | What is said, and forty names |
| `src/client/stage/missions/10.ts` | Lamps, bulbs, awnings, dust, the ring and its candles, the other thirty people |
| `src/client/stage/film/scenes/epiphany.ts` | `star` opens, `names` while she reads, `string` closes |
| `tests/missions/epiphany.test.ts` | One test for each way it can be played, the wrong ones included |

**What happens**

1. **Who is reading?** A dark yard behind the row, a voice over a silent crowd. A small awning on the first roof hangs by one pin over two sleepy lookouts: that is the lesson.
2. **Stop the trial.** He reads for ever. The rope, the judge, any shot, walking up to her, coming out behind his chair. Nobody moves for 0.7 s, then 280 run and 100 stay.
3. **The lit window.** She runs to Harvers and turns on a bulb. Through the walls, over the roofs or down the street. Once, a wall comes in from the side where nobody stands.
4. **Open the waiting room.** One large man under forty candles. From the front nothing stops him, a shot in the back of the knee puts him down for 5.5 s. The ring falls once, by hand or because a stone comes through the dome, and whoever stands on its bridge rides down with it.
5. **Names.** She reads them. One does not answer. Then it is light.

**Rules that are easy to break**

- **The crowd is pose 8 (`patrol`), never 6.** The renderer plays its own clips for spectators and lets a third of them cheer. In pose 8 a man shows exactly the `anim` he is given. The same is true for the captain.
- **`steady` 4e9 and `calm` 1 keep a man out of the engine's hands.** `enlist` and `pose(…, 'join')` clear `calm`, so set it afterwards. `hush` also takes such men out of `s.lures` every tick. Without that one broken board sent the whole crowd to have a look, at 17 ms a step instead of 2.
- **A posed man with a wound is woken by the engine in every tick.** `calm` in `court.ts` therefore sets `max` to what he has left.
- **Shots are judged two ticks after they are heard,** because the engine reports the noise before it reports what was hit. Otherwise the shot at the rope counts as any shot.
- **`court` is only what is under the courthouse roof.** With the stage in its region, everybody who walks up to her would skip act 3.
- Harvers' upstairs is not connected to the rest in `g.land`, though people can walk there. She takes `FLIGHT`, a baked way. Soldiers cannot get up there by themselves.
- The waiting room is open to the hall in the model. `structures` closes it. Three ways in: use the door for 6 s, break it, or come through its windows.
- A piece of a `course` may not sink faster than 16 m/s, or people lose it under their feet. `ring.ts` stays below 15.
- What lasts is repeated as `now/…` every four seconds for whoever joins late. Give a new lasting thing its name in `remind`.
- `freed/square` lights the Square in the campaign. It is sent when she turns the bulb.

**Not there yet**, of the plan and of row 10 in docs/SETPIECES.md

- The way over the roofs to the dome. No roof of the row reaches the courthouse, and there is no zip line in the engine. The ring is reached by the stairs of the courthouse.
- The engine and its crew who shoot the stone. One hears it come and sees what it does.
- The client does not draw pieces of a `course`. The score draws the ring itself.
- Her hands on the bulb and the glove on the wrist. The scene has the bulb, the light, the sound and the look, no acted hand.
- The judge keeps his sword in his hand when he lays it down: the figure has no empty hand.

**Costs**, on the real level with one player: the trial standing 0.3 ms a step, the first four seconds of the flight 1.3 to 1.4 ms (p95 3.7, longest 5.4) and 31 KB/s, after half a minute under 1 ms.
