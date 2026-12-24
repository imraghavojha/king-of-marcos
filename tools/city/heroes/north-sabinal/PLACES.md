# Sabinal: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Sabinal, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Terrace | -49.18 | -25.63 | -191.16 | white pergola, three tables |
| Loading drive | -38.68 | -25.63 | -205.99 | print shop to the south, mail to the north |
| Porch of the post office | -58.08 | -25.63 | -228.55 |  |
| Counter door | -54.63 | -25.63 | -182.39 |  |

## Sabinal, inside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Press hall | -48.61 | -25.63 | -200.5 | under the web of paper |
| Folder | -47.38 | -25.63 | -201.8 | where the web comes down |
| Mail room | -54.91 | -25.63 | -212.69 | sorting racks, belt, parcels |
| Post office | -58.18 | -25.63 | -217.04 | two hundred and twenty brass boxes |
| Letterpress | -59.87 | -25.63 | -184.54 | type cases, hand press, counter |
| Bindery | -63.25 | -25.63 | -190.98 |  |
| Plates and pages | -63.65 | -25.63 | -199.76 | light tables |
| Paper store | -69.57 | -25.63 | -206.77 |  |
| Staff room | -69.74 | -25.63 | -213.72 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`fires` 2, `front` 7, `hall` 4, `room` 24, `walk` 5, `work` 16

## Confirmed and guessed

Documented: outline with its three wings, eave (4.4 m), ridge (5.4 m), year (1977), one storey, the hill against the west side. The aerial of 2024 shows a red roof, a terrace with a white pergola and tables in the notch at the south-east, and a drive on the east; all three are modelled.

Guessed: the hips and valleys of the roof (the survey only gives a flat red roof), its eaves of 1.3 m, all windows and doors, every room and what stands in it. Print shop and mail room come from the brief. Names, notices and the newspaper are made up.

## What is here

- The one thing nobody else has: one sheet of newsprint runs through the whole press hall. It leaves the roll, crosses the aisle under the ceiling, goes through four presses, turns two corners over steel bars above your head and comes down into the folder.
- Print shop: press line, control desk, belt and bundles, rolls by the door, two sheet presses, ink; letterpress with type cases, a hand press and the counter; bindery with guillotine and cloth; plates and pages with light tables and an alphabet on the wall; paper store by colours; staff room.
- Mail: four sorting racks, parcel belt, packing table, carts; the post office with two hundred and twenty brass boxes that hold letters or do not, a service window, a writing desk, an envelope in the floor.
- The west rooms lie in the hill, so their windows are a strip under the ceiling, at the height of the grass.
- Ways in: two doors from the terrace, two loading doors on the east, two doors of the post office, the counter's own door. Ways through: terrace to north porch, loading drive to counter.
- Outside: terrace with pergola, a red ampersand as tall as a door, a mail cart between the two loading doors, mail boxes, bikes, bins, meters.
- Set `occupied`: proclamations on the wall and stacked by the press, opened letters in crates, sandbags, banners, a standard.

## Numbers

About 39,000 triangles outside and 42,300 inside. The compiler leaves no note.

Walked with the game's own movement: `quad-kit/walk.ts` with the 6 routes in `walks.json`, and `science-kit/walk.sh`, which finds every place in PLACES.md with the doors open and with the doors shut.
