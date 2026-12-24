# Brogdon Hall: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Brogdon Hall: ways in

| Place | x | y | z | Note |
|---|---|---|---|---|
| Upper green door | -88.7 | -15.29 | 97.9 | head of the outside stair |
| North door | -97.59 | -18.59 | 89.41 | steps up to the lawn |
| West door | -110.86 | -18.59 | 101.18 |  |
| Lower door, east | -85.12 | -21.89 | 122.12 | level |
| Annex door | -92.43 | -21.89 | 133.53 | deliveries |

## Outside, under cover

| Place | x | y | z | Note |
|---|---|---|---|---|
| Bridge | -86.06 | -18.59 | 110.33 | brick steps, over the areaway to the arches |
| Loggia | -88.43 | -18.59 | 110.68 | four arches, two double doors |
| Gallery | -88.43 | -15.29 | 110.68 | over the arches, open to the east |
| Areaway | -87.12 | -21.21 | 103.84 | under the bridge, open to the south |

## Brogdon Hall: lowest floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Laundry | -91.14 | -21.89 | 106.05 | behind the square openings |
| Big kitchen | -91.1 | -21.89 | 113.12 | stores in the set |
| Table tennis | -96.48 | -21.89 | 123.21 |  |
| Boilers | -97.57 | -21.89 | 103.56 | one way in |
| Annex | -92.49 | -21.89 | 131.11 | bins |

## Brogdon Hall: lobby floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | -95.08 | -18.59 | 109.46 | white discs, maple wall |
| The stand | -99.89 | -18.59 | 109.77 | behind the steel shutter |
| Mail room | -93.03 | -18.59 | 94.6 |  |
| Music room | -95.77 | -18.59 | 123.92 |  |

## Brogdon Hall: gallery floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Winter garden | -92.81 | -15.29 | 104.27 | door to the gallery |
| Chess corner | -90.98 | -15.29 | 115.32 | one way in |
| Study | -98.32 | -15.29 | 105.29 |  |
| Sitting room | -97.66 | -15.29 | 113.88 |  |

## Brogdon Hall: top floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Cinema | -99.33 | -11.99 | 102.61 | a sheet and four sofas |
| Gym | -97.66 | -11.99 | 113.88 |  |
| Kitchen | -95.86 | -11.99 | 123.32 |  |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby fire | -95.24 | -18.59 | 108.37 | brazier, plan on the pool table |
| Bridge post | -82.49 | -20.39 | 109.81 | sandbags, fire, standard |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`main` 59, `occupied` 7, `room` 28, `stay` 7, `walk` 13

# Brogdon Hall

**Documented.** Outline, eaves (11.5 m), ridge (15.5 m), hipped roof and its colour come from the survey; the aerial picture shows a paved path from the east to the middle of the east side and a low annex on the south. The brief gives white limestone in the Spanish manner, a loggia of four round arches over square openings, an open upper gallery, an outside stair to the second floor, a brick path under oaks; and a lobby with a dark ceiling and floating white discs and a wall of maple with a steel shutter.

**Guessed.** That the arches face east: only there does the hill fall far enough for openings below them, and only there does a path arrive in the middle. The areaway and the bridge over it, the green of doors and windows, all rooms and levels. Words on signs are invented.

**Simplified.** The part of the outline that stands out on the east is 0.6 m longer at each end than surveyed, so that it holds four equal arches; the shallow one on the west (0.5 m) is left out. The annex has a flat roof; the small tiled roof beside it is not built.

**What nobody else has.** Twenty white discs under a black ceiling, and the stand behind its half-lowered shutter in the maple wall. Outside: four arches above a sunken brick yard with iron bars, and a bridge over it.

**Ways in:** the bridge to the loggia with two double doors, the outside stair to the green door on the gallery floor, north door, west door, lower door on the east, annex door. **Ways through:** two stairs (the south one from bottom to top, the north one from the lobby floor up); two corridors that meet at both ends on three floors; openings from the lobby into the west corridor on either side of the maple wall; a middle passage on the two upper floors; two doors from the gallery into the house.

**Rooms.** 49 bedrooms, 17 of them open. Laundry and big kitchen behind the square openings; table tennis, trunks, workshop, bicycles, boilers beside them; music room, mail room; winter garden, chess corner, study, sitting rooms on the gallery floor; cinema, gym and kitchen on top.

**Levels** over the origin: lowest floor -2.10 (east half only), lobby 1.20, gallery floor 4.50, top floor 7.80, wall top 11.20. The areaway lies at -1.42 and is open to the south, so nobody is caught in it.

**The Commons** touch the west side between y 3.0 and 7.4: no windows there on the lobby and gallery floors. The two houses are not joined; their floors differ by 0.8 m.

**Where the ground was cut:** the areaway, the strip in front of the lower east door, a little at the north and west doors. The north door has steps up to the lawn.

**Set `occupied`:** arms behind the shutter, spears and shields on the maple, a brazier in the lobby, a plan on the pool table, stores in the big kitchen, a chest and spears in the sitting room, soldiers in rooms 126, 229, 302 and 330, two banners from the gallery, sandbags, fire basket and standard at the foot of the bridge. Circuit `stay` lights the rooms of those who stayed.

**Check notes.** The stager says that 869 panels still stand with the ground storey gone: the lobby floor of the west half lies on the hill. With walls, partitions and columns gone no ceiling or roof stays. The inside has 126,000 triangles, 6,000 over the guide.

**Walls.** Inner walls and ceilings are calm paint with little dirt (`paint#...`, 0.06 to 0.1). The peeling layer `plaster` is kept for one patch of about a square metre, drawn by `damp()` in `quad-boiler/modern.py`: in the boiler room, over a bucket, where the old pipe goes into the wall.
