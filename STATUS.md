state: ready
step: mission 14 after the critique, first part: the talk at the bench, the opening, the printed guns. The three files of the author come next, as a list and a patch

## Take over
- `content/missions/14-office-hours/`: `bench.ts`, `life.ts`, `places.ts`, `way.ts`, `voice.ts` (new)
- `tests/missions/`: `screen-14.test.ts` (new), `office-bench.test.ts`, `way-14.test.ts`

This part stands alone, without any change to `index.ts`, `works.ts` or `lines.ts`.

## Tested
`office` 10, `office-bench` 13, `screen-14` 9, `way-14` 16, `life-14` 37: all pass. `tsc` clean except `tests/needs/speed/ways.ts`, which came with `build`.
