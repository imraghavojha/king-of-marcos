# Driving review 4 — Refused

Attack review on `948060b03749fb449dcdf103aaaeab497b33446b`, seed 1. [Driving bar](../../ACCEPTANCE.md), [reference numbers](../../../src/shared/CAR.md).
**Refused** for crashes, what happens under the wheels, getting out in motion and the camera. The car you are pushing can vanish in front of you.

## Reproduce on this build

Local films in `reports/dr4/<name>/<four digits>.mp4`. Seconds from each film's start. Each folder has the keys in run.log, positions in log.jsonl and the input tape at each order in <number>.json.
I used the game's key listeners and clock in a local copy of tools/play, batched the orders, saved lab tapes and logged the vehicles. No pilot. Films at 30 fps, 768 × 432. Positions below are player coordinates in metres unless marked car. Speeds are from the snapshots alongside the films. Feel is judged from motion at game speed, without a physical controller or an input latency measurement.

### 11 Last Mile, chase — road, High

1. **Two parked cars disappear in one shove.** [Six frames](driving-4/cars.jpg). Sedan, left side at (−189.64, −24.92, 682.13). E, wait 2.5. `0015` W+D 3, W 6, C+A 1.5, wait 1. `0016` W 9, wait 1.
   At 4.95–5.05 s near (−234.8, −26.1, 728), the red car on the right disappears and comes back. At 5.60 s the muddy sedan on the left is pushing against a man in blue. At 5.63–5.90 s near (−235.6, −26.2, 730.8) the entire car is missing. You see him and the wagon behind. At 5.93 s it is back, closer. Keep both cars visible throughout contact. Reproduces review 1 §8 with different keys. No evidence here that the physical body went away.
2. **The sedan stands on its nose after hitting a low planter.** [Sequence](driving-4/planter.jpg). Same start, `0007` E, wait 2, S 1.4, W+A 2.7, W 1.7, W+D 0.1, W 2.3.
   6.73–7.10 s, 29 km/h. The nose climbs the brick box outside CYCLO and smashes the window. Then the rear flies up to sign height and swings sideways, exposing the underside at 7.55–7.95. Car origin rises from (−189.8, −24.7, 674.7) to (−190.5, −22.9, 672.1). Driver stays at 100. At 8.35 it lands across the steps. Inferred against GTA V, the kick and rotation look far too large for that approach speed. It should catch, bounce or ride over with its weight still apparent. It did not land on its side as in reviews 2 and 3. S gets it out and E leaves room beside the planter (`0008` 3–9.4 s).
3. **The bike falls, but the rider skips the flight off the saddle.** [Consecutive frames at the top](driving-4/bike.jpg). Dirt bike, left side, `0011` wait 0.5, E, wait 2.5, W 5. Along the hedge at (−150.6, −26.1, 693.7), 5.667 s seated, 5.700 already on the other side of the hedge, upright with rifle in hand. Only then does he roll. Show the separation and carry his motion over the bars. The hedge no longer repeatedly burns the bike. He loses 19, the bike lies down, he gets back up.
4. **The open door sweeps across the driver backing out.** [Sequence](driving-4/reverse.jpg). Suburban, left at (−159.64, −25.78, 687.63). `0002` E, wait 2, W+A 0.8, W 2.2, W+D 1.5, W 2.7. `0003` W 4, S 3, W+D 4. `0004` S+A 2, S+D 2, W+A 2, S 3, E, wait 2.
   At 9.0 s, reversing at 18 km/h, he gets out at (−120.1, −27.9, 710.4). He stops by 9.3. At 9.4 the door is ahead of him, at 9.65 it covers him and by 10.15 the view is through the fading car. He never dodges or reacts. Keep him clear of the moving door and the view clear of the body. Seen in projection, exact depth of contact unmeasured.
   **Improved** — the first impact here is with the café planter, not the white pickup. 100 to 82 once, no drain while pushing. Reversing in `0003` 4–7 s frees it, with no camera whip. The empty Suburban rolls on about 5 m. In `0015` the lamp in the hedge still stops the sedan (5.4 s, 100 to 90), the parking row gives way (9.3 s, 90 to 88). A different pole falls in `0016` 8.3 s. The old fast exit keys in `0017` now hit a wall before E. He gets out without entering that wall.

### 2 Toll Road, line — truck, Low

- **Good brake, reverse and moving exit.** Pickup, Space 1.5, wait 0.3, W 4.2, W+D 1, S 3.2, wait 1.4. In `0002` at 6 s it reaches 60 km/h in about 4.2 s under power (CAR.md 4.1 dry). It takes a wet bend, leans, straightens and reverses without snapping the view. Car positions 7–9 s (2702.06, −27.18, −589.58) to (2687.57, −26.90, −583.44), 60 to just backwards in 15.7 m straight-line distance (dry reference 15.6 m). One run, road sloping, no claim of equal grip.
- `0003` W 8, E, wait 3. Down the bank at 4–6 s, it rolls with the slope and settles without tipping. At (2587.5, −31.3, −560.9), 85 km/h, door opens at 8.1 s, he comes out after it, rolls and loses 47 health. Truck keeps going. This addresses the door order and free exit in reviews 1–3 for this pickup.
- `0011`, from rolling at 28 km/h, W 1, A+C 1.1, W+D 0.75, S 3.5, W 2, E. At (2727.4, −27.3, −616) and 41 km/h the tail steps out promptly, the nose turns left, the opposite input catches it without a spin (1–3 s). Less obvious body movement than the big steering change suggests. No unexplained rollover.
