state: working
step: interface for the director published; the core and the shield wall come next
## Take over
`src/sim/groups/README.md`, `src/sim/groups/types.ts`, `src/sim/groups/list.ts`: names, cards and the interface for `director-learns`. Data only, nothing runs yet. `index.ts` with `fits`, `running` and `enrol` follows with the shield wall.
## Tested
`tools/cloud/setup.sh`: tests pass, lab 01 plays. Type check fails before any change of mine: `tests/missions/c-pilot.ts(5,10)`, `soundSources` is not exported by `content/missions/12-quiet-floor/places.ts`.
## Pictures, please
None yet.
## Needs from others
Nothing yet. Hooks will be patch files in `src/sim/groups/hooks/`.
## Open
All eight groups.
