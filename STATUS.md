state: handoff
step: done; every signal of the sixteen missions has a sound or a reason. Details and the list of missing voices: docs/handoff/signals.md

## Take over
All of them, in this order: tried on `cloud/next` f5a71067, no conflict, `signals` green at the end. `69fd8ec9`, `9d098a5c` and `352c5ded` also apply alone; `d22461c2` and `7fc3bab4` need the ones before them.
- `69fd8ec9` 09, 13: the stone in the shaft, the men on the stairs, the chest, the tower. Also the rows `cloud/sound` had left behind (3, 9, 11, 13, 15), and `~unit` as a place.
- `9d098a5c` 06, 07: the siege, the nose, the horn, the leaf; the door on the river, the raft, the hooks.
- `d22461c2` **01, 02, 03, 05, 10, 11, 12 and 15.** My mistake: the title names only four, and these should have been four or five commits. It was pushed before I saw it, and I do not force. If one of these missions has to stay out, take its block out of `src/client/audio/detail.ts`.
- `352c5ded` `ranks/shout`, `ranks/back`, and the voice script sees the lines of 09.
- `7fc3bab4` 03, 05, 07: three places put right.
- the last one: README, handoff, STATUS.

## Tested
On this branch merged with `cloud/next` f5a71067 (a trial, not pushed): `tsc` clean; `signals`, `calls`, `crowd`, `exact`, `music`, `picture`, `rooms`, `steps`, `under` all green, 4 tests skipped there because they need a sound pack.
On the branch itself with the stand-in pack: `signals` 22 of 23. The red one is `mech.doubleBarrel.dry is not packed`: the stand-in has no recordings of guns. With the real pack: **not tested**, it is not here.
`core.test.mjs` alone on a quiet machine: 12 of 12, a full mix costs 3.33 ms a frame, a lean one 1.62.
No game was played, and nobody has listened.

## Needs from others
- **Missions 01, 11, 12, 15**: `run/groans` (1.5 s), `bed/steps` (1.2 s), `fire/bell` (1.5 s) and `hall/cask/*` (1.3 s of creaking before 1.6 s of fall) come later than two seconds before it hurts. Only the mission can send them earlier.
- **Mission 16**: its signals are all answered; its row I did not touch. 8 of its lines have no voice, one of them by `owner`.
- **Voices**: 180 lines have none, 77 of them in 02 and 52 in 07. The cast rows for `harold` and `owner` in `tools/audio/voice/script.py` are proposals, to be heard first.

## Open
- Ears: see "For whoever can listen" in the handoff.
