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

**Two alarms of the first round, looked at in pictures (16):** in `swords` the books stood still while their readers turned, in `siege` she held an iron that lay beside her hand. Both times the film was wrong, not the meter; both are repaired. The lid of an ammunition case that is called hanging in `siege` and in play is its open lid, and looks right.

**The sequences during play:** `tools/films/play.sh reports/films/play 03:supper:60` lets somebody play an act like a person, unhurt and with ammunition, and judges the people and things of the stage around that player (seat, sole, air, alone, hangs, grip, pierced; not the lens, which has its own tests). What a hanging thing touches may belong to a house that is not loaded here: look at it in the game before you repair it.

**How a film begins:** `list.ts` says what has to have happened before (`prepare`) and what somebody does on the way there (`during`, before every step). Meter and recorder use the same lines. A film asked for by hand in an empty place proves nothing.

Record the same moment: `node tests/stage/film.mjs --live --entry page --mission 08-command-performance --seconds 20 --out reports/films/page`.
