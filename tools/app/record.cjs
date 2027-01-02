// Records the game and the player's voice into one video, in every mission begun from "Recording mode" in the menu. Only in a copy that tools/app/record.mjs has put it into, never in a release.
// The files lie in ~/Movies/King of Marcos, one for each mission.
const { app, ipcMain, session, systemPreferences } = require('electron');
const { createWriteStream, mkdirSync, statfsSync } = require('node:fs');
const { join } = require('node:path');

exports.record = (page, local, test) => {
  const folder = app.commandLine.getSwitchValue('kom-recordings') || join(app.getPath('videos'), 'King of Marcos');
  let file = null, parts = 0;
  const room = () => { const s = statfsSync(app.getPath('videos')); return s.bavail * s.bsize > 8e9; };
  const mine = e => e.sender === page && local(e.senderFrame.url);
  const close = () => { file?.end(); file = null; };
  // The game's own picture and sound, without the rest of the screen: macOS asks for nothing but the microphone.
  session.defaultSession.setDisplayMediaRequestHandler((_, answer) => answer({ video: page.mainFrame, audio: page.mainFrame, enableLocalEcho: true /* or he hears nothing while it records */ }));
  ipcMain.on('record-start', (e, ending) => {
    if (!mine(e)) return;
    close(); mkdirSync(folder, { recursive: true });
    const d = new Date(), two = n => String(n).padStart(2, '0');
    file = createWriteStream(join(folder, `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.${ending === 'mp4' ? 'mp4' : 'webm'}`));
    file.on('error', () => { file = null; page.send('record-failed', 'The recording could not be saved'); });
  });
  ipcMain.on('record-part', (e, part) => { if (!mine(e)) return; file?.write(Buffer.from(part)); if (++parts % 60 === 0 && !room()) page.send('record-failed', 'Recording stopped: the disk is nearly full'); });
  ipcMain.on('record-stop', e => { if (mine(e)) close(); });
  app.on('will-quit', close);
  // macOS asks once, when the mode is chosen for the first time. Without a yes it records the game alone.
  let asked;
  ipcMain.on('record-ask', e => { if (mine(e) && !test && process.platform === 'darwin') asked = systemPreferences.askForMediaAccess('microphone').catch(() => {}); });
  page.on('did-finish-load', async () => {
    close(); await asked;
    void page.executeJavaScript(`dispatchEvent(new Event('${room() ? 'kom-record' : 'kom-record-full'}'))`, true).catch(() => {});
  });
};
