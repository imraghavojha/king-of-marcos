# The meter for the films

Plays every film of the campaign without the graphics chip, 30 pictures a second, and says what no camera could have filmed and no body could do.

```
tools/films/all.sh reports/films/now              # every film, about half a minute each
tools/films/all.sh reports/films/now 08:page 11   # one film, one mission
node tools/films/table.mjs reports/films/now reports/films/before --long
```

Every finding names film, seconds, who, and how many centimetres.

| Word | What it means | From |
|---|---|---|
| seat | sits over the surface, or in it, for 0.8 s | 6 cm over, 14 cm in |
| sole | a shoe over the ground, or in it | 6 cm over, 5 cm in |
| air | nothing of the body touches anything for 0.3 s | 8 cm |
| alone | a thing moves, and no hand and no support is near | 0.5 cm a picture |
| hangs | a thing touches nothing | |
| grip, pierced | a palm away from what it holds, or fingers in it | 6 cm |
| lens | a body or a thing before or around the lens | 12 cm |
| flight | the lens goes through something between two pictures | |
| black, twice, way | black inside a film, one line twice, something in the way when control comes back | |

`stage.ts` starts the game, `skin.ts` gives every body as it is drawn, `solids.ts` and `cars.ts` the things, `judge.ts` the rules, `list.ts` the moment at which a mission plays each film. What was looked at in pictures and is right as it is stands in `LOOKED` in `list.ts`, with the reason. It is still printed.

A silent meter does not make a film right. It is a list of where to look first.

**What it does not see:** whether a picture is good. Cloth through cloth, a prop that covers a face, the light, the sound. The city is not loaded, so what hangs on a city wall is called hanging. A film without findings still has to be looked at.

Record the same moment: `node tests/stage/film.mjs --live --entry page --mission 08-command-performance --seconds 20 --out reports/films/page`.
