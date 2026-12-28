// The desktop launcher is offline-capable. Its HTTP connections can go idle while playing.
import { spawn, execFile } from 'node:child_process';
import { readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function inspect(command, args, options) {
  return new Promise(resolve => execFile(command, args, options, (err, stdout) =>
    resolve({ status: err ? err.code : 0, stdout, late: !!err?.killed })));
}

// On a busy machine a probe can run out of its 2.5 s. No answer is not a player: ask again with more
// time before anybody's film is thrown away. Still no answer, on a machine that is quite full: then only
// the window of the game itself counts, and no answer about that either is nobody.
async function ask(run, command, args) {
  let answer;
  for (const timeout of [2500, 8000, 15000]) {
    answer = await run(command, args, { encoding: 'utf8', timeout });
    if (!answer.late) break;
  }
  return answer;
}

// One answer for the whole machine. Until 28 December every job asked for itself every 1.5 s, and asked again before the last answer had come:
// with forty jobs that was a hundred programs started a second, and none of the forty got anywhere.
const SAID = '/tmp/king-of-marcos-owner.json', ASKS = `${SAID}.asks`, FRESH = 2500, LOST = 30_000;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const said = () => { try { const { at, is } = JSON.parse(readFileSync(SAID, 'utf8')); return Date.now() - at < FRESH ? is : null; } catch { return null; } };
let asking = null;
async function shared(knock) {
  for (const end = Date.now() + LOST; Date.now() < end; await wait(200)) {
    const known = said();
    if (known !== null) return known;
    try { writeFileSync(ASKS, String(process.pid), { flag: 'wx' }); } catch {
      try { if (Date.now() - statSync(ASKS).mtimeMs > LOST) rmSync(ASKS, { force: true }); } catch { /* somebody else has done it */ }
      continue;
    }
    try {
      const is = await probe(inspect, knock), own = `${SAID}.${process.pid}`;
      writeFileSync(own, JSON.stringify({ at: Date.now(), is })); renameSync(own, SAID);
      return is;
    } finally { rmSync(ASKS, { force: true }); }
  }
  return probe(inspect, knock);
}

export function playing(run = inspect, knock = 1200) {
  if (run !== inspect) return probe(run, knock);
  if (process.platform !== 'darwin') return Promise.resolve(false);
  return (asking ??= shared(knock).finally(() => { asking = null; }));
}
async function probe(run, knock) {
  const sockets = await ask(run, '/usr/sbin/lsof', ['-nP', '-iTCP:8080', '-sTCP:ESTABLISHED', '-t']);
  if (!sockets.late && sockets.status !== 0 && sockets.status !== 1) return true;
  if (sockets.stdout?.trim()) {
    // Other programs knock on the port for a moment to see what runs there. A game stays connected.
    await new Promise(resolve => setTimeout(resolve, knock));
    const still = await ask(run, '/usr/sbin/lsof', ['-nP', '-iTCP:8080', '-sTCP:ESTABLISHED', '-t']);
    if (still.status !== 1 || still.stdout?.trim()) return true;
  }
  const apps = await ask(run, '/bin/ps', ['-axww', '-o', 'command=']);
  return (!apps.late && apps.status !== 0) || (apps.stdout ?? '').split('\n').some(line =>
    line.startsWith('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome ') &&
    line.includes('--app=http://localhost:8080/') && !line.includes('--type='));
}

// Only signal the dedicated group created here. Preserve in-progress writes across a play session.
async function heavy(argv) {
  while (await playing()) await new Promise(resolve => setTimeout(resolve, 2000));
  // Node attaches the incoming IPC pipe to this guard. Give the actual lab worker
  // its own pipe and relay the pool's ready/job/result protocol in both directions.
  const ipc = typeof process.send === 'function';
  if (ipc && !process.connected) return;
  const stdio = ipc ? ['inherit', 'inherit', 'inherit', 'ipc'] : 'inherit';
  const job = spawn('nice', ['-n', '10', ...argv], { detached: true, stdio });
  if (ipc) {
    process.on('message', message => { if (job.connected) job.send(message); });
    job.on('message', message => { if (process.connected) process.send(message); });
    process.once('disconnect', () => { if (job.connected) job.disconnect(); });
    job.once('disconnect', () => { if (process.connected) process.disconnect(); });
  }
  const signal = sig => {
    if (!job.pid) return;
    try { process.kill(-job.pid, sig); } catch (err) { if (err.code !== 'ESRCH') throw err; }
  };
  let paused = false, busy = false;
  const watch = setInterval(async () => {
    if (busy) return;
    busy = true;
    const now = await playing().finally(() => { busy = false; });
    if (now === paused) return;
    paused = !paused;
    signal(paused ? 'SIGSTOP' : 'SIGCONT');
  }, 1500);
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => {
    clearInterval(watch);
    signal(sig);
    if (paused) signal('SIGCONT');
  });
  // A caller-initiated IPC disconnect can suppress 'close'. The worker exits either way.
  job.once('exit', code => { clearInterval(watch); process.exitCode = code ?? 130; });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await heavy(process.argv.slice(2));
}
