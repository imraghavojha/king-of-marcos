const { ipcRenderer } = require('electron');
let recorder = null, tracks = [], sound = null, busy = false, sign = null;

function show(text, color) {
  sign?.remove(); sign = null;
  if (!text) return;
  sign = document.createElement('div');
  sign.style.cssText = `position:fixed;top:18px;left:50%;transform:translateX(-50%);font:600 15px system-ui;color:${color};text-shadow:0 0 4px #000,0 0 2px #000;pointer-events:none;z-index:99999`;
  sign.textContent = text; document.documentElement.append(sign);
}
function release() { for (const t of tracks) t.stop(); tracks = []; void sound?.close(); sound = null; recorder = null; }

async function start() {
  const game = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: { max: 1280 }, height: { max: 832 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false } });
  tracks.push(...game.getTracks());
  const inputs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
  // The Mac's own microphone: wireless headphones fall back to telephone sound as soon as theirs is opened.
  const own = inputs.find(d => /MacBook|Built-in/i.test(d.label));
  const voice = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(own && { deviceId: own.deviceId }) } }).catch(() => null);
  if (voice) tracks.push(...voice.getTracks());
  sound = new AudioContext();
  const both = sound.createMediaStreamDestination(), quiet = sound.createGain();
  quiet.gain.value = 0.3; quiet.connect(both);
  if (game.getAudioTracks().length) sound.createMediaStreamSource(new MediaStream(game.getAudioTracks())).connect(quiet);
  if (voice) sound.createMediaStreamSource(voice).connect(both);
  const type = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4', 'video/webm;codecs=h264,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  recorder = new MediaRecorder(new MediaStream([...game.getVideoTracks(), ...both.stream.getAudioTracks()]), { mimeType: type, videoBitsPerSecond: 4e6, videoKeyFrameIntervalDuration: 1000, audioBitsPerSecond: 128e3 });
  let line = Promise.resolve();
  recorder.ondataavailable = e => { line = line.then(async () => ipcRenderer.send('record-part', new Uint8Array(await e.data.arrayBuffer()))); };
  recorder.onstop = () => { void line.then(() => { ipcRenderer.send('record-stop'); release(); }); };
  ipcRenderer.send('record-start', type.includes('mp4') ? 'mp4' : 'webm');
  recorder.start(1000);
  // Only a dot, as long as it runs. Words when something is missing.
  show(voice ? '●' : '● no microphone', '#ff4b3e');
}
const MODE = 'kom-recording-mode', wanted = () => sessionStorage.getItem(MODE) === '1' && new URLSearchParams(location.search).has('mission');
// The line in the first menu, below "Play alone". It leads to the same list of missions; what is begun from there is recorded until he is back in the first menu.
function offer() {
  const alone = [...document.querySelectorAll('#ui .menu > .pick')].find(b => b.textContent === 'Play alone');
  if (!alone || alone.parentElement.querySelector('.record-mode')) return;
  sessionStorage.removeItem(MODE); show('');
  const line = alone.cloneNode(true); line.classList.add('record-mode'); line.textContent = 'Recording mode'; line.removeAttribute('data-back');
  line.onclick = () => { sessionStorage.setItem(MODE, '1'); ipcRenderer.send('record-ask'); show('● Recording mode', '#ff4b3e'); alone.click(); };
  alone.after(line);
}
addEventListener('DOMContentLoaded', () => { if (!location.search) { new MutationObserver(offer).observe(document.querySelector('#ui'), { childList: true, subtree: true }); offer(); } });
addEventListener('kom-record-full', () => { if (wanted()) show('Not recording: the disk is nearly full', '#ff4b3e'); });
addEventListener('kom-record', async () => {
  if (recorder || busy || !wanted()) return;
  busy = true;
  try { await start(); } catch (e) { release(); show('Not recording: ' + e.message, '#ff4b3e'); }
  busy = false;
});
ipcRenderer.on('record-failed', (_, why) => { recorder?.stop(); show(why, '#ff4b3e'); });
