state: ready
step: The words of all sixteen missions. 1 of 4, the tool, is ready. 96 games are being played with it for part 2

## Take over
- `tools/lab/words.ts`: new. One mission: `node --experimental-strip-types --no-warnings tools/lab/words.ts 04`. All: see the head of the file.
- `critique/01.md` to `critique/04.md`: as before, the table of their changes is in 3397dd4.

## Tested
- `npx tsc --noEmit`: only the error that was there before (`tests/needs/speed/ways.ts`).

## Pictures, please
None.

## Needs from others
- **Mission 12, it breaks the game.** Whoever is struck down by the blind man while something louder covers his steps (the sleeper, the chest, the phones, the loudspeaker) or while he runs barefoot ends the program: `TypeError: Cannot read properties of undefined (reading 'self')`, `src/sim/combat.ts:72`. `hushed()` (`content/missions/12-quiet-floor/life.ts:280`) hands out copies of the players, `blind.ts:98` hurts the copy, and `g.s.players.indexOf(copy)` is -1. Found with `words.ts 12 --seed 1`. Cure: in `blind.ts:98` hurt `g.s.players.find((o) => o.id === p.id)!`.

## Open
Parts 2, 3 and 4.
