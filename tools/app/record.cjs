// Records the game and the player's voice into one video while he plays. Only in a copy that tools/app/record.mjs has put it into, never in a release.
// N starts and stops. The files lie in ~/Movies/King of Marcos.
const { app, ipcMain, session, systemPreferences } = require('electron');
const { createWriteStream, mkdirSync } = require('node:fs');
const { join } = require('node:path');

exports.record = (page, local, test) => {
  const folder = app.commandLine.getSwitchValue('kom-recordings') || join(app.getPath('videos'), 'King of Marcos');
  let file = null, on = false;
  const mine = e => e.sender === page && local(e.senderFrame.url);
  const close = () => { file?.end(); file = null; };
  // The game's own picture and sound, without the rest of the screen: macOS asks for nothing but the microphone.
  session.defaultSession.setDisplayMediaRequestHandler((_, answer) => answer({ video: page.mainFrame, audio: page.mainFrame }));
  ipcMain.on('record-start', (e, ending) => {
    if (!mine(e)) return;
    close(); mkdirSync(folder, { recursive: true }); on = true;
    const d = new Date(), two = n => String(n).padStart(2, '0');
    file = createWriteStream(join(folder, `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.${ending === 'mp4' ? 'mp4' : 'webm'}`));
    file.on('error', () => { file = null; page.send('record-failed'); });
  });
  ipcMain.on('record-part', (e, part) => { if (mine(e)) file?.write(Buffer.from(part)); });
  ipcMain.on('record-stop', e => { if (mine(e)) { on = false; close(); } });
  // A new mission loads the page again. The recording goes on in a new file.
  page.on('did-finish-load', () => { if (on) { close(); void page.executeJavaScript("dispatchEvent(new Event('kom-record'))", true).catch(() => {}); } });
  app.on('will-quit', close);
  if (!test && process.platform === 'darwin') void systemPreferences.askForMediaAccess('microphone');
};
