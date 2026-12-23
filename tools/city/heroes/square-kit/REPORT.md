# The courthouse square

Seven models stand on the real footprints of 39 survey lots. Coordinates and counts are in [PLACES.md](../courthouse/PLACES.md).

## Confirmed and guessed

| Part | Confirmed by | Guessed |
|---|---|---|
| Courthouse outside | County aerial and night photo, the Archipedia photo, street views from north and south-east, survey outline, surveyed steps and doors on all four sides | East and west fronts beyond the door position, chimney-side details, height of the drum gallery |
| Courthouse inside | 1980 survey text: rotunda through three floors, star in terrazzo, walnut and brick lower walls, iron newels, oak rails | Room uses, both stairs, the courtroom's place and gallery, attic, dormer and drum gallery |
| North side | Street view and aerial | Cafe and saloon ground floors behind the trees |
| East side | Street view from the cigar shop to the barber | Coffee shop, Maylou's, the Squire's front, insurance, Valentina's, pawn shop, annex |
| South side | Street view from Allstale to the mission front | Simon Fort building, all of the south-east block, including the Mark's front |
| West side | Street view from Cardinal to the panel building | Dragon's Hair and Nephow's |
| Shop interiors, back alleys, roofs | Lot depth and roof height from the survey | Everything else |
| Bank drive-through | Nothing. The dossier shows no bank here | Added behind the pawn shop for the forge |

The pawn shop, games shop and drive-through bank are inventions for the mission. Private persons named in the map data were left off the signs.

## Rebuild

`sh make.sh <slugs>` models and compiles, `run.sh walk <slugs>` checks every mark, route, breach and support, `run.sh mission` checks mission 10's marks, `run.sh finish` numbers the lamps and writes PLACES.md, `run.sh bake <slugs>` makes the light volumes. Run `finish` before `bake`. The models are written by plain Python with fontTools, not Blender, so a block takes about two seconds.
