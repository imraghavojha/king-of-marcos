/** The name of a spoken line in the pack. tools/audio/voice/script.py makes the same one. */
export const slug = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
/** Words that belong to a place and not to a line of the story: a voice out of a ceiling, a number called over a square. script.py reads them here. */
export const spoken = (who: string, words: string) => `line.${who}.${slug(words)}`;
