# habits.ts and answers.ts from outside

Steps 2 and 3 of [docs/DIRECTOR.md](../../../docs/DIRECTOR.md), section 9. These names and signatures stay. All of it is wired.

## habits.ts

```ts
// HABITS, HabitId, cleanHabits() and habitsTold() are in src/shared/habits.ts, for the save and the server as well.
/** Once per tick, after the army has moved and while g.events still holds this tick. */
habitsTick(g: Game): void
/** What the army knows, 0 to 1, of the strongest in the crew, and whose habit it is. player is -1 if nobody's. */
habitOf(g: Game, id: HabitId): { share: number; player: number }
/** When somebody joins, with what his save holds. Anything but eight numbers from 0 to 100 is no memory. */
recall(g: Game, player: number, kept: readonly number[] | undefined): void
/** What he takes home: eight whole numbers, the two strongest at half strength, the others 0. */
keep(g: Game, player: number): number[]
/** Once, when the mission is over: the signal habits/<player id>/0.0.0.40.0.12.0.0 for each player. */
tell(g: Game): void
```

## answers.ts

```ts
/** Once per tick, straight after habitsTick() and before press(). */
answersTick(g: Game): void
/** The list from options(), changed if the next encounter carries an answer, otherwise the same list. */
answered(g: Game, from: Option[]): Option[]
/** Straight after muster() has put this sentence on the ground. Gives the men their orders. Never adds anybody. */
placed(g: Game, x: Sentence): void
/** Is he the one they follow? In place of the question whether he looks like an officer, when he falls. */
leads(g: Game, soldier: number, unit: UnitId | number): boolean
```

## Where

`index.ts` calls the ticks, `recall()` and `tell()`. `director.ts` calls `answered()` and `placed()`, and waits up to `WAIT` ticks for a place. `combat.ts` and `nerve.ts` ask `leads()` when somebody falls. `ctx.habit()` is in `runtime.ts`. How many fights it takes is `evidence` in `difficulty.ts`: a quarter of a habit each.

## Signals

`answer/<habit>/seen`, with the place, the first time one of the players sees it. `answer/<habit>/over` when they give it up. Habits as in `HABITS`.

## State

`g.s.habits` and `g.s.answers`, plain data made on first use. Checkpoints carry both, clients are never sent either.
