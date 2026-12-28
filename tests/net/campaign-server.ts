// The real server, for campaign-browser.mjs. The one mission named here is over as soon as the file `end-now` is there.
import { startServer } from '../../server/main.ts';
const server = await startServer({ port: Number(process.env.PORT), host: '127.0.0.1', sim: new URL('./campaign-sim.ts', import.meta.url).href });
console.log(`On ${server.port}`);
