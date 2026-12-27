# Looking back

Use the project's Node 22.18 or later. Run from a prepared source tree with matching assets. The capture hooks run only on RIG's turn tapes.

- Run `SEND_WAIT=0 tools/cloud/send.sh bash tools/stay/check.sh` for 40 pairs of turns in each mission. For a second pass with 20 and 10 second pauses on turns 5 and 18, run `SEND_WAIT=0 tools/cloud/send.sh env STAY_LONG=1 bash tools/stay/check.sh`. An individual reproduction is `node --no-warnings tools/stay/turn.mjs 1 25 armed` (mission number, seconds, optional starting act). It writes JSON to OUT_DIR or /tmp. Any disappearance, retirement, nearby creation, large displacement or incomplete run fails. Check the summary count before comparing results.
- Run `RIG_SECONDS=52 RIG_CADENCE=uneven node tools/rig/run.mjs "$PWD" turn /tmp/stay-high` for a film. Add `tier=low` after the output directory for Low. This fixture begins beside the parked cars in Quiet Hours with three guards, in the same 1280 by 800 Chrome app window and resolution settings as the owner. Changes to the spawn and squad are for reproduction only.
- Run `bash tools/stay/all.sh "$PWD" /tmp/stay-draw` to use each mission's own unmodified opening, at High and Low. Runs one at a time through the timing line, resumable. This pass keeps the frame and ID data and discards the temporary video stream. Inspect a result with `node tools/stay/read.mjs /tmp/stay-high/turn` or a filename without .json.gz from the draw pass.

The simulation test starts with the first snapshot the solo worker sends. It records simulation positions, stable IDs, a conservative camera estimate, line of sight and the creation or retirement stack. For a jump it replays the exact inputs and traces position writes on that tick. A real checkpoint restore starts a new observation window.

The drawing check projects the centres of soldiers and vehicles at the actual camera, recording IDs over twelve pixels tall. It checks the submitted character list, the distant ranks and the exact open-body instance rows of the two vehicle pools. A row omitted or entirely masked is a failure even if a wall would have hidden it. This is a submission audit. It cannot prove final pixel coverage behind another mesh, smoke, a failed shader or an occlusion query. Review the film too.

When the desktop is locked and pointer lock fails, set `RIG_OFFSCREEN=1` for the automated run. This uses headless Chrome with the same 1280 × 712 CSS viewport at pixel ratio two. Its outer window can differ by a pixel. Keep those timings separate from desktop measurements. The offscreen ID audit uses a picture slot. The dedicated turn film always gets a timing slot.

`tools/stay/all.sh TREE OUT 10 16` limits the audit to missions 10–16. To share a single picture turn across up to four consecutive samples, use a comma-separated tape name such as `turn-02-toll-road,turn-03-dine-in`. A single tape is still the default.

The first mission opens in a flat. Very few soldiers are visible on that tape. Use the parking lot film to look for a silhouette disappearing at the edge of the camera. The fixture adds stationary guards who react when hurt. At the near plane the ID check also samples corners of a vehicle whose centre has already left the frame. Dogs take a separate drawing path. They are measured at canine height and counted when the animal or fallback mesh is submitted.
