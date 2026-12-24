state: ready
step: hood and leather hood are ready to pack; now the tunic's armpit, then cloak, apron and the four commanders
## Take over
- `helmet_hood` 6399/1499/260/55 triangles, `helmet_leatherHood` 6393/1514/260/56 (from `pack.mjs`). Build with `run.py -- wear helmet_hood helmet_leatherHood` (25 s each: the cape really falls on a standing man).
  - From behind: no neck any more. The cloth leaves the skull at the ears and slopes to the shoulders like a tent; the edge of the cape is thick and turned in. The hood's point is drawn out into a tail that lies on the back.
  - From the side: folds run from the temple to the nape and gather where the slope ends. The face opening is a smooth egg with a sewn band.
  - From the front: chin, neck and collar are covered, the cape lies round the arms instead of standing out over them.
  - The leather hood has the same cut, stiffer, with a riveted seam, a strap and the eyepieces lying on it.
- New helpers, only for modelling: `posing.py` (a part in any pose), `fit.py` (what comes through what), `cloth.py` (cloth that falls on a standing man and is carried back to the rest pose).
## Tested
- `tools/cloud/setup.sh --army` on an untouched `origin/build` (8e9ab0e): NOT READY. `tsc`: three errors in `tests/missions/c-pilot.ts:5` and `c-places.ts:6,36`. `tests/sim`: 587 of 592 pass, 5 fail. None of it is in my folders.
- Blender 5.3.1 with numpy builds `helmet_hood` in 4 s.
- `fit.py` over tunic and sleeves, 30 poses: on average 0.5 % of what lies under the hood comes through it, 6.5 % in the worst pose; leather hood 0.15 % and 2 %.
## Pictures, please
Both hoods in the game, from behind and from the side at 1 to 4 m, standing and in a blow with the arms over the head. In that blow the cape still pinches a little behind the left armpit.
## Needs from others
- `tools/cloud/inputs.json` still names the release `cloud-inputs-1224-0026`, which has no army archive, and has no `army` entry at all. `setup.sh --army` then skips the soldiers' cache without a word (`have` compares two empty strings). The archive is in `cloud-inputs-1224-0334`; I fetched it by hand and checked it against GitHub's digest (sha256 f63e825e...). Please commit the new `inputs.json`.
## Open
- The cache has no `motion.bin`, so I test the clothes in poses made with `rig.py` and `poses.py`, not in the packed clips.
