// Draws the decal atlas (plates, badges, gauges, stickers, signs) from atlas.json in headless Chrome.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const here = new URL('.', import.meta.url), out = new URL('../../../assets/built/vehicles/', here);
const D = JSON.parse(await readFile(new URL('atlas.json', here)));
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
const page = await b.newPage();
const url = await page.evaluate((D) => {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'); let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const fit = (t, x, y, w, font, size, sx = 1) => { g.font = font.replace('$', size); const m = g.measureText(t).width * sx; const k = Math.min(1, w / m); g.save(); g.translate(x, y); g.scale(k * sx, 1); g.fillText(t, 0, 0); g.restore(); };
  const star = (x, y, r, rot = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, q = i % 2 ? r * 0.4 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  const box = (x, y, w, h, r, f) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); };
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // Texas plates with invented numbers
  const L = 'BCDFGHJKLMNPRSTVWXYZ', l = () => L[(R() * L.length) | 0], n = () => (R() * 10) | 0;
  for (let i = 0; i < 16; i++) {
    const x = (i % 8) * 256, y = (i >> 3) * 128, old = i % 4 === 3;
    box(x, y, 256, 128, 0, '#e9e8e2'); g.strokeStyle = '#1b1c1f'; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, 246, 118);
    g.fillStyle = old ? '#26458c' : '#17181b'; fit('TEXAS', x + 128, y + 22, 110, 'bold $px "Helvetica Neue", Arial', 24, 1.25);
    const t = `${l()}${l()}${l()} ${n()}${n()}${n()}${n()}`; fit(t, x + 128, y + 75, 236, 'bold $px "DIN Condensed", "Arial Narrow", Arial', 68, 1.12);
    g.fillStyle = '#17181b'; star(x + 122, y + 66, 5); g.font = '11px Arial'; g.fillText(old ? 'The Lone Star Stote' : 'The Lone Star Stote', x + 128, y + 111); star(x + 24, y + 22, 9);
    g.fillStyle = '#b5b1a6'; for (const bx of [44, 212]) for (const by of [14, 114]) { g.beginPath(); g.arc(x + bx, y + by, 4, 0, 7); g.fill(); }
  }
  const F = { serif: 'bold $px Georgia', wide: 'bold $px "Helvetica Neue", Arial', script: 'italic bold $px "Snell Roundhand", "Brush Script MT", Georgia', block: '900 $px "Arial Black", Arial' };
  D.badges.forEach(([t, f], i) => { const x = (i % 8) * 256, y = 256 + (i >> 3) * 128; g.lineJoin = 'round'; g.save(); g.beginPath(); g.rect(x, y, 256, 128); g.clip(); g.fillStyle = '#d9dadc'; fit(t, x + 128, y + 64, 232, F[f], f === 'script' ? 80 : 58, f === 'wide' ? 1.25 : 1); g.restore(); });
  // gauges: old truck, sedan, SUV, bus
  for (let i = 0; i < 4; i++) {
    const x = i * 512, y = 768; box(x, y, 512, 180, 0, '#0c0d0e'); const dials = i === 0 ? [[86, 76, 80], [256, 76, 80], [385, 44, 0], [470, 40, 0]] : [[178, 72, 90], [334, 72, 8], [50, 44, 0], [462, 44, 0]];
    for (const [dx, r, max] of dials) {
      const cx = x + dx, cy = y + 92, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2; g.strokeStyle = '#3a3b3d'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.stroke();
      const k = max || 4; const steps = max > 20 ? max / 10 : k; g.strokeStyle = g.fillStyle = i === 3 ? '#e6e2d2' : '#dcd9cc';
      for (let j = 0; j <= steps * 2; j++) { const a = a0 + (a1 - a0) * j / steps / 2, m = j % 2 ? 0.92 : 0.84; g.lineWidth = j % 2 ? 1.5 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * r * m, cy + Math.sin(a) * r * m); g.stroke(); if (max && !(j % 2)) { g.font = `${r * 0.2}px Arial`; g.fillText(max > 20 ? j * 5 : j / 2, cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66); } }
      const a = a0 + (a1 - a0) * (max ? 0.004 : 0.55); g.strokeStyle = '#d8431c'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86); g.stroke(); box(cx - 7, cy - 7, 14, 14, 7, '#1c1d1e');
      if (max > 20) { box(cx - 34, cy + r * 0.38, 68, 16, 2, '#1b1b1b'); g.fillStyle = '#e8e4d6'; g.font = '13px Menlo, monospace'; g.fillText(['187 442', '213 906', '168 370', '402 118'][i], cx, cy + r * 0.38 + 9); g.font = '10px Arial'; g.fillText('MPH', cx, cy - r * 0.36); }
    }
  }
  box(0, 960, 256, 80, 0, '#111214'); box(40, 976, 176, 34, 3, '#06120d'); g.fillStyle = '#4fd08c'; g.font = '26px Menlo, monospace'; g.fillText('89.9', 128, 994); for (let i = 0; i < 6; i++) box(42 + i * 30, 1018, 24, 12, 2, '#2b2d30');
  // stickers
  const S = {
    BOBKAT: (x, y) => { box(x, y, 256, 160, 0, '#501214'); g.fillStyle = '#ac9155'; fit('TXSTOTE', x + 128, y + 60, 220, '900 $px "Arial Black"', 54); g.fillStyle = '#eee'; fit('BOBKATS', x + 128, y + 116, 220, 'bold $px Arial', 36); },
    OVAL: (x, y) => { box(x, y, 256, 160, 0, '#e8e8e4'); g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.ellipse(x + 128, y + 80, 112, 66, 0, 0, 7); g.stroke(); fit('SMTX', x + 128, y + 84, 190, 'bold $px Arial', 72); },
    MESS: (x, y) => { box(x, y, 256, 160, 0, '#1d3f77'); box(x, y + 80, 256, 80, 0, '#b4242c'); g.fillStyle = '#fff'; fit("DON'T MESS", x + 128, y + 44, 236, 'bold $px "Arial Narrow", Arial', 50); fit('WITH TEXOS', x + 128, y + 122, 236, 'bold $px "Arial Narrow", Arial', 50); },
    PERMIT: (x, y) => { box(x, y, 256, 160, 0, '#2d6a3e'); g.fillStyle = '#fff'; fit('PERIMETER', x + 128, y + 42, 220, 'bold $px Arial', 38); fit('P-4471', x + 128, y + 102, 220, 'bold $px Menlo', 58); },
    HONK: (x, y) => { box(x, y, 256, 160, 0, '#e4c22a'); g.fillStyle = '#111'; fit('HONK IF', x + 128, y + 48, 230, '900 $px "Arial Black"', 48); fit('PARTS FALL OFF', x + 128, y + 112, 236, '900 $px "Arial Black"', 40); },
    RIVER: (x, y) => { box(x, y, 256, 160, 0, '#d9e6e4'); g.strokeStyle = '#1f7f88'; g.lineWidth = 12; for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i <= 256; i += 8) g.lineTo(x + i, y + 96 + k * 20 + Math.sin(i / 20 + k) * 8); g.stroke(); } g.fillStyle = '#173f46'; fit('SPRING FED', x + 128, y + 46, 230, 'bold $px Georgia', 44); },
    DAD: (x, y) => { box(x, y, 256, 160, 0, '#501214'); g.fillStyle = '#fff'; fit('PROUD DAD', x + 128, y + 54, 230, 'bold $px Georgia', 42); g.fillStyle = '#ac9155'; fit('CLASS OF 2027', x + 128, y + 110, 220, 'bold $px Georgia', 32); },
    BAND: (x, y) => { box(x, y, 256, 160, 0, '#141414'); g.fillStyle = '#e05a2a'; fit('DUSTY MESQUITE', x + 128, y + 60, 236, 'bold $px "Marker Felt", Georgia', 44); g.fillStyle = '#ddd'; fit('live at the Cheathom', x + 128, y + 118, 220, 'italic $px Georgia', 24); },
    STAR: (x, y) => { box(x, y, 256, 160, 0, '#eceae4'); g.fillStyle = '#1d3f77'; star(x + 128, y + 84, 70); },
    FLAG: (x, y) => { box(x, y, 256, 80, 0, '#eceae4'); box(x, y + 80, 256, 80, 0, '#a8242c'); box(x, y, 92, 160, 0, '#1b3568'); g.fillStyle = '#eceae4'; star(x + 46, y + 82, 32); },
    TACO: (x, y) => { box(x, y, 256, 160, 0, '#f2d9a0'); g.fillStyle = '#b5371f'; fit('BREAKFAST TACOS', x + 128, y + 50, 236, '900 $px "Arial Black"', 40); fit('ARE A RIGHT', x + 128, y + 110, 220, '900 $px "Arial Black"', 40); },
    TUBE: (x, y) => { box(x, y, 256, 160, 0, '#3f94b8'); g.strokeStyle = '#f4d44a'; g.lineWidth = 22; g.beginPath(); g.arc(x + 74, y + 80, 40, 0, 7); g.stroke(); g.fillStyle = '#fff'; fit('FLOAT', x + 186, y + 60, 120, '900 $px "Arial Black"', 40); fit('IT', x + 186, y + 106, 120, '900 $px "Arial Black"', 40); },
    RADIO: (x, y) => { box(x, y, 256, 160, 0, '#22252a'); g.fillStyle = '#f0f0ea'; fit('KTSV 89.9', x + 128, y + 66, 230, '900 $px "Arial Black"', 50); g.fillStyle = '#d9452b'; fit('THE OTHER SIDE OF RADIO', x + 128, y + 120, 226, 'bold $px Arial', 24); },
    VOTE: (x, y) => { box(x, y, 256, 160, 0, '#e8e8e4'); g.fillStyle = '#1d3f77'; fit('VOTE', x + 128, y + 84, 220, '900 $px "Arial Black"', 88); },
    BABY: (x, y) => { box(x, y, 256, 160, 0, '#f2cf1e'); g.fillStyle = '#111'; fit('BABY', x + 128, y + 54, 200, 'bold $px Arial', 52); fit('ON BOARD', x + 128, y + 112, 220, 'bold $px Arial', 44); },
    FLEET: (x, y) => { box(x, y, 256, 160, 0, '#e8e8e4'); g.fillStyle = '#111'; fit('UNIT 27', x + 128, y + 84, 220, 'bold $px Arial', 60); },
  };
  D.stickers.forEach(([t], i) => { g.save(); g.beginPath(); const x = (i % 8) * 256, y = 1152 + (i >> 3) * 160; g.rect(x, y, 256, 160); g.clip(); S[t](x, y); g.restore(); });
  const G = {
    BUS_SIDE: (x, y) => { g.fillStyle = '#501214'; fit('BOBKAT SHUTTLE', x + 512, y + 66, 1000, '900 $px "Arial Black"', 100); },
    BUS_DEST: (x, y) => { box(x, y, 1024, 128, 0, '#080706'); const t = document.createElement('canvas'); t.width = 128; t.height = 16; const h = t.getContext('2d', { willReadFrequently: true }); h.font = 'bold 14px Arial'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillStyle = '#fff'; h.fillText('21 AQUARENA', 64, 9); const d = h.getImageData(0, 0, 128, 16).data; for (let j = 0; j < 16; j++) for (let i = 0; i < 128; i++) { g.fillStyle = d[(j * 128 + i) * 4 + 3] > 110 ? '#ffb02a' : '#1a1206'; g.beginPath(); g.arc(x + i * 8 + 4, y + j * 8 + 4, 3, 0, 7); g.fill(); } },
    BOAT: (x, y) => { g.fillStyle = '#12486b'; fit('Glass Bottom Boats', x + 512, y + 66, 980, 'italic bold $px Georgia', 100); },
    CART: (x, y) => { g.fillStyle = '#501214'; fit('CAMPUS FACILITIES  14', x + 512, y + 66, 980, 'bold $px Arial', 84); },
    BUS_NUM: (x, y) => { g.fillStyle = '#16171a'; fit('4417', x + 200, y + 66, 380, 'bold $px Arial', 110); fit('EMERGENCY EXIT', x + 716, y + 66, 560, 'bold $px Arial', 60); },
    SCHOOL: (x, y) => { g.fillStyle = '#eee'; fit('PLEASE REMAIN SEATED', x + 512, y + 66, 980, 'bold $px Arial', 70); },
    TAXI: (x, y) => { g.fillStyle = '#eee'; fit('RIVER CITY CAB  512-555-0142', x + 512, y + 66, 980, 'bold $px Arial', 70); },
    TOW: (x, y) => { g.fillStyle = '#eee'; fit("MARCO'S PLUMBING  512-555-0186", x + 512, y + 66, 980, 'bold $px Arial', 70); },
  };
  D.signs.forEach(([t], i) => G[t]((i % 2) * 1024, 1536 + (i >> 1) * 128));
  return c.toDataURL('image/png');
}, D);
await b.close();
await writeFile(new URL('decals.png', out), Buffer.from(url.split(',')[1], 'base64'));
