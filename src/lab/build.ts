/** Why a recording and the game that is here do not belong together, or null if they do. A build is "code-city", see simBuild() in tools/lab/level.ts. */
export function otherGame(recorded: string, here: string): string | null {
  if (recorded === here) return null;
  const [code, city] = recorded.split('-'), [code_, city_] = here.split('-');
  const what = !city || !city_ ? 'It was recorded before the city was counted, so nobody can say what has changed.'
    : code === code_ ? 'The city has changed since (assets/built/city). It plays exactly only with the city it was made in.'
      : city === city_ ? 'The code of the game or its missions has changed since. The city is the same.' : 'The code of the game and the city have both changed since.';
  return `Recorded on build ${recorded}, this is ${here}. ${what}`;
}
