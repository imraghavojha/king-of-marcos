// The desktop launcher is offline-capable. Its HTTP connections can go idle while playing.
import { spawn, execFile } from 'node:child_process';
import { pathToFileURL } from 'node:url';

function inspect(command, args, options) {
  return new Promise(resolve => execFile(command, args, options, (err, stdout) =>
    resolve({ status: err ? err.code : 0, stdout })));
}

export async function playing(run = inspect) {
  if (process.platform !== 'darwin' && run === inspect) return false;
  const options = { encoding: 'utf8', timeout: 2500 };
  const sockets = await run('/usr/sbin/lsof', ['-nP', '-iTCP:8080', '-sTCP:ESTABLISHED', '-t'], options);
  if (sockets.status !== 1 || sockets.stdout?.trim()) return true;
  const apps = await run('/bin/ps', ['-axww', '-o', 'command='], options);
  return apps.status !== 0 || apps.stdout.split('\n').some(line =>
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
  let paused = false;
  const watch = setInterval(async () => {
    if (await playing() === paused) return;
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
