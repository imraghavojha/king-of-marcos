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
  const job = spawn('nice', ['-n', '10', ...argv], { detached: true, stdio: 'inherit' });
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
  job.once('close', code => { clearInterval(watch); process.exitCode = code ?? 130; });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await heavy(process.argv.slice(2));
}
