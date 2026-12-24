# Walking, running, standing: the body of the player

A quality benchmark of its own, ordered by the owner on 24 December, **ahead of any further detail in the surroundings**. "The basic walking, jogging, running, sprinting, turning, stopping and interaction with the environment currently look extremely unnatural and weightless, even from behind."

The player looks at this one body, from behind, for the whole game. Models to study: **The Last of Us Part II, Red Dead Redemption 2, Uncharted 4, GTA V.** Theirs is the measure, not "better than yesterday".

## What is wrong today (measured in the code, 24 December)

| | Today | A person |
|---|---|---|
| W alone | 4.8 m/s, 17.3 km/h | walk 1.4 to 1.8, jog 3 to 3.8 |
| Sprint | 7.65 m/s, 27.5 km/h, at once and for ever | 5.5 to 6.5 with a rifle and a pack, after about a second |
| Walking while aiming | 3.1 m/s, 11 km/h | 1.2 to 1.8 |
| Crouched | 2.65 m/s | 1 to 1.6 |
| From standing to full speed | about 0.1 s (`v += (want - v) * 0.49` per step of 1/30 s), more than 3 g | jog in 0.35 to 0.5 s, sprint in 1 to 1.4 s |
| Stopping, turning round | about 0.1 s, no matter how fast | jog 0.3 to 0.45 s and two steps, sprint 0.6 to 0.9 s and three |
| Clips | one cycle each of walk, jog, run, sprint, back | starts, stops, turns, plants, side steps, changes of pace, each for left and right foot |

So the feet have to hurry under a body that slides like a camera on rails. No animation can save that: **the way the body is moved and the way it is drawn are one task and belong in one pair of hands.** The numbers on the right are starting values. Measure them in the footage (count frames against known lengths) and write down what was found.

## What it must become

1. **Weight that starts, travels and stops.** Speed has a build-up and a run-out. He leans into a start before he is fast, sinks into a stop, the last step is short, the pack arrives a moment after him. Faster means a wider arc: at a sprint nobody turns on a coin, he plants the outer foot, drops the hip and pushes off.
2. **Feet that carry him.** A foot on the ground stays there. Stride and rhythm fit the speed: walking about 1.9 steps a second, jogging 2.6 to 2.8, sprinting 3.4 to 3.8. Heel first when walking, whole foot or ball when running. He steps round when he turns on the spot, from about 45 degrees.
3. **Hips and shoulders that work.** The hips drop on the side of the free leg and turn with the stride, the shoulders turn against them, the head stays quiet. The arms swing from the shoulder, or carry the weapon.
4. **Posture says what is going on.** At ease, on guard, hunted, hurt, tired after a long sprint, cold, carrying somebody. At rest he stands on one leg, not like a doll.
5. **Weapons weigh something.** A pistol hardly, a rifle in the walk of the arms, a shotgun when it swings round, a machine gun in the whole body. Heavy ones start slower, stop later, and are never flicked through a wall.
6. **The world touches him.** Stairs taken step by step, a slope in the ankles, mud and water that hold the foot, a shoulder at a door frame, a hand on a wall, a car or a rail when he is close, a stumble over a body, men in the crowd he pushes aside with the arm. Low things are stepped over without a key.
7. **The camera belongs to it.** It follows with a little lag, breathes with the step without shaking, settles after a stop, and never tells of a jerk.
8. **And it obeys.** Something visible happens within 0.1 s of every key. Cancelling is always possible: a dive, a shot, a new direction break into any start or stop. Weight must never feel like delay. Aiming is exact and free of all this.

W is a **walk when nothing is wrong** (quiet scenes, no enemy who knows of him), and a **jog in danger**; the change is his, not the player's, and takes a second. Shift is the sprint, a key makes him walk at any time, a stick gives every speed between.

## How it is judged

- **Uninterrupted play from behind, in real time, 60 s or more,** with the game's own camera, on a fixed course that everyone uses: stand, walk off, jog, sprint, stop, turn back, circle, zigzag, stairs up and down, a slope, a door, a corridor, along a wall, over a kerb, mud, aiming and side steps, a shot while running. Each time next to the same action from one of the four games, same size on screen, same speed.
- **A fresh critic** says which body is the lighter and more artificial one and at which second. Nobody who worked on it judges it.
- **Numbers** that stand beside it, never instead of it: slide of a planted foot (under 1 cm), speed over time for start, stop and turn next to the curves from the references, lean against acceleration, rise and fall of the hips, steps per second against speed, time from key to first visible movement, largest jolt of a joint. `src/client/characters/motion/measure.ts` measures most of it.
- **All sixteen missions still work:** distances, chases, big moments, the hearing of the guards and the speeds of soldiers were built for a man at 17 km/h.

## What there is

- `src/client/characters/motion/`: feet that stand, balance, starts and stops (`heft.ts`), inertial blends, getting up, hands, horse, a measuring kit. Finished in the cloud on 24 December, 07:32, believed merged and not merged; brought back the same day. Slide of a planted foot 3.17 cm today, 0.19 with it. **Not connected yet:** its patches were made for an older state.
- `src/client/characters/players/animator.ts` (clips, foot locks, aim), `tools/characters/players/clips.py`, `film.mjs`, `course.mjs`.
- `src/shared/movement.ts`: moves the body, on the host and on the player's own machine alike. Whatever changes here must stay exact in both and in replays.

## Owners

| Who | What |
|---|---|
| **Locomotion** (on the Mac) | One pair of hands for everything above: how the player is moved on the ground, `animator.ts`, the clips, the camera's part, the course, the films, the comparison |
| **moving-bodies** (cloud) | Fits the finished patches to today's state, then soldiers: their speeds and starts and stops in proportion; and what the new speeds mean for all sixteen missions, with the full lab |
| "Players again" | Hands over `animator.ts`; keeps `stunts.ts`, things in the hand, clothes and pack |
| "Level engine" | Nothing here may break prediction and replays |
