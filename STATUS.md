state: working
step: 5 of 5, all four can be played in yards; measuring cost and the lab after
## Take over
Nothing yet.
## Tested
- `tools/cloud/setup.sh`: tests pass, lab 01 plays. One type error before any change of mine: `tests/missions/c-pilot.ts(5,10)`, `soundSources` is no longer exported by `content/missions/12-quiet-floor/places.ts`.
- Before: `tests/sim/tick-cost.ts 4 3`, 300 awake men, 4 players: mean 1.29, p50 1.25, p95 1.65, p99 2.12 ms.
## Pictures, please
None yet.
## Needs from others
Nothing yet.
## Open
Everything.
