// What stands behind the ? of the game's address, for the parts that read it while they load. Has to be the first import.
const i = process.argv.indexOf('--params'), search = i > 0 ? process.argv[i + 1] : '';
if (/motion|body/.test(search)) (globalThis as unknown as { location: object }).location = { search: `?${search}`, href: `http://localhost/?${search}`, hostname: 'localhost', origin: 'http://localhost', pathname: '/' };
export {};
