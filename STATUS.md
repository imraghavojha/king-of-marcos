state: working
step: the machine is set up; looking at the four cloth pieces from behind before changing them
## Take over
Nothing yet.
## Tested
- `tools/cloud/setup.sh --army` on an untouched `origin/build` (8e9ab0e): NOT READY. `tsc`: three errors in `tests/missions/c-pilot.ts:5` and `c-places.ts:6,36`. `tests/sim`: 587 of 592 pass, 5 fail. None of it is in my folders.
- Blender 5.3.1 with numpy builds `helmet_hood` in 4 s.
## Pictures, please
None yet.
## Needs from others
- `tools/cloud/inputs.json` still names the release `cloud-inputs-1224-0026`, which has no army archive, and has no `army` entry at all. `setup.sh --army` then skips the soldiers' cache without a word (`have` compares two empty strings). The archive is in `cloud-inputs-1224-0334`; I fetched it by hand and checked it against GitHub's digest (sha256 f63e825e...). Please commit the new `inputs.json`.
## Open
- The cache has no `motion.bin`, so I test the clothes in poses made with `rig.py` and `poses.py`, not in the packed clips.
