# Pedernales: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Pedernales, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Terrace | -107.05 | -21.53 | -152.0 | sundial in the corner of the house |
| Porch | -111.81 | -21.53 | -170.91 | covered way from Pecos |
| Bell apron | -117.93 | -21.53 | -144.09 | rolling door on the south |
| East door | -98.62 | -21.53 | -164.18 | steps down to the drive |

## Pedernales, inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hall of clocks | -112.4 | -21.53 | -157.72 | a dial of five metres in the floor, a pendulum from the ridge |
| Town clock | -118.28 | -21.53 | -149.97 | its works on trestles, its dial on the wall |
| Gear cutters | -120.72 | -21.53 | -155.97 | two lathes |
| Watch benches | -123.97 | -21.53 | -163.63 | five benches at the windows |
| Sick clocks | -115.61 | -21.53 | -166.52 | shelves of clocks with tags |
| Ticket desk | -108.03 | -21.53 | -169.23 | clocks in, clocks out |
| Time room | -102.17 | -21.53 | -164.45 | six cities and the machine that tells the time by telephone |
| Dial painter | -102.66 | -21.53 | -156.93 | three easels |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`fires` 1, `front` 4, `hall` 7, `room` 6, `walk` 4, `work` 12

## Confirmed and guessed

Documented: outline with the wing to the south-west and the small porch to the north, eave (4.3 m), ridge (6.0 m), the low hipped roof, year (1959), one storey.

Guessed: every room, all windows and doors, the use and the small clock on the ridge (it ends 0.9 m above the surveyed ridge). The house is told as the clock house of the town. The names of cities and creeks are real places, everything else on signs is made up.

## What is here

- The one thing nobody else has: the hall of clocks. About two hundred clocks hang between the dado and the rafters, each stopped at another hour; a dial of five metres lies in the floor and a pendulum hangs from the ridge over its middle. The four lit dials on the roof are the lamps of the hall.
- South room: the works of a town clock on trestles under a chain hoist, its dial of 2.6 m leaning on the wall, bells, weights, a rack of wheels; a rolling door for the handcart.
- Gear cutters with two lathes, a room with five watch benches, shelves of sick clocks with tags, a ticket desk, a time room with six regulators, a globe and the machine that tells the time by telephone, a dial painter.
- Ways in: terrace, porch, rolling door, east steps. Ways through: terrace to porch, rolling door to porch, east steps to every side.
- Outside: the porch goes on where the covered way of Pecos ends; a terrace with a sundial; a ditch between the west wall and the bank; a cart with a bell.
- Set `occupied`: the army keeps the watch here. A table with sand glasses and candles, a gong, bedrolls, banners, sandbags, a standard on the terrace.

## Numbers

About 29,300 triangles outside and 54,300 inside. The compiler leaves no note.

Walked with the game's own movement: `quad-kit/walk.ts` with the 7 routes in `walks.json`, and `science-kit/walk.sh`, which finds every place in PLACES.md with the doors open and with the doors shut.
