import { showMenu } from '../ui/menu.ts';

const params = new URLSearchParams(location.search);
// Anything that names a mission, a room or a test goes straight to the game. Otherwise this is someone arriving at the front door.
if (['mission', 'host', 'join', 'only', 'play'].some((key) => params.has(key))) void import('./game.ts').then((game) => game.run(params));
else if (params.has('lab')) void import('../lab/page.ts').then((lab) => lab.showLab(document.querySelector<HTMLElement>('#ui')!));
else showMenu(document.querySelector<HTMLElement>('#ui')!);
