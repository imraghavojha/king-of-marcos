# The quality pass

Target, in the owner's words: **The Last of Us and Kingmakers as the minimum**, on the highest setting on this Mac at 60 fps. The XPS gets its own simpler version at 30 fps and must never hold back how the Mac version looks.

Two demos made with almost the same tools as ours are the proof that a browser can do it. They are in `refs/demos/` (private): `bike/bike.mp4` (a real city by day, dusk and night), `med/berman.mp4` ("Ironfield", a medieval battle), `med/chazm.mp4` (a playable one), `med/kimm.mp4` (a dark night town, a market). The owner's comparison with our game: `refs/review/user/compare.jpg`. "The model or the browser is not an excuse."

## What those pictures do and ours don't

1. **The light has a direction.** The sun is low and behind or beside the action. Men and buildings have a bright edge and a dark side. Half of the frame is dark, and one part of the sky is the brightest thing in it. Ours is lit from everywhere, so everything is the same grey.
2. **The air is visible.** Haze in layers, warm near the sun and cool away from it. Black smoke columns with fire at the foot. Dust where men walk.
3. **The ground is a subject.** Wet mud with clods, ruts, puddles that mirror the sky, trampled grass, arrows, dropped things. Never one clean colour from the camera to the horizon.
4. **Somebody is close.** Two or three figures within 4 m, a crowd at 10 to 30 m, a building or a hill in the haze behind.
5. **Few colours.** Earth, steel, skin, and one strong colour. Our red, green and yellow props shout at each other.
6. **Real sizes and edges.** Doors have frames, frames have shadow gaps, kerbs are worn, windows have rooms behind them.

And with restraint: everything in a frame has a reason to be there. A clear subject, a quiet area next to it, one way for the eye to go. Dense is not cluttered.

## Order

First everything stands: the full map, the full university, all 16 missions on the new structure. Then part by part, mission 1 first, up to 16. **Nobody moves on until the current part is really good.** Glitches and broken pictures are fixed when they are found.

For every part, in this order:

1. **Light.** Low sun, strong contrast, haze, dark smoke, no flat grey.
2. **The frame is filled.** Soldiers near you, no big empty areas, and every element intended.
3. **Ground, buildings, props.** Mud, dirt, wear, small details. Set pieces and film scenes.
4. **Faces, clothes and animation** up close.
5. **Shooting, hits, deaths, physics, destruction** that feel heavy.
6. **Sound,** and no glitch left.

## How a part is judged

1. The lab passes (`npm run lab -- <mission>`), on a released build.
2. A person's kind of play is recorded in real time on the highest setting: 60 to 120 s of real gameplay, not posed pictures.
3. Moments from it are put next to a similar shot from The Last of Us, Kingmakers or the demos: same distance, same kind of place, same time of day.
4. **A fresh critic,** who has not worked on it, watches both and says which looks worse and why, in order of importance.
5. The reasons are fixed, and the next critic is a new one. The part is done when a critic cannot say at once which of the two is the poorer picture, or names only taste.
6. The owner gets a short clip and the comparison, and work goes on without waiting.

## Every mission has its own look

Some parts belong to Dark Souls and The Last of Us, others to Kingmakers.

| | Time, weather | Two colours | Model for the light |
|---|---|---|---|
| 1 Quiet Hours | before dawn, ground mist → sunrise with black smoke | cold blue + one warm lamp per room → rust + gold | The Last of Us opening; Ironfield for the overpass |
| 2 Toll Road | rain, late afternoon | slate blue + headlights | The Last of Us, the drive; Kingmakers in the rain |
| 3 Dine In | night rain, neon | black + violet neon and red lamps | the night town in `kimm.mp4` |
| 4 Gladiator | night arena | black + torch orange, white masts through dust | Gladiator |
| 5 Still Water | dense fog, first light | almost none: grey-green, black water | Dark Souls |
| 6 Home Court | overcast outside, shafts of light inside | dust grey + maroon | prison scenes in The King |
| 7 High Water | storm, dusk | mud brown + torch orange | Agincourt in The King; the flood in The Two Towers |
| 8 Command Performance | clear dusk, then the stage | velvet black + footlight gold | a theatre before electricity |
| 9 Top Down | wind, low torn cloud, hard side light | concrete + embers | a tower on fire |
| 10 Epiphany | blue hour, snow | blue + candle light | Dark Souls; Kingdom of Heaven |
| 11 Last Mile | cold clear noon → gold | straw + blue shadow | Kingmakers with vehicles |
| 12 Quiet Floor | night, candles | brown black + candle | Dark Souls; the hotel in The Last of Us |
| 13 Bus Loop | hard rain, dusk | navy + warning lights | Helm's Deep |
| 14 Office Hours | overcast, forges inside | lab white-blue + forge orange | sparks in the dark |
| 15 Open Gym | low winter sun, dust | gold + horse brown | the cavalry in Ironfield |
| 16 First Day | siege by fire at night → a clean bright morning | ember → pale gold | Kingdom of Heaven, the last night |
