# Reject bad movement from ordinary play

On this Mac, use Node 22.18+, the project's installed Playwright, desktop Chrome, ffmpeg and ffprobe. No server needs to run on 8080. The timing line yields to an established game connection or the owner's dedicated Chrome launcher. No real account, multiplayer room or saved game is used.

```sh
tools/rig/check.sh "$PWD" corridor /tmp/rig-corridor
RIG_CADENCE=uneven tools/rig/check.sh "$PWD" indoors /tmp/rig-slow mover=3
tools/heavy.sh node tools/rig/score.mjs /tmp/rig-corridor/corridor
tools/heavy.sh node tools/rig/prove.mjs /path/to/private/baseline
```

The first argument is a prepared source tree with matching assets and node_modules, or the unpacked 20261226-203537 release. A bare Git tree ID does not contain the ignored assets. Make sure the three Arba prop binaries are present under tools/city/heroes/arba-props. Never substitute unrelated assets when comparing versions. Use a separate output folder for each build. The optional fourth argument is a query string, without a leading question mark.

The second argument selects street, yard, cars, crowd, stairs, indoors, corridor, exit or danger. The last three repeat the same input as street. Danger starts with the horn and running pace, corridor adds two passers-by, exit goes the other way. Crowd adds five moving neighbours and five levies. The baseline used the original flat spawn for indoors. Only the worker's initial conditions and a reference to the real actor are instrumented. The game receives timed DOM key and relative mouse events, with its normal camera and pointer lock. Additional starting-point tapes 02, 05 and 12 use those missions' ordinary spawns.

The default is real time. RIG_CADENCE=60 limits callbacks to 60 Hz, uneven requests irregular intervals averaging 50 ms. Neither can make a slow machine faster. Inspect the observed times. RIG_SECONDS shortens a smoke run. A full comparison needs 60 seconds.

## Read the result

The MP4 uses Chrome screencast timestamps. Its accompanying .json.gz holds both independent clocks, applied input times, actual canvas and quality, simulation state, the 28 articulated body joints and nearby collision geometry. For each joint the position comes from multiplying the rest point by the exact skin matrix and the actor's world matrix immediately after drawing. Positions, rotations and frame times are sampled even when the compositor drops a picture. The JSON retains no audio or screen recording outside the game. Keep all media and traces local.

Each worst-ten entry gives seconds, a measured value, limit, draw index and the absolute path of a 12-picture strip at 30 samples/s. The strip begins 100 ms before the drawing time and includes compositor lag. Rankings first take distinct failure types, then fill remaining slots by severity, with at least 360 ms between selections. Short excerpts use a final 100 ms pass when there are fewer than ten distinct moments. The index gives counts of all flags, including repeats. Body positions and same-tick observations are independent of the detector's limits.

- Reject hip-to-chest twist over 35° or 45° aiming, toe drift over 3 cm, limb penetration over 4 cm, and ordinary balance given to physics. Measure joint angular velocity using actual elapsed time and shortest quaternion arc. The review limits in check.mjs are conservative project heuristics. Elbow and knee bends also use joint positions.
- Planted feet use animator contact flags when recorded, otherwise estimated low ankle and toe height. A plant tag can outlive a real plant. A drift flag needs visual checking. Nearby panels, their openings and parked-car hulls approximate solids. Proxy overlaps between people are reported separately. Thin rails, moving props and exact mesh intersections still need film.
- A high standing trunk tilt with physical weight is a collapse. The solver's up state is not the same as falling. Events missing the necessary evidence for a qualifying blast, car, horse or drop are for review. A hit marked body may be a real horse. Exclude verified deaths, checkpoint jumps and deliberate set pieces from ordinary-contact scoring.
- Use summary.mjs with a recording basename to inspect draw gaps and stride.mjs on the straight road samples. Use see.sh BASENAME for the one-second sheet, or add a start time for a 30 Hz burst. A numerical rejection is not a diagnosis. A clean run has no power to approve a build.

## The owner's tape

Local solo play on loopback on a Mac records only game controls, ticks, look, picture times, position and quality in origin-local IndexedDB. F9 keeps a marked 30-second window. Shift-F9 exports the current ten-minute ring plus its marks as a local JSON file. The newest 20 sessions persist. Prior tape headers are available to local tools through `await __game.tape.list()` and a session through `await __game.tape.get(id)`. No upload or automatic download. The store periodically flushes. A sudden process exit can lose the final two seconds.

Pass the exported JSON path instead of the tape name to check.sh. It selects the newest mark, or the rolling window if there are no marks. RIG_MARK=0 chooses the first. Recorded picture intervals pace the replay unless overridden. To replay the simulation inputs instead, use `node tools/rig/lab.mjs local.json lab.json [-1]` with optional mark index. A mid-session start places the player at the first recorded point with a fresh dynamic world. Neither method recreates missing history. Compare position drift, nearby people, controller state and build before drawing conclusions. The lab's packed tick inputs also retain controller movement.

Run tape-test.mjs through tools/heavy.sh to check the store in an isolated Chromium profile. See BLIND.md for private paired review.
