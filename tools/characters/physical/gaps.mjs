// node --experimental-strip-types tools/characters/physical/gaps.mjs [men=36]   Do dying soldiers come apart?
const { gaps } = await import('./gaps.ts'); for (const over of [0.4, 1.2, 3]) console.log(over, JSON.stringify(await gaps(+(process.argv[2] ?? 36), over)));
process.stdout.write('', () => process.exit(0));
