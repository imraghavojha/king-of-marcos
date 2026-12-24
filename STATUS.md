state: ready
step: built from 552917bc: the soldiers' pack with 190 parts, all six garments, the 26 movements as an addition to the live motion files. The tar is in the conversation
## Take over
- `army-looks-1224.tar`, sha256 `3161f27d60eb4649c264313f11d08748919cab7782227b0e6144c3237000b358`. Its README.txt says where everything goes, CHANGES.txt lists what is new or different.
  - `army/army.json`, `army/army.bin.gz`: 190 parts, 620176 vertices. The 187 old names in the same order (604113 vertices), and `pack_stageCrowd`, `pack_stageWave`, `pack_stageWood`.
  - `players/wear.json` and six `wear_<name>.bin.gz`.
  - `army/gestures.json`, `army/gestures.bin`: the 26 movements, 1547 frames. **There is no `motion.json` and `motion.bin` in it**, see below. One command, a second, nothing is computed:
    `node army/grow.mjs add <repository>/assets/built/characters/army army <new folder>`
- `tools/characters/army/grow.mjs` (new), `tools/characters/army/hooks/`.
## Needs from others
- **Players' file: `wear-players.patch` is not in the code of build 552917bc**, only as a file in `hooks/`. Without it nobody wears anything, also with the built files in place. It no longer applied; made again and tested. Also not in the code: `wear-stage-08` and then `stage-extras`. Missions 5 and 7 are done already.
- The live army pack is in none of the archives for cloud machines. `find assets/built/characters/army` in `tools/cloud/pack.sh` gives no file; if that folder is a link on the Mac, `find -H` or a `/` at the end would follow it (a guess, not seen).
## Different against the live pack
- The live pack is not on this machine, so I compared with the parts of the archive cloud-inputs-1224-0802. Packed here it has 604030 vertices, the live one 602459, so it is close to the live one and not the same.
- By script since 7a9e5163: `cloak_king`, `body_king`, `body_archivist`, `over_tabardHerald`.
- 134 parts have the same shape (under 0.2 mm). 41 more differ although their script is the same or older: cloth falls a little differently on Linux than on the Mac (`cloak` 1.1 cm on average, `helmet_hood` 0.5 cm, trunks and sleeves under 0.2 cm), hair in single strands. Built twice here, the result is the same to the last bit.
- 8 parts are from the archive and not built again: `horse_body`, `horse_mane`, `horse_tail`, `horse_tack`, the three `horse_barding_*` and `dog_body`. Their free source models are only on the Mac.
## Tested
- With the built files in place: `army.test.ts` 19 pass, `gestures.test.ts` 10, `wear.test.ts` 12. 0 fail, 0 skipped. **For the first two a stand-in for `motion.*` lay there**: the 231 clips our scripts make without captures, and the 26 new ones behind them. Please run both once more with the real grown files.
- `grow.mjs`: byte for byte what `extend.py gestures` writes, old frames untouched, and it refuses a double name, another skeleton file and the live folder as output. `gestures_check.py`: all within bounds.
- The pack read back: lengths, triangle numbers, bone numbers and weights of all 190 parts, 0 faults.
- `fit.py` on moving men, 22 pairs, old parts against new: what comes through grew by at most 0.9 points on average. What is no longer covered grew by up to 1.6 points (king's cloak 7.1 to 8.7 %). Worst pose: king's cloak 4.2 % (was 3.3), Herald's curtain 8.1 % (was 7.1), hood 6.4 % (was 6.6). The three stage costumes over mail: at most 1.1 % comes through.
- Garments: 336 fittings, none over the limits, with the players' new animator.
- With the three patches in: `hooked.ts` puts the right garment on the right player in missions 5, 7 and 8; `extras.test.ts` passes; `tsc` clean but for the errors below.
- `setup.sh --army --blender` on 552917bc: NOT READY. `tsc`: `tools/lab/arrow.ts` lines 94, 104, 224, 226, "Property 'dive' does not exist on type 'World'". Lab mission 1: "soldiers stacked, drive, two men in one place for 3 s (3583, -32, -317) 6:39". One of 752 tests in `tests/sim` fails: from 3 m/s he stumbles, from 7 he goes down for 1.2 s and is thrown along. None of it is in files of mine.
## Pictures, please
- Cloaks and hoods from behind at 5 m, beside the live ones: the folds lie differently.
- The four commanders; `?wear=` with `king`, `sergeant`, `tree`, `coats`, `brother`, `vest` (needs `wear-players.patch`).
- Mission 8 from the stalls: storm, wood, battle.
## Open
- `crest_horsehair` depends on what was built before it in the same Blender run (one shared dice in `kitlib.py`). Build `crest_plume crest_horsehair` in this order, as here, and it is the live one.
- When a player is down, long hems are below the ground by 15 to 45 cm in places.
- No picture has been seen of any of this.
