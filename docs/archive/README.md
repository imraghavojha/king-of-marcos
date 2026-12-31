# Archive

Old instructions, kept because they explain why things are as they are. **Nothing here is an order.** In force: [AGENTS.md](../../AGENTS.md) and the three documents it names.

| File | Was | Why it ended |
|---|---|---|
| 2026-12-24-handoff-and-cloud.md | rules for threads, models, cloud sessions, two-hour turns | the cloud, battery and schedule rules are gone since 31 December |
| 2026-12-24-cloud-testers.md | manual for counting on cloud machines | commands and traps are in [TESTERS.md](../TESTERS.md) |
| 2026-12-26-car-merge.md | state of the merge of the cars with tyres | the cars are in, see [CAR.md](../../src/shared/CAR.md) |
| 2026-12-30-fundamentals.md | first list of the ten systems | now [ACCEPTANCE.md](../ACCEPTANCE.md) |

## What was decided on 31 December, where rules disagreed

| Question | Said before | Now | Why |
|---|---|---|---|
| Time from the last player's fall to play | PLAYBOOK: under 3 s. FUNDAMENTALS: 5 s | **5.0 s at most**, counted without a break from the fall to the first picture that answers a held key, curtain and loading included. A wipe only, not while a friend can still help | A player alone has a two-second chance to save himself, the curtain takes 0.9 s: three seconds leave no time to decide. Alone we stand at 3.8 s before the restart even begins. No published stopwatch value for the reference games was found, so it is our own number until somebody measures them |
| What comes first | QUALITY and GAMEPLAY: light, then mission 1 to 16 one by one, then a gameplay pass | shared fundamentals in all 16 missions, then missions | order of 30 December |
| Is a small overlap allowed? | CONTACT: severe from 25 cm | everything that can be seen is a fault. The classes only sort the counter's cases | "0 clips" |
| New parts for short missions | GAMEPLAY, section 7: several | none until the game is dependable. The ideas stay there | "No creative mission redesign until the game is fundamentally dependable first" |
| Who may call something finished | author, lab, one critic | only somebody independent, on the integrated build | order of 31 December |
| Where tests run | in the cloud, ten helpers here | all on this Mac, one line for everybody | order of 31 December |
| The slow test laptop (XPS) | 30 fps on it as a condition | paused, somebody else profiles there. Nothing we do may make it much worse | his word of December |

## What kind of rule each old one is

| Rule | Kind |
|---|---|
| Nothing passes through anything, hangs or jumps in sight; scripts respect the world (CONTACT 1 to 7) | the owner's requirement |
| Repair the cause, never the measuring (CONTACT 8) | the owner's requirement |
| Something visible within 0.1 s of a key; GTA IV and V as minimum for bodies and vehicles (LOCOMOTION) | the owner's requirement |
| Text is one tool among several and never a running comment; the way is shown by the world (PLAYBOOK) | the owner's requirement |
| Any player may do anything at any time, order is his (PLAYBOOK) | the owner's requirement |
| 60 fps on the highest setting on this Mac (QUALITY) | the owner's requirement |
| The Last of Us and Kingmakers as the least for the look (QUALITY) | the owner's requirement, after the fundamentals |
| Limits in centimetres and seconds (CONTACT, FUNDAMENTALS) | our own working numbers, marked [P] |
| Three to five acts, 10 to 14 minutes, four kinds of play, at most 25 s without something, downs per ten minutes | our own design assumptions; reference while missions are not redesigned |
| Acts end when their goal is true; an act can be entered from any side | necessary: without it acts hang. Checked by tests/sim and `lab` |
| Same rules on host and player's machine, no random numbers or clocks in the simulation, contracts in ARCHITECTURE | necessary, checked by tests |
| One job at a time through the shared line | necessary, enforced by `tools/heavy.sh`, `tools/bench/page.mjs` and the tests' preload |
| Battery levels, charging pauses, cloud first, models for testers, two-hour threads, release checks | obsolete |
| "A mission is done when a critic cannot tell the pictures apart" | useful reference for the later look pass, not acceptance |
| Research, film studies, scripts of missions, DESIGN, DIRECTOR, SETPIECES, LIFE, CAMPUS | reference |
