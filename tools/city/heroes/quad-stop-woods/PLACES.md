# Bus Stop: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Owl stop, from the street | -286.32 | -13.29 | 206.16 |  |
| The oak owl | -283.9 | -13.01 | 201.29 | carved, 2.6 m high, with a bench round it |
| Behind the wall | -290.6 | -13.01 | 198.87 | shelf of books, chess table, not seen from the street |
| Lawn | -288.41 | -12.51 | 193.84 |  |

## Occupation: set `occupied`

| Place | x | y | z | Note |
|---|---|---|---|---|
| Picket | -286.91 | -13.28 | 206.26 |  |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`occupied` 1, `walk` 3

## Notes

**Documented.** Outline (12.5 by 7.9 m), highest point (5.35 m) and the colour of the tiles come from the survey (`data/geo/buildings.json`, c20829). The aerial shows one orange roof on the brick pavement of Woods Street, with a path and lawn behind it and trees on both sides.

**Different from the survey.** It calls the roof flat, with its edge at 4.4 m. A hipped roof like that of the other stops is built, highest point 5.25 m, edge at 3.2 m: the 4.4 m look like the mean of a sloping roof. The eaves stand 0.4 to 0.5 m over the outline.

**Guessed.** Everything under the roof, the name of the stop and its lines.

**What nobody else has.** An owl, taller than a man on its stump, cut with a chain saw from an oak that fell in a storm, with a ring of boards to sit on round it. She looks to the street. The same owl sits in tiles on the wall.

**Ways.** Open on all four sides. The wall gives cover from the street; behind it are a shelf of books to swap and a chess table with a game left halfway.

**Set `occupied`:** a picket: fire and sandbags at the kerb, three mats, spears, jars, a standard. The brief does not ask for it; leave it hidden where no army stands.

**Ground.** The floor lies level at 0.05 m from the origin. The lawn is lowered a little under its edge; paving runs down or up to the ground on all sides.

**Shared.** The shelter's parts come from `quad-stops/stop.py`. The axes are turned round there: u = -x, v = -y.
