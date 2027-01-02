# The picture, Medium and High

Helper for the picture, 1 January 2027, for Alpha 1.1. Pictures lie in `reports/look/` of the worktree `t3-315b19b1` (not in the repository). Developer tested, no more. All pictures are on High unless it says otherwise.

## Repaired

| Where | What one saw | Why | What changed | Seen in the running game |
|---|---|---|---|---|
| 11 `chase`, Low | `"combat" failed`, the falcon stood still | only the first shape has bones, Low draws the second | `combat/falcon.ts`, test for Low in `falcon.test.ts` | no, the test only |
| 3, the cooking fires | flames beside the can, two kinds of cans with light and no flames | the fire of the simulation is as wide as a wall of wood | `combat/seat.ts` (`inCans`), `effects.ts`, `render/flames.ts`, `lights.ts`, `missions/03.ts`, `seats.test.ts` | yes, `p1/fire0.jpg`; the small stove cans not yet |
| 2, the drums | flames round the foot of the drum | the same | `missions/02.ts`, `combat/seat.ts` | not yet |
| 2, also 1: the pickup | a hole between hood and windscreen | pane and black rim ran on flat over the hood for 45 cm | `vehicles/library.ts` (`HOOD_ENDS`) | yes, `p1/film45.jpg`, `film54.jpg`, `film63.jpg` |
| every room in wet weather | a pale strip on the floor along the outer walls | the map of roofs is looked up 31 cm around a point, half of it outside | `render/surface.ts` (wetness), `render/shadows.ts` and `lighting.ts` (light of the sky) | not yet. With the wetness alone repaired the strip was still there: `a-05/07.jpg` |
| 3 `supper` | rows of the same little fan in the hole in the roof | drawn in front of the real rain, which falls there anyway | `missions/03.ts` | not yet |
| 7 and all torches and fire baskets | a thin tuft of dark red over the rim | the bright part of the flame ended inside the basket | `stage/sprites.ts` (`torchFire`) | yes, in 6: `a-06/f.png`. Before, in 7: `a-07/f.png` |
| 4, camp fire | the pot hung in the air | no hook, no handle | `stage/bowl/kit.ts` | yes, `a-04/pot.png` |

## Looked at and found good

Opening and every act, two pictures each: 1, 2, 3 (to `keys`), 4, 5, 6, 7, 8, 9, 16. In 8 the last film (`page`) was skipped by the tour and is not judged here.

## Looked at, no fault found

- 9, empty windows: on High they show the grey sky, on the office floors also fire and land.
- 16, fire and smoke at the towers: there on High. Medium and Low not looked at.
- 2 and 3, rain that starts only when the player takes over: that is the sound, not the picture. f91e1feab changed it; I have not listened.

## Still broken

- 9 floor 3 (`saws`, `out`): coarse white grain on floors and tables that look up, `a-09/21.jpg`, `27.jpg`. Cause not known.
- 1, flat: a faint speckled ring on the wall around the lamp at the bed. It stays at every angle of the lamp and without its shadow (`p-lamp/w.jpg`), so neither is the cause.
- 4 `Below`: a white strip of light around the foot of the pillar in the cell (`a-04/c.png`). Probable cause, read and not tested: shadows are drawn from the back faces of things (`Renderer.js`, `_shadowSide`), and the allowance against false shadows leaves a hand's breadth lit behind each of them. It would concern every lamp with a shadow. Not for the last hour before a release.
- 4 `Walk them home`: one man sits on air and each of the freed people stands there twice (`a-04/12.jpg`). That is bodies, not picture.
- 6 `yard`: dark smudges along the top of the walls in the baked light of the hall (`a-06/03.jpg`). Needs a new bake.
- 2, pickup: a small lighter wedge in the black strip under the windscreen, seen only in the close film.
- 9, black face beside the stair and the window frames of the van: not seen in 30 pictures, not looked for on purpose yet.
- 3 and every night: whole ranks at 40 m shine blue-white before dark ground (`p1/c0.jpg`). Cause: the cool edge that shows a man at night (`characters/army/material.ts`). A weaker edge (69dc34a4f) was taken out again (5323389ec): a single man far from the fires was only flecks at 20 m and black before black at 45 m (`q1/dark20.jpg`, `dark45.jpg`), and the ranks were still blue (`q1/crowd.jpg`). It needs an edge that knows how many stand there, or light on the ground behind them.

## Ruled out

- Ranks at night: not the moon (below the horizon in 1, 3 and 16), not the wet cloth, not the far outlines (none are drawn there).
- 9, black face: nothing black lies in one plane with another face in the model of the tower.
