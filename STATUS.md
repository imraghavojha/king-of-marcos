state: ready
step: the tool is finished; it now plays all sixteen missions, seeds 1 to 3, alone and with four

Based on build c18095e (all my work on mission 16 is in it).

## Take over

- `tools/lab/arrow.ts`, new. `node --experimental-strip-types --no-warnings tools/lab/arrow.ts 05`, or `all`. What it does stands at its top.
- `tests/needs/arrow/arrow.test.ts`: its judge on games that never took place, so the right answer is known.

## Tested

- `node --test --experimental-strip-types --no-warnings tests/needs/arrow/arrow.test.ts`: 17 pass.

## Pictures, please

None needed for this.

## Needs from others

- `tools/lab/run.ts` (not mine to change): add `'arrow'` to the list `TOOLS`, then `npm run lab -- arrow 05` works as well. The file has the function it looks for.

## Open
