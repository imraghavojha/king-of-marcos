# habits.ts and answers.ts: what to wire

Steps 2 and 3 of [docs/DIRECTOR.md](../../../docs/DIRECTOR.md), section 9. These names and signatures stay. The same lines as patches, tried: [hooks/](hooks/README.md).

Nothing in `choice.ts` has to change, and in `difficulty.ts` only one field is added.

## habits.ts

```ts
export const HABITS = ['roof', 'blast', 'far', 'still', 'run', 'officer', 'wheels', 'indoors'] as const;
export type HabitId = (typeof HABITS)[number];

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

| File | Line |
|---|---|
| `index.ts` | `habitsTick(this); tell(this); answersTick(this);` before `press(this)`, and `recall(this, member.id, member.habits)` where a player joins |
| `director.ts`, `press()` | `const from = answered(g, options(g, all))` for the ordinary group and the second front. Not for specials, crowds or `demanded()` |
| `director.ts`, `deliver()` | `placed(g, x)` after `muster()` has said yes |
| `combat.ts`, `nerve.ts` | `leads()` where an officer's death frightens his men |
| `runtime.ts` | `habit: (id) => habitOf(g, id).share` for `ctx.habit()` |
| `mission.ts` | in `Pressure`: `answers?: boolean \| HabitId[]`, `learn?: boolean`. In `Mission`: `habits?: readonly number[]`, only for yards |
| `types.ts` | `SessionConfig.players[].habits?: readonly number[]` |
| `save.ts` | `habits: number[]` for each person, from the signal with his own id |

## Proposed for `Level` in difficulty.ts

```ts
/** Fights with evidence of a habit before they answer it. */
evidence: number;   // easy 4, regular 3, hard 2
```

One fight with evidence is a quarter of a habit, so `share >= evidence / 4`: 1, 0.75 and 0.5. Until the field is there, `answers.ts` takes these three numbers from the level by itself, and afterwards it takes the field.

## Signals

`answer/<habit>/seen`, with the place, the first time one of the players sees it. `answer/<habit>/over` when they give it up. Habits as in `HABITS`.

## State

`g.s.habits` and `g.s.answers`, plain data made on first use. Checkpoints carry both, clients are never sent either.
