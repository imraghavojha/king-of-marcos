# The picture, Medium and High

Helper for the picture, 1 January 2027, for Alpha 1.1. Pictures lie in `reports/look/` of the worktree `t3-315b19b1` (not in the repository). Developer tested, no more. All pictures are on High unless it says otherwise.

## Repaired

| Where | What one saw | Why | What changed | Seen in the running game |
|---|---|---|---|---|
| 11 `chase`, Low | `"combat" failed`, the falcon stood still | only the first shape has bones, Low draws the second | `combat/falcon.ts`, test for Low in `falcon.test.ts` | no, the test only |
| 3, the cooking fires | flames beside the can, two kinds of cans with light and no flames | the fire of the simulation is as wide as a wall of wood | `combat/seat.ts` (`inCans`), `effects.ts`, `render/flames.ts`, `lights.ts`, `missions/03.ts`, `seats.test.ts` | yes, `p1/fire0.jpg`; the small stove cans not yet |
| 2, the drums | flames round the foot of the drum | the same | `missions/02.ts`, `combat/seat.ts` | yes, `q1/drum.jpg`, `q1/bridge.jpg`. Before: `a-02/18.jpg` |
| 2, also 1: the pickup | a hole between hood and windscreen | pane and black rim ran on flat over the hood for 45 cm | `vehicles/library.ts` (`HOOD_ENDS`) | yes, `p1/film45.jpg`, `film54.jpg`, `film63.jpg` |
| 3 `supper` | rows of the same little fan in the hole in the roof | drawn in front of the real rain, which falls there anyway | `missions/03.ts` | from above only, in `keys`: no fans, the real rain falls (`q1/hole.jpg`). Not from below |
| 7 and all torches and fire baskets | a thin tuft of dark red over the rim | the bright part of the flame ended inside the basket | `stage/sprites.ts` (`torchFire`) | yes, in 7: `q1/basket.jpg` (before `a-07/09.jpg`), and in 6: `a-06/f.png` |
| 4, camp fire | the pot hung in the air | no hook, no handle | `stage/bowl/kit.ts` | yes, `a-04/pot.png` |
| 11 `wagons`, `bed`: the wagons of the wall | sacks like smooth yellow loaves, boards and wheels in flat colours, and the player stands right before them | the old kit for props (`stage/kit.ts`) paints in plain colours | `stage/things/lastmile.ts` (`wainSacks`, `wainHouse`, `wainBroken`), `missions/11.ts`, `11-wagons.ts`; bodies as before, 9 keeps the old wagons | yes, High and Low, old and new from the same place (`wain/ab.jpg`, `ab-low.jpg`), broken at the kerb (`wain/w.jpg`, `w-low.jpg`) |

## Second cut, 2 January 2027, 02:30 to 03:00

Repairs made by others, looked at in the running game, old and new from the same place. The entries further down describe the state before them.

| Where | Commit | Answer | Seen | Not seen |
|---|---|---|---|---|
| 3 on Low, square holes in the floor | 39c79bc95d | yes | 3: no holes in 10 pictures, holes in all 12 before (`after/g3.jpg`, `before/g3.jpg`). 16 `class` and `quad`, 9 `saws` and `out` unchanged, 1 `home` and `drive` clean | the street of 1 |
| 16 `king`, white line and blue surface at the start | 9e9e762002 | yes | High and Low (`after/gk.jpg`, `gk-low.jpg`) | Medium |
| 16, the walk behind the wall | 9ee3d0be28 | yes | from above and from the side (`after/gw.jpg`) | from straight below; crouching under it |
| 8 `page`, the last film: boards, seat in the chest | dd4111e181, 7668d51e32, c365e16d8d | yes, with all three | High, 17 pictures from 0.1 to 12 s (`second/ca.jpg` to `cc.jpg`); Low, 8 pictures (`second/cl.jpg`) | Medium; the film reached by playing |

With 7668d51e32 alone the lens stood in the grab rail across the aisle for the first 2 s (`second/ga.jpg`); c365e16d8d cures that.

Still there in 8 `page`:
- High: the mouth touches the edge of the board at 8.5 s, and a bright red bar stands outside the window throughout (not on Low).
- Low: 0.3 s after a jump to the act in the lab the theatre is missing, and one sees people and a fire where it should stand. At 0.9 s it is there. Not checked: whether it also happens when one plays up to it, and whether it was so before.

## Looked at and found good

Opening and every act, two pictures each: 1, 2, 3 (to `keys`), 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15 (to `ridge`), 16. 11 to 15 with the city of c599b2d39, 10 before it. The last film of 8 (`page`) was looked at by itself and has two faults, below. 14 `last` lasts 0.8 s and goes over into its ending film: seen for 12 s without a fault (`last14/g.jpg`). The tour shows black there, most likely because it holds Space and so skips that film. 15 `last` is black in the tour in the same way and is not seen.

On Low, candidate with the wagons (64a11bcf2): 1, 3, 9 and 16, opening and every act, two pictures each, no error in the page. What is wrong there stands below.

## Looked at, no fault found

- 9, empty windows: on High they show the grey sky, on the office floors also fire and land.
- 16, fire and smoke at the towers: there on High. Medium and Low not looked at.
- 16 `hill`, Low: the step slabs look twisted in one picture; they have the same shape on High (`class16/g-k-low.jpg`, `g-k.jpg`).
- 2 and 3, rain that starts only when the player takes over: that is the sound, not the picture. f91e1feab changed it; I have not listened.

## Still broken

- 8 `page`, the last film: brown boards fill the whole picture for about 0.4 s, 3.7 to 4.1 s after the act begins (`plank8/g.jpg`, a picture every tenth of a second; seen in three runs). The bus drives through a big tree: a thick trunk with the texture of boards stands at about 124.6 / 321.9 (x / z, worked out from four pictures in `out8/`, half a metre either way; seen near in `out8/o2.jpg`). That it is this trunk follows from place and texture, it is not proven by taking it away. The tree is not in `instances.bin`, `trunks.bin` or the files of the mission, so `felled` cannot remove it; a ray against the ordinary objects of the scene hit nothing there, so it probably belongs to the models of the houses. Its source is not found. Next step for the films: find it there, or lead `HOME` in `content/missions/08-command-performance/show.ts` round it. The gap to the young tree at 123.7 / 325.4 is hardly wider than the bus.
- 8 `page`, from about 6 s: the grey side of the seat comes through the reader's chest up to the chin, and two fingertips sink into the board (`film8/f05.jpg` to `f07.jpg`). For the films.
- 16 `class`, Low: sunlight on the wall of the hall is a narrow strip with steps and a row of small white blocks, in all 9 pictures there (`class16/g-c-low.jpg`); on High there are patches of sun on that wall (`g-c.jpg`). Most likely the shadow map of Low is too coarse for it; not tested.
- 16 `king`, at the start of the act, Low and High: a white line from top to bottom, and half a metre further back a blue surface over the right 40 % of the picture (`class16/g-k.jpg`). It looks like the edge of a wall or door beside the lens. For the camera.
- 10 `names`: the trim of the brick arch in the hall is half sunk into the wall on one side (`a-10/51.jpg`). Small.
- 15 `stable`: a black horse turns very light where the sun meets it, and red blankets far off are pink at the edge (`a-15/05.jpg`). Small; the pink is probably the same cool edge as on the ranks in 3.
- 11 `wagons`, Low: the side window of the red pickup is an opaque cream-white and its door shines golden (`wain/street-new-low.jpg`). Probably the reflection of the bright morning sky at a flat angle (`lean/things.ts`, `KIND == 11`), read and not proven.
- 12 `names`, begun at the act, Low and High: the saved people stand in the air over the grass, about 0.8 m by the picture, and below them the same people lie dead (`names12/crop.jpg`). Read, not proven: `calmDown` in `content/missions/12-quiet-floor/index.ts` hands them to the stage and the army still shows them; `SEATS` has a fixed height of -4. Not seen in a game played on from `fire`. For the mission.
- 9, Low: lettering in pieces: the poster "STUDIO" on floor 3 (`low-09/26.jpg`, whole on High `a-09/26.jpg`), the writing on the whiteboard (`low-09/15.jpg`), the shield "SPEED LIMIT 30" (`low-09/10.jpg`). Probably the simplifier that makes the smaller shapes for Low (`tools/city/buildings/hero.ts`, `tools/lean/men.mjs`); read, not tested.
- 3 `home`, Low, looking back in the car wash: about 15 holes of 32 x 32 pixels in the floor, on the grid of the screen. In all 11 pictures of that view (`tiles3/t0-low.jpg` to `t9-low.jpg`), gone 14 degrees to either side, in none of about 580 pictures from elsewhere. Cause and repair: see "Repair that is ready to be tried" below. Not in Alpha 1.1, by order of the lead.
- 1 `truck`, `drive`, Low: the smoke over the burning bus is a few separate grey scraps of one shape (`low-01/10.jpg`). 9 has the same scraps indoors (`low-09/18.jpg`).
- Low, everywhere: soldiers without hair and beard (`names10/hair.jpg`), also in `movement-animation.md`.
- 12, gallery on the seventh floor (opening film, `fire`): floor and desk are covered with roof tiles (`a-12/10.jpg`). The palette of the houses knows only one clay tile, `clayTile`, and its picture is `RoofingTiles014A`. It needs a flat floor tile of clay in `palette.json` and the library built with it.
- 11, opening: the needle of the gauge is broken in two, one half beside the other (`a-11/00.jpg`). For the films.
- 10 `houses`, `list`: a gap under the arm in the red cardigan, the shirt shows through (`a-10/12.jpg`). For the bodies.
- 10 `shot`: on the ladder, looking back, the lens stands in front of the climber's face and fades him half away (`a-10/08.jpg`). For the camera.
- 9 floor 3 (`saws`, `out`): coarse white grain on floors and tables that look up, `a-09/21.jpg`, `27.jpg`. Cause not known.
- 1, flat: a faint speckled ring on the wall around the lamp at the bed. It stays at every angle of the lamp and without its shadow (`p-lamp/w.jpg`), so neither is the cause.
- 4 `Below`: a white strip of light around the foot of the pillar in the cell (`a-04/c.png`). Probable cause, read and not tested: shadows are drawn from the back faces of things (`Renderer.js`, `_shadowSide`), and the allowance against false shadows leaves a hand's breadth lit behind each of them. It would concern every lamp with a shadow. Not for the last hour before a release.
- 4 `Walk them home`: one man sits on air and each of the freed people stands there twice (`a-04/12.jpg`). That is bodies, not picture.
- 6 `yard`: dark smudges along the top of the walls in the baked light of the hall (`a-06/03.jpg`). Needs a new bake.
- 2, pickup: a small lighter wedge in the black strip under the windscreen, seen only in the close film.
- 9, black face beside the stair and the window frames of the van: not seen in 30 pictures, not looked for on purpose yet.
- 3 and every night: whole ranks at 40 m shine blue-white before dark ground (`p1/c0.jpg`). Cause: the cool edge that shows a man at night (`characters/army/material.ts`). A weaker edge (69dc34a4f) was taken out again (5323389ec): a single man far from the fires was only flecks at 20 m and black before black at 45 m (`q1/dark20.jpg`, `dark45.jpg`), and the ranks were still blue (`q1/crowd.jpg`). It needs an edge that knows how many stand there, or light on the ground behind them.
- Rooms with big windows, a white strip on the floor along some outer walls (`q1/floor.jpg` in the diner of 2, also `a-05/07.jpg`). Two repairs (a388b13c1, f7783530c) changed nothing there and were taken out again (e036a8c82). Ruled out: wet floor and light of the sky at the edge of the roof (changed, no effect), a gap in the roof (the roof of the diner covers the floor up to every wall, computed from the building file), the edge of the baked light (that is a box along the axes, the walls stand at an angle). Not tested: light of the sun that leaks in below the wall, as at the pillar of 4.

## Repair that is ready to be tried: the dark squares in 3 on Low

Nothing of this is built or tested. It touches every picture on Low.

- **Probable cause.** `draw` in `src/client/lean/renderer.ts` draws the near houses twice: first only their depth (`P.townDepth`, line 306), later their colour (part `town`), with another program and `LEQUAL`. Where the second program comes out a hair further away than the first, the pixel is thrown out and the floor has a hole.
- **Repair.** In line 306 push the first pass back a little. Before `this.town.draw(p, ...)`: `gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);`. After it: `gl.disable(gl.POLYGON_OFFSET_FILL);`. Nothing else changes.
- **First, without touching the code:** `node reports/look/probe.mjs gap3 reports/look/q-3gap.mjs` in this worktree. It switches the same offset on and off in the running page, at the place with the holes, takes pictures of both (also of the smaller offset 0, 1) and reads the milliseconds four times each way. Holes that stay with the offset on mean that the cause is another one.
- **Then** the line, the same place before and after, the cost, and five pictures from other missions on Low. What could go wrong: things close behind a wall shining through, and a little more to paint.
- `node reports/look/tiles.mjs <pictures>` counts squares of 32 x 32.

## Frame time, High, 1280 x 720, milliseconds on the graphics chip

| Where | Before | After |
|---|---|---|
| 2 `fare`, outdoors | 15.1 | 14.6, 14.6, 14.8, 13.0, 14.0 |
| 2 `stall`, diner | 16.6 | 16.9, 16.9, 13.6, 14.1, 15.7 |
| 2 `out`, under the bridge | 18.0 | 17.6, 17.6, 22.1, 26.0, 10.9 |
| 7 `drum`, fire basket | 13.4 | 16.7 |
| 7 `bed` | 17.3 | 21.0 |
| 11 `wagons`, street, middle of 13 readings | 11.0 | 10.3 |
| 11 `bed`, at the wall, middle of 13 readings | 17.3 | 14.2 |

The wagons of 11: old and new in the same page, seconds apart. Low has no such reading, so it is not measured there. For the others: before is one reading each; the chip was shared with other pages both times, and "after" also held the two repairs of the floors that are out now. In 2 nothing is worse that one could tell. 7 reads 3 to 4 ms higher, from one reading each; whether that is the repair of the flame, the merged build or the other pages is not known.

## Ruled out

- Ranks at night: not the moon (below the horizon in 1, 3 and 16), not the wet cloth, not the far outlines (none are drawn there).
- 9, black face: nothing black lies in one plane with another face in the model of the tower.
