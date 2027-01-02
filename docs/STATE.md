# State

2 January 2027. By the lead. **Alpha 1.1 is the last thing that was done. Everything is stopped until the owner says go on** ([his words](owner/2027-01-02.md)). No helper runs, no job runs, nothing waits for anybody.

**Released:** [Alpha 1.1](https://github.com/imraghavojha/king-of-marcos/releases/tag/v0.1.0-alpha.1.1), commit `85676cd379`, a pre-release, public since 03:35 on 2 January ([how it was made](audit/release.md)). `build` is that commit and pages on top of it. The owner's installed game is still `213364adc`: our known-bad build.

**Orders in force once work begins again:** [31 December](owner/2026-12-31.md): build, compare, play blind and attack are separate; nobody approves own work; no threshold is lowered. The release of 2 January was one exception to "no release"; the next one needs a new word.

## What Alpha 1.1 is
- Rapier moves every body. Severe contacts in sight of the bot, one whole game each: 1,373 before, 41 in the candidates of this night. Mission 2 is over its limit (8, limit 6).
- Cars roll on tyres and springs; everybody walks to the door and climbs in; a crash reaches the driver.
- All 16 missions were played to their end by the bot. Missions 1 and 2 were played to their end by somebody who knew nothing.
- New score, 123 new lines of voice; nobody has listened to them in the game.

## What it is not
- **Not verified.** In the [matrix](VERIFICATION.md) 59 fields are failed, 54 never looked at, 2 verified.
- Limbs, clothes and weapons still go through things in the picture, hardly less than before.
- The whole test run did not reach its end on it. Known red tests are [listed](audit/open-after-alpha-1.1.md).
- Windows and Linux were packed and never started. Two computers never played together.
- 30 pictures a second on the slow laptop: [not reached](evidence/weak-picture.md).

## Where everything is
| What | Where |
|---|---|
| All open faults, in order, and unfinished branches | [open after Alpha 1.1](audit/open-after-alpha-1.1.md) |
| Driving, getting in and out | [fifth review](evidence/review-driving-5.md): refused, repairs of 2 accepted |
| Camera | [fourth review](evidence/review-camera-4.md): refused; six missions not seen |
| Movement, fights | [movement](evidence/codex/review-movement-1.md), [fights](evidence/codex/review-fights-1.md): refused once, repaired, not seen again |
| Interactions, menus, friends | [interactions](evidence/review-interactions-1.md), [menus](evidence/review-menus-1.md): the same |
| Finding the way | [review](evidence/codex/review-way-1.md): 20 of 40 views misled; repaired in part, not seen again |
| Films and scripted scenes | [films](audit/films.md): judged by their maker only |
| Picture | [list](audit/picture.md) |
| Sound | [sound](audit/sound.md), [mix](audit/sound-mix.md) |
| Missions | audits [1 5 9 13](audit/missions-1-5-9-13.md), [2 6 10 14](audit/missions-2-6-10-14.md), [3 7 11 15](audit/missions-3-7-11-15.md), [4 8 12 16](audit/missions-4-8-12-16.md) |
| Ways, tests, reuse | [ways](audit/ways.md), [test audit](audit/tests-changed.md), [reuse](REUSE.md) |

## The Mac
`tools/heavy.sh`: three jobs, and two lanes for checks under 60 s (`KOM_QUICK=1`). Pictures: three pages at a time. Whole test files are the lead's. Codex: week used up until 7 January, 19:35.

## Next, when the owner says so
1. What the owner says about Alpha 1.1 after playing it. That comes before this list.
2. The rule that hides goals (`src/client/ui/index.ts:28`), then every goal of all 16 missions against every spoken line.
3. The whole test run to its end, before anything is changed. Then the red tests, one cause at a time.
4. The camera: parked cars, crowds, and the six missions nobody has looked at.
5. Limbs, clothes and weapons in the picture: one shared cause at a time, counted before and after on the same recordings.
6. Every refused part again, by people who did not build it. Blind players through missions 3 to 16.
7. Windows and Linux started once; two computers in one game.

## Questions only the owner can answer
- May 34 GB of old Codex logs be deleted?
- Two public pages in `docs/owner` quote his chat word for word. Keep them?
- Will he start the Mac program once with a real mouse?
