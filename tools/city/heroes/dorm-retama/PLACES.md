# Retama Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Retama Hall: ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| West door | -238.99 | -12.96 | 161.14 | level |
| North wing door | -206.29 | -12.96 | 148.16 | steps |
| South wing door | -239.53 | -12.96 | 181.79 | steps |
| Lower door, east | -202.84 | -16.11 | 177.02 |  |
| Lower door, south | -221.97 | -16.11 | 187.27 |  |

## Outside, under cover

| Place | x | y | z | Note |
|---|---|---|---|---|
| Porch | -218.58 | -12.96 | 161.42 | two curved stairs, two double doors |
| Court | -211.57 | -14.51 | 165.75 | round bed with the retama tree |

## Retama Hall: lower floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Laundry | -205.52 | -16.11 | 175.75 | two rows of washers |
| Bicycle store | -214.72 | -16.11 | 176.04 |  |
| Boilers | -219.44 | -16.11 | 177.26 |  |

## Retama Hall: lobby floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | -225.82 | -12.96 | 167.0 | brick piers, black sofas |
| Long counter | -232.32 | -12.96 | 168.24 | 9 m, nine stools |
| Kitchen | -235.0 | -12.96 | 168.59 | behind the counter, open at both ends |
| Mail room | -233.18 | -12.96 | 178.84 |  |

## Retama Hall: upper floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Reading hall | -226.02 | -9.46 | 163.19 | over the lobby, two doors |
| Middle corridor | -231.24 | -9.46 | 166.09 | joins the wings |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Court post | -213.03 | -14.51 | 165.33 | fire basket, standards |
| Street post | -202.33 | -15.31 | 162.33 | sandbags |
| Lobby fire | -227.51 | -12.96 | 165.7 | brazier |
| Officers | -226.77 | -9.46 | 162.08 | map on the second table |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 43, `occupied` 6, `room` 25, `stay` 8, `walk` 11

# Retama Hall

**Documented.** Outline, eaves (8.6 m), ridges (10.3 m) and the dark blue-grey roof come from the survey; the aerial picture shows the court open to the east, a porch roof across its back, a path from the middle of the court to the street, and two gable ends on each side. The brief gives cream render with red brick panels, dark blue-grey windows, two curved stairs, a limestone wall and steps to the street; and a lobby with brick piers, grey carpet, black leather sofas and a long kitchen counter.

**Guessed.** Rooms, levels, the size of the brick panels, the place of the side doors, the reading hall over the lobby. The tree in the round bed is the thorn tree the hall is named after; whether one stands there is not known. Words on signs are invented.

**Simplified.** The survey gives two storeys, the brief three floors. Both hold: two floors all round, and a third below the east part of the south wing, where the hill falls away.

**What nobody else has.** Two curved brick stairs that come down toward each other in front of a long porch. Inside: a counter of brick and dark stone, 9 m long, between six brick piers.

**Ways in:** the porch with two double doors, west door, a door at the end of each wing (north wing to the east, south wing to the west), two lower doors in the south wing. **Ways through:** two stairs (the south one from bottom to top); two passages from the lobby into each wing; a middle corridor on the upper floor; two doors into the reading hall; the counter can be walked round.

**Rooms.** 68 bedrooms, 23 of them open. Laundry, bicycles, boilers and workshop on the lower floor; two trunk rooms, mail room, washrooms and kitchens in the wings; reading hall over the lobby.

**Levels** over the origin: lower floor -1.80, lobby and porch 1.35, upper floor 4.85, wall top 8.30, court -0.20.

**Where the ground was cut:** the court, a strip before the two lower doors, and a little under the houses. The steps to the street follow the uphill edge of the slope, so their south side stands free by up to 0.3 m.

**Set `occupied`:** sandbags inside the street wall, fire basket and two standards in the court, two banners from the porch, spears, shields and brazier in the lobby, a map in the reading hall, soldiers in rooms 107, 122 and 233. Circuit `stay` lights the rooms of those who stayed.

**Check notes.** The stager says that 883 panels still stand with the ground storey gone: most of the lobby floor lies on the hill. With walls, partitions and columns gone no ceiling or roof stays. The inside has 125,000 triangles, 5,000 over the guide.

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: in the boiler room, over a bucket, where the old pipe goes into the wall.
