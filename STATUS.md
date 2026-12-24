state: working
step: read the brief, the engine and the mission; baseline of the lab; designing the deck
## Take over
Nothing yet.
## Tested
- `npm run lab -- 02` on `build` 2f74582, before any change: 5 games, 5 finished, two rules broken (too few ways into `motel`; two men in one place in `out`). The longer run with three seeds is on its way.
- `tools/cloud/setup.sh`: inputs unpacked. Its type check stops at a file that is not mine, see "Needs from others".
## Pictures, please
None yet.
## Needs from others
- `tests/missions/c-pilot.ts:5` imports `soundSources` from `12-quiet-floor/places.ts`, which no longer exports it. It is the only type error on `build`, and it makes `setup.sh` say NOT READY.
## Open
Everything in the brief.
