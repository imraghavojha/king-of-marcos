# Encounter and counter trials

Run `node --experimental-strip-types tests/sim/variety.ts 24` from the repository root. These scripted probes measure how much a chosen response helps. Human players may discover different tactics.

In 24 tours the director produced 275 encounters. The bot saw an average of 9.63 of the ten combinations by the end of a tour. No combination repeated within the previous three. Each tour stopped at 12 encounters or three simulated minutes. The observer's health and ammunition were refreshed for the tour.

Each row below used 24 seven-second trials with no response and another 24 with a scripted response. Both used normal health and the same seeds. Damage includes any supporting units. The counter column counts successful actions, so one trial can contribute several.

| Specialist | Mean HP lost ignoring | Mean HP lost responding | Observations from the response scripts |
|---|---:|---:|---|
| Pavise | 68 | 29.33 | 8 shield kicks. Across pavises and porters, 16 flanking hits and 16 shield blasts |
| Hookman | 29.33 | 0 | 32 avoided pulls and 8 interruptions |
| Netter | 0 | 0 | 8 evasions, 8 blade cuts, 8 friendly rescues and 8 shot escapes. Restraint fell from 2.71 to 0.24 seconds |
| Falconer | 82.08 | 68 | 8 bird hits, 8 lure hits and 24 handler kills. The unopposed mark lasted 5.69 seconds. Loud gunfire can alert the crossbowman even without a mark |
| Siphoneer | 100 | 0 | 16 tank hits. Ignoring the spray was lethal in every stationary trial |
| Climber | 76 | 0 | 48 interrupted climbs across 24 fixtures |
| Hornblower | 12 | 0 | 24 stopped calls, preventing 24 reinforcement groups |
| Censer | 42 | 23.58 | 8 smoke dispersals and 16 interrupted casts |
| Duelist | 93.79 | 33.25 | 16 accepted duels won with a blade, 8 deliberately broken challenges |
| Lantern | 20 | 3.33 | 8 mirror hits and 8 turned-away flashes |
| Porter | 95 | 0 | 8 interrupted throws. 19 of 24 stationary players went down |
| Surgeon | 48 | 38 | 24 interrupted rescues |
| Looter | 19.17 | 13 | 24 stolen guns recovered by hitting the carrier |

The highest remaining damage after a counter came from the falconer and his crossbowman. The looter did the least direct damage among the armed attackers. Its important consequence is the inaccessible weapon slot until the gun is recovered. No response script went down in the seven-second samples. Longer co-op play and actual level sightlines still need human playtesting.
