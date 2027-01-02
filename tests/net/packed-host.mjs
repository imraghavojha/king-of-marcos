// The server of an extracted program as its own process, kept to this computer: what opens a game in the packed window listens on every network, and the firewall of a Mac then asks whoever sits there.
//   node tests/net/packed-host.mjs <Contents/Resources> <profile folder>        Prints its port. Used by new-player.mjs --packed.
import { EventEmitter } from 'node:events';
import { syncBuiltinESMExports } from 'node:module';
import { Server } from 'node:net';
import os from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [resources, profile] = process.argv.slice(2).map((p) => resolve(p));
process.env.KOM_PROFILE = profile; process.env.GAME_PACKS = join(resources, 'game/packs');
os.networkInterfaces = () => ({}); syncBuiltinESMExports();
const listen = Server.prototype.listen; Server.prototype.listen = function (...args) { if (args[1] === '0.0.0.0') args[1] = '127.0.0.1'; return listen.apply(this, args); };
const bridge = process.parentPort = new EventEmitter(); bridge.postMessage = (m) => console.log(JSON.stringify(m));
process.on('SIGTERM', () => bridge.emit('message', { data: 'stop' }));
await import(pathToFileURL(join(resources, 'app/rooms/rooms.mjs')));
