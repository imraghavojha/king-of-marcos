state: ready
step: Life in mission 11: four of ten (shrine, dog, jury, guard). The other six follow
## Take over
- `content/missions/11-last-mile/life.ts`, `src/client/stage/missions/11-life.ts`, `tests/missions/life-11.test.ts`, "Life" in NOTES.md and in section 11 of SIGNALS.md.
- Lines that are not mine, `index.ts`: the import of `life.ts`, `...lifeSetup` at the end of `setup`, `...lifeProps` at the end of `props`, `alive('life', life)` as the first beat of five acts, and `life` after `rest` in `alive('still', ...)`.
- `src/client/stage/missions/11.ts`: the import and one call, `life(f)`.
- Nothing of my last job was missing in `build`. Because it arrived there as one commit, the old branch is joined with a merge that keeps `build` exactly as it is, so that no push has to be forced.
## Tested
- `tests/missions/life-11.test.ts` 11 of 11, `last-mile` 16 of 16, `all` 32 of 32, types.
- The lab before I began, on `f8c413c`: 13 of 33 games finished; "cannot finish" in 19 games at (-440, -17, -321) in `chase` and in one in `load`; "inside a wall" in 3 at (-152, -26, 679). `moments 11`: no big moment yet. The lab with the four in it is running.
- `tools/cloud/setup.sh` says NOT READY, before I changed anything: `tests/sim` has 11 failures of 644: acts:129, boss-yards:23, courage:74, course:416, fifth:46, manner:41 and 48, mission-tools:181, nerve:13, specialists:338, town:284. `c-signals` fails for missions 1, 2, 4 and 14.
## Pictures, please
Not yet. One film when all ten are there.
## Needs from others
## Open
