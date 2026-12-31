# Interaction reuse

## Needs fixed before the run (base 9d430aeb2)

At 30 Hz, one E press must operate exactly the advertised eligible target. Aim at each of five adjacent targets (door, floor weapon, downed friend, car, crate), then repeat without the rescue emergency. Score explicit look separately from automatic rescue priority. Repeat in a real mission. Zero through-wall uses, silent refusals, prompt/press mismatches or transfers under a held key. Progress every working tick, interrupt within one tick on release, resume from a mid-hold copy with identical results. Test overlapping users. Prompt anchored to its target (working limit 32 px at 720p when unobstructed). Bit-identical decisions on server and predicting client, serializable state, no wall clock or render scene in authority. Report CPU per query/tick with and without 1,500 bystanders (working budget 0.25 ms per player median). No replacement unless it preserves game-specific reach, refusal, boarding and the eight-tick early press.

## Decision for the lead

**Keep our selector. Adopt cancellation until release.** Start Vite with `KOM_HAND=ray-state` for the joint trial, unset for normal play. Checked the MIT files of pmndrs 6.6.32, XState 5.33.5, Mistreevous 4.3.1 and [Godot Interaction System](https://github.com/MASSHUU12/godot-interaction-system/blob/57e240ab91c1fd7727bb4b0a912e059a42d963a9/LICENSE).

| Game trial | Existing offers tests, of 16 | Lost crate, still holding E | Median µs offer / press, empty → 1,500 levy |
|---|---:|---|---|
| Original | 16 | switches to door | 5.5 / 3.6 → 9.6 / 10.2 |
| Area + focused ray | 11 | switches | 9.9 / 3.0 → 13.9 / 12.9 |
| pmndrs + game fallback | 16 | switches | 2.5 / 2.6 → 10.8 / 10.8 |
| XState | 16 | spent | 1.3 / 16.0 → 11.6 / 19.5 |
| Mistreevous | 16 | spent | 1.3 / 4.4 → 8.8 / 10.0 |
| pmndrs + XState | 16 | spent | 1.9 / 10.9 → 9.2 / 20.5 |

Busy Mac, Node 22, 21 blocks of 100 separate offer and grasp calls after four warm-ups. Differences among unchanged selectors show order noise. No rendering.

* Seed 3, two players. Every variant picks all four objects on direct looks when the friend is healthy. Downed, he wins **every** look. Two helpers both report 0.32 at tick six. Six more ticks replay identically from a save. Release clears both rings in one tick. Disable the held crate on tick two and put another work target in reach. Original grasp deletes the invalid grip and takes the neighbour without a new press.
* 04 Below, seed 5, start 1.2 m south of cut. E ticks 5–13, up through 19, E again. All six show half progress at 13, no ring at 14, resume at 10/18 on 20 and finish on 28. Missing author text and mission-specific key readers remain outside the selector.
* [Godot](https://github.com/MASSHUU12/godot-interaction-system/blob/57e240ab91c1fd7727bb4b0a912e059a42d963a9/addons/interaction_system/src/interactor/InteractorSpatial.cs) exposes focus and nearest separately. We combined ray first, nearest eligible 3D centre second. Misses include bell vs boat and two cars. No Godot runtime. Real pmndrs RayIntersector used pooled 0.25 m spheres, 0.45 m car flank and simulation eye. Hits with game fallback passed 14, stealing blanket and hood. Deferring car hits to the existing winner restores 16 but requires keeping our ranking and another geometry model.
* XState pure transitions on cached snapshots and a synchronous Mistreevous selector store only grip and expiry. Cancellation consumes the press because we specified it. Both adapters exceed the roughly 20 lines of bookkeeping they replace. Reach, progress, drag physics, boarding, UI and wire remain.

**Next.** Reproduce lost-target transfer in a failing test. Consume cancelled grips until release, preserving early presses. Test deliberate looks away from a rescue before changing priority. A [Part II gate frame](https://www.gamepressure.com/the-last-of-us-part-ii/gfx/word/204520687.jpg) places one button on the seam. [Uncharted 4](https://www.gamepressure.com/uncharted4/gfx/word/586998906.jpg) shows a small glint ahead. In [Left 4 Dead 2](https://steamcommunity.com/sharedfiles/filedetails/?id=3011732705) the first-person keyboard scene leaves the centre open and team health below. The white instructions are guide annotations. Stills say nothing about arbitration or hold timing.

The separate pmndrs ScreenRayIntersector test used the actual ChaseCamera and `whereIs` anchors, both shoulders at 1280 × 720. At the simulation's eight direct looks, all eight centres of the target proxies lay 69–71 px from picture centre. A centre ray missed eight times, a ray through each projected anchor found all eight. This measures shoulder parallax.

Developer tests on 6bc19549e and research branch follow-ups. `reports/reuse-c/` contains `course.json`, `cut.jsonl`, `screen.log`, `*-offers.log` and `king-of-marcos-play/rc-opening-use/browser.json`. All six course decision/progress records (excluding timings) matched exactly as JSON in Node and Chrome. Full replication and latency untested. Run `tools/heavy.sh node --experimental-strip-types --no-warnings tools/reuse-c/run.ts`, then substitute `mission.ts` or `screen.ts`. For the unchanged offers tests use `KOM_HAND=ray-state sh tools/reuse-c/check.sh tests/sim/offers.test.ts`. Other modes are `ours`, `ray`, `raw-ray-state`, `area`, `state` and `tree`.

**Film.** `reports/reuse-c/use.mp4`, 0b7ef83d4, 04 Below in solo lab, left original, right pmndrs + XState. Space skips the opening, lab places him at the cut point as in the simulation, then identical E orders. Both display “Cut bonds”, stop the ring on release, resume at 10/18 and clear after completion. The label remains one recorded frame past the authoritative target (ticks 91 / 92 respectively). All 40 anchored frames per side put the CSS anchor within 0.13 px at 720p of the projected prop. The button still appears against his shoulder with no obvious bonds. Check the authored anchor and sightline with mission 04. The original approach recording spent the presses skipping the opening, so it cannot test work. Repeat with `bash tools/reuse-c/films.sh` in a fresh worktree, inspect `king-of-marcos-play/rc-*-use/trace.jsonl`.
