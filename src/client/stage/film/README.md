# Film moments

Scenes in `scenes/`, written with `compose.ts`, played by `film.ts`, listed in `index.ts`. Record one: `node tests/stage/film.mjs --scene title --stills 0.8,3` (options at the top of that file; it waits for the graphics chip).

## Log, newest last
- 24 Dec 04:30: new helper. The title's first take shows sheet metal, measuring the driver's head in the truck (`face` in compose.ts). Next: menu loop from scenes/menu.ts.
- 24 Dec 04:33: why the sheet metal: his head goes through the roof (top of the head about 1.85 m in a 1.80 m pickup, `tests/stage/film/seat.mjs`). Told "Players again". The title's first take now stands on the dashboard (`cab` in compose.ts), not yet seen.
- The menu loop is made by `tests/stage/film-menu.sh` (records scenes/menu.ts, cross-fades the end into the start, writes assets/built/menu/). Tried on another film, it works. The tunnel's soft light and the concourse are written (bowl/mouth.ts, bowl/concourse.ts), a recording is in the queue: `/tmp/film/tunnel.log`.
- 24 Dec 04:40: waking scene: during the call the face got a tenth of the light it has in take one. `warm` in scenes/wake.ts raised from 13 to 105 cd, the take darkened to -1.35 stops, not yet seen. In the queue: title 0.8 s, menu 3 s, tunnel, wake stills (all in /tmp/film/*.log, *.png).
- For step e: mission 3's supper (content/missions/03-dine-in/table.ts) is already playable with nods, spoons and consequences. It is the model for 8 and 14.
- 24 Dec: "Players again" takes the heads through the roof, in the seated pose, after their set-piece work. Do not touch the drive pose or vehicles/specs.ts. When it is in: look at the title's first take once more, the camera hangs on the head.
- 24 Dec 04:44: menu still is good (/tmp/film/menu-3.0.png), the whole loop is being recorded: tests/stage/film-menu.sh, log /tmp/film/menu-loop.log.
- 24 Dec 04:55: title's first take shows his face from the dashboard. He was see-through, because the game fades a body near the lens: `close` in film.ts now marks film close-ups. Stills with more fill in the queue: /tmp/film/face.jpg. Wake: two lamp strengths in the queue: /tmp/film/wab.jpg (above 300 cd, below 620).
