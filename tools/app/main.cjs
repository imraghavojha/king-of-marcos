const { app, BrowserWindow, dialog, ipcMain, Menu, session, utilityProcess } = require('electron');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const mac = process.platform === 'darwin';
const test = app.commandLine.hasSwitch('kom-test-window') && app.commandLine.hasSwitch('mute-audio');
// The installed packs are already local. Chromium otherwise writes hundreds of MB of range responses again.
for (const flag of ['disable-http-cache', 'disable-background-networking', 'disable-component-update', 'disable-domain-reliability',
  'disable-background-timer-throttling', 'disable-renderer-backgrounding', 'force_high_performance_gpu']) app.commandLine.appendSwitch(flag);
// Chromium gives Linux no WebGPU of its own accord, and without it there is only the Low picture. It is asked for by this one switch.
// Its own Vulkan features stay off: they do not start with the usual OpenGL window, and WebGPU does not need them.
if (process.platform === 'linux') app.commandLine.appendSwitch('enable-unsafe-webgpu');
app.enableSandbox();
let window, child, stopping = false;
function fail(message) {
  if (stopping) return;
  if (test) console.error(message);
  else dialog.showErrorBox('King of Marcos', message);
  app.quit();
}

/** Full screen or a window, and where that window was. A file that cannot be read means full screen, as on the first day. */
const viewFile = () => join(app.getPath('userData'), 'window.json');
function view() {
  try {
    const { fullscreen, width, height } = JSON.parse(readFileSync(viewFile(), 'utf8'));
    const fits = (n, least, most) => Number.isInteger(n) && n >= least && n <= most;
    return { fullscreen: fullscreen !== false, width: fits(width, 640, 7680) ? width : 1280, height: fits(height, 360, 4320) ? height : 720 };
  } catch { return { fullscreen: true, width: 1280, height: 720 }; }
}
function rememberView(fullscreen) {
  const { width, height } = window.getNormalBounds();
  try { writeFileSync(viewFile(), JSON.stringify({ fullscreen, width, height })); } catch { /* A full disk must not stop the game. */ }
}

// On macOS native Spaces can reject a second full-screen transition after a relaunch.
// Simple full screen fills the current display without moving the game to a separate Space.
function full() { return window.isFullScreen() || (mac && window.isSimpleFullScreen()); }
function setFull(on) {
  if (on === full()) return;
  if (mac && (on || window.isSimpleFullScreen())) {
    window.setSimpleFullScreen(on);
    rememberView(full());
  } else window.setFullScreen(on);
}

function open(port) {
  const origin = 'http://127.0.0.1:' + port;
  const local = url => url.startsWith(origin + '/');
  const s = session.defaultSession;
  const allowed = new Set(['pointerLock', 'fullscreen', 'clipboard-sanitized-write', 'clipboard-read']);
  // Only in a copy for testing, see record.mjs.
  const recorder = existsSync(join(__dirname, 'record.cjs')) && require('./record.cjs');
  if (recorder) { for (const name of ['media', 'display-capture']) allowed.add(name); s.registerPreloadScript({ type: 'frame', filePath: join(__dirname, 'record-page.cjs') }); }
  s.setPermissionRequestHandler((_, name, answer) => answer(allowed.has(name)));
  s.setPermissionCheckHandler((_, name) => allowed.has(name));
  s.on('will-download', e => e.preventDefault());
  s.webRequest.onBeforeRequest(({ url }, answer) => answer({ cancel: !local(url) && !/^(ws:\/\/|blob:|data:)/.test(url) }));
  s.webRequest.onHeadersReceived(({ responseHeaders }, answer) => answer({ responseHeaders: {
    ...responseHeaders,
    'Content-Security-Policy': ["default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' ws: blob: data:; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'"],
  }}));
  Menu.setApplicationMenu(!mac ? null : Menu.buildFromTemplate([
    { label: 'King of Marcos', submenu: [{ role: 'about' }, { role: 'hide' }, { role: 'quit' }] },
    { label: 'Edit', submenu: [{ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'Window', submenu: [{ label: 'Toggle Full Screen', accelerator: 'Control+Command+F', click: () => setFull(!full()) }, { role: 'minimize' }, { role: 'close' }] },
  ]));
  const last = view();
  window = new BrowserWindow({
    width: test ? 960 : last.width, height: test ? 540 : last.height, minWidth: 640, minHeight: 360, show: false, fullscreen: !test && !mac && last.fullscreen,
    title: 'King of Marcos', icon: join(__dirname, 'icon.png'), backgroundColor: '#0b0c0e',
    webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false,
      nodeIntegrationInWorker: false, sandbox: true, webSecurity: true, devTools: false, spellcheck: false,
      webviewTag: false, navigateOnDragDrop: false, backgroundThrottling: false },
  });
  const page = window.webContents;
  if (app.commandLine.hasSwitch('mute-audio')) page.setAudioMuted(true);
  if (recorder) recorder.record(page, local, test);
  window.once('ready-to-show', () => {
    if (test) return window.showInactive();
    window.show();
    if (mac && last.fullscreen) setFull(true);
  });
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  for (const event of ['will-navigate', 'will-redirect']) page.on(event, (e, url) => {
    if (!local(e.url ?? url)) e.preventDefault();
  });
  page.on('before-input-event', (e, key) => {
    if (!mac && key.type === 'keyDown' && key.key === 'F11') {
      e.preventDefault();
      setFull(!full());
    }
  });
  ipcMain.handle('fullscreen', (e, on) => {
    if (e.sender !== page || !local(e.senderFrame.url)) return true;
    if (typeof on === 'boolean') setFull(on);
    return typeof on === 'boolean' && !mac ? on : full();
  });
  window.on('enter-full-screen', () => rememberView(true));
  window.on('leave-full-screen', () => rememberView(false));
  window.on('resized', () => { if (!full()) rememberView(false); });
  ipcMain.on('quit', e => { if (e.sender === page && local(e.senderFrame.url)) app.quit(); });
  page.on('render-process-gone', (_, { reason }) => { if (reason !== 'clean-exit') fail('The game window stopped. Please start the game again.'); });
  window.loadURL(origin + '/').catch(() => fail('Could not open the game menu.'));
}

app.on('window-all-closed', () => app.quit());
app.on('will-quit', e => {
  if (!child) return;
  e.preventDefault();
  if (stopping) return;
  stopping = true;
  session.defaultSession.flushStorageData();
  child.postMessage('stop');
  setTimeout(() => child?.kill(), 3000).unref();
});
if (!app.requestSingleInstanceLock()) app.exit(0);
else app.whenReady().then(() => {
  app.on('second-instance', () => { if (window?.isMinimized()) window.restore(); window?.focus(); });
  child = utilityProcess.fork(join(__dirname, 'rooms', 'rooms.mjs'), [], {
    serviceName: 'King of Marcos server', env: { ...process.env, KOM_PROFILE: app.getPath('userData'), GAME_PACKS: join(process.resourcesPath, 'game', 'packs') },
  });
  // A slow disk with a virus scanner reads the first start file by file. Under Wine on a busy Mac the server once needed more than 45 seconds.
  const timeout = setTimeout(() => fail('The local game server did not start.'), 120000);
  child.once('message', ({ port, error }) => {
    clearTimeout(timeout);
    if (!stopping) error ? fail(error) : open(port);
  });
  child.once('exit', () => {
    clearTimeout(timeout);
    child = null;
    if (stopping) app.quit();
    else fail('The local game server stopped. Please restart the game.');
  });
}).catch(e => { console.error(e); fail('The game could not start.'); });
