# What the lab found

Written by `npm run lab`, overwritten each time. 2026-12-25 03:22 UTC, build 95898b4f-ad8b9c61. 4 games, 3 finished, 1 were still getting on when the time was up. The well-behaved control finished.

People of the stage and what they do (only the body: everybody flinches and turns the eyes to a bang by himself):

- within 25 m of an explosion or a killing: 12 times somebody, of whom 33% run, 58% duck, 0% only face it, 8% do nothing for 2 s
- 1 of 1 do nothing at the killing at -687 4 196 (3:01, control 1), act store: student (person:classmate), pose wait, 18 m away

Somebody who knows nothing and does not look at the marker:

- stranger 1: found the way in 4 of 6 acts. site NOT alone (10:37), forge alone (0:52), store alone (3:58), gun NOT alone (5:27), learned alone (2:55), last alone (0:01)
- stranger 3: found the way in 4 of 6 acts. site NOT alone (7:15), forge alone (1:50), store NOT alone (5:04), gun alone (2:45), learned alone (3:07), last alone (0:01)
- stranger 2: found the way in 1 of 3 acts. site NOT alone (11:32), forge alone (1:03), store NOT alone (12:24)

| | Rule | Act | What | Where | When | Games | Report |
|---|---|---|---|---|---|---|---|
| 1 | stranger lost | site | 3 strangers got lost here. The first: 243 s, most of them with enemies about, without getting nearer, still 97 m to go. Followed light "stairHigh" 32x, light "stairLow" 28x, light "wayLightstair" 16x. At the goal there is light "craneTip" and light "loadWork", but it did not draw him | -798, 3, 300 | 5:55 stranger 3 | 3 | bot-14-office-hours-01-stranger-lost |
| 2 | stranger lost | store | 2 strangers got lost here. The first: 81 s without getting nearer, still 55 m to go. Followed light "wayLightstore" 70x, light "storeOut" 15x, light "wayLowfire" 5x. At the goal there is light "wayLightstore" and light "storeIn", but it did not draw him | -658, 7, 154 | 13:40 stranger 3 | 2 | bot-14-office-hours-02-stranger-lost |
| 3 | stranger lost | gun | 81 s without getting nearer, still 131 m to go. Followed light "life/fish/lampfire" 4x, voice "aadin: My ears. Whose idea was that?", light "wayLightgun". At the goal there is light "gunFire" and light "hoistLight", but it did not draw him | -696, 7, 182 | 19:30 stranger 1 | 1 | bot-14-office-hours-03-stranger-lost |

Watch one: open `/?lab` on this computer and click it, or `node tools/lab/watch.mjs <report>`. Map: `reports/maps/14-office-hours.svg`. Again: `npm run lab -- 14-office-hours`.
