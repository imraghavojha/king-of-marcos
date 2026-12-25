# How our cars drive, beside GTA IV and V (24 December, 22:45 Central)

Our two columns: `node --experimental-strip-types --no-warnings tests/sim/driving/both.ts`, same keys, same ground, pickup / saloon / suburban / bus. **"Today" is the build before the changes at the end of this page**; the script now shows the mended cars. "Seen" is measured on the car the picture draws. GTA: no web page opens from here, so a source means **read in the excerpt of a web search, not on the page**; no excerpt had a measured braking distance, lean or slide for either game. "Guess" has no source.

| | Today (switch off) | With tyres (switch on) | GTA IV and V |
|---|---|---|---|
| **Weight.** Nose down when braking, seen | 5.6 / 5.6 / 6.5 / 3.4° | 2.1 / 2.4 / 2.8 / 1.2° | IV "heavy" and "soft" [1], V stays level and settles quickly [2]. Guess: IV 3 to 5°, V 1 to 2° |
| Lean, full key at 50 km/h, seen | 5.8 / 5.1 / 6.5 / 6.3° | 6.6 / 5.5 / 6.9 / 4.0° | IV: every car leans a lot in a bend [3]. Guess: IV 6 to 10°, V 3 to 4° |
| Rocks back when it stands, seen | 1.3 / 1.6 / 2.0 / 0.9° | 0.4 / 0.5 / 0.5 / 0.0° | Guess: IV clearly, V hardly |
| 0 to 60 km/h | 2.1 / 1.9 / 2.4 / 4.3 s | 4.1 / 4.2 / 4.6 / 9.4 s | Guess: IV 4 to 5 s, V 3 to 4 s for ordinary cars |
| 60 km/h to 0, foot brake | **6.1 / 5.6 / 6.8 / 10.4 m** | 17.6 / 16.6 / 18.4 / 20.6 m | IV: brake before the corner as in a real car [4]; V lets you brake late [2]. Guess: IV 18 to 20 m, V 12 to 14 m |
| The same, handbrake, straight on | **3.6 m, every car, the bus too** | 19.9 / 18.5 / 20.4 / 22.3 m | Guess: 20 m and more in both |
| **Tyres.** Grip in that bend | 1.76 / 1.98 / 1.61 / 1.05 g | 0.86 / 0.94 / 0.80 / 0.64 g | V, Bobcat XL: grip 1.95 at most, 1.75 when sliding, in the game's own units [5]. IV: poor traction [6] |
| How they let go | not at all: 5° at full gas, on rails | 2°; past the peak grip falls, a wheel can lock or spin | V keeps 90 % when sliding (1.75 of 1.95 [5]) |
| **Handbrake.** A tug at 60: tail out | 51 / 54 / 49 / 37° | 43 / 55 / 44 / 16° | IV: you cannot take a fast turn by the handbrake alone [4] |
| Back in line after | **0.2 / 0.3 / 0.2 / 0.2 s** | 1.3 / 1.5 / 1.3 / 0.9 s | Guess: about 1 s in both, longer in IV |
| **Springs, kerbs.** Kerb of 14 cm at 35 km/h, nose up | 2.8 / 3.2 / 2.7 / 1.1° | 3.0 / 3.9 / 3.0 / 1.4° | V: bumps press the springs, and a pressed wheel grips more [7]. Guess: each wheel by itself in both |
| Body jumps within one picture (1/60 s) | **7.2 / 7.1 / 7.2 / 9.7 cm** | 0.7 / 0.9 / 0.7 / 0.7 cm | Guess: no jump in either |
| **Hits.** Into another car across the road, 50 km/h | **drives through it: 50 left, the other does not move** | 22 / 18 / 26 / 42 left, pushed 4.5 / 3.0 / 4.7 / 8.8 m | Both push each other. IV's crashes are called the more realistic ones [3] |
| Into a brick wall at 50 | stops, costs 10 / 16 / 8 / 5 % | stops, 10 / 15 / 8 / 4 % | Guess: stops; IV can throw the driver out |
| **Damage** | dent at front or back only, bumper, glass, burst tyres (seen only) | dent on the side the blow came from; a burst tyre holds less | IV: damage counts far more than in San Andreas [8]. Guess: both bend where they are hit |
| **The driver** | hands follow the wheel (63° each way); trunk and head do not move with the car, 0° | the same; only people on the bed sway | Nothing found. Guess: hands on the wheel, sway, a look back in reverse, in both |
| **Camera** | follows the mouse only | the same | Guess: swings back behind the car by itself, in both |

[1] gta5-mods.com, "Handling Clone from GTA IV". [2] positioniseverything.net, "GTA 4 vs GTA 5". [3] kotaku.com, "15 small things GTA IV does better". [4] destructoid.com, "a GTA IV driving guide", and a Steam discussion. [5] gtacars.net, Bobcat XL. [6] a change log on nexusmods.com. [7] nodo.freeforums.net, one player's theory. [8] vgchartz.com, "Hands-On".

**What the changes made of it** (cloud/cars, switch off, 25 December, 00:10 Central; the same script, same order of cars). The two lines with * are on cloud/cars-saturday and stay out if the testers' count fails.

| | Before | Now |
|---|---|---|
| Into another car at 50 km/h | through it | 26 / 20 / 29 / 43 km/h left, it is pushed 4.1 / 3.2 / 4.4 / 6.5 m, dents where they met; one that a mission holds in its place stops it |
| Back in line after the handbrake * | 0.2 to 0.3 s | 0.8 / 0.9 / 0.7 / 0.6 s, caught by steering in 0.4 s |
| 60 km/h to 0: foot, handbrake * | 5.6 to 10.4 m, 3.6 m | 11.2 m, 9.0 m, every car |
| Into a person | through him | stops against him up to 15 km/h, above that he is thrown (the body side is Physical bodies'), a shallow dent, the nose dips 1° |
| Body jumps on a kerb within one picture; people in it | 7.1 to 9.7 cm; stiff | 1.4 / 2.0 / 1.4 / 2.3 cm; sway out of the bend and forward under the brake |
| Camera with keys alone | up to 164° off | lags up to 7° for half a second, then looks 2 to 7° into the bend, once its owner takes the patch |

**What it says.** Today's cars look heavy (they lean and dive as far as IV) and drive like toys: they stop in a third of the way, hold twice what a tyre can, and pass through each other. The tyre model is right in every line that is bold, but no human has driven it, and children take half as long again for a road.
**Advice: leave the switch off for Sunday, and mend the bold lines in today's cars.** Five changes, in the order a player notices: 1 cars hit each other, with dents where they met; 2 the camera comes back behind the car (a patch for its owner); 3 a slide that lasts and brakes that need their way; 4 driver and passengers sway, brace and look; 5 wheels take a kerb, the body follows. 1, 3 are new for today's cars only; 2, 4, 5 serve both.
**Before the switch could go on: 12 to 16 hours of work and counting**, none of it possible before the new lens of Friday evening: camera 1 h; film and a drive by hand on the Mac 1 h; the four patches and mission 11 proven again 3 h; whole test suite and all missions counted 3 h; mending what that finds 3 to 6 h; an evening of four on the line 1 h. **Two days before the release this could go wrong:** act times and downs of missions 1, 2, 11 and 13 shift because cars brake three times as long; drivers get stuck after a crash (10 s against 6); mission 11's bed act and wagon wall rest on the old grip; and there is no time left to put it back quietly.
