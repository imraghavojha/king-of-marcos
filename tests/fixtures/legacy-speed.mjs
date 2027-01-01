// Loaded before every test. It once ran old courses at a pace nobody has in the game; since 31 December 2026 none does, and only the queue is left. The name stays because every command has it.

// One batch of tests at a time on this Mac, across everybody (docs/ACCEPTANCE.md). tools/heavy.sh waits for a turn and says so to the run.
if (process.platform === 'darwin' && !process.env.KOM_TURN) {
  console.error('Start this through tools/heavy.sh: it waits for its turn, one batch at a time for everybody on this Mac.');
  process.exit(75);
}
