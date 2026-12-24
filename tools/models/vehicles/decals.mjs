// Draws the decal atlas (plates, badges, gauges, stickers, signs) from atlas.json in headless Chrome.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const here = new URL('.', import.meta.url), out = new URL('../../../assets/built/vehicles/', here);
const D = JSON.parse(await readFile(new URL('atlas.json', here)));
const args = ['--mute-audio'], b = await chromium.launch({ channel: 'chrome', headless: true, args }).catch(() => chromium.launch({ headless: true, args })); // a cloud machine has Chromium only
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
    BOBCAD: (x, y) => { box(x, y, 256, 160, 0, '#501214'); g.fillStyle = '#ac9155'; fit('TXSL', x + 128, y + 60, 220, '900 $px "Arial Black"', 54); g.fillStyle = '#eee'; fit('BOBCADS', x + 128, y + 116, 220, 'bold $px Arial', 36); },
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
    BUS_SIDE: (x, y) => { g.fillStyle = '#501214'; fit('BOBCAD SHUTTLE', x + 512, y + 66, 1000, '900 $px "Arial Black"', 100); },
    BUS_DEST: (x, y) => { box(x, y, 1024, 128, 0, '#080706'); const t = document.createElement('canvas'); t.width = 128; t.height = 16; const h = t.getContext('2d', { willReadFrequently: true }); h.font = 'bold 14px Arial'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillStyle = '#fff'; h.fillText('21 AQUARENA', 64, 9); const d = h.getImageData(0, 0, 128, 16).data; for (let j = 0; j < 16; j++) for (let i = 0; i < 128; i++) { g.fillStyle = d[(j * 128 + i) * 4 + 3] > 110 ? '#ffb02a' : '#1a1206'; g.beginPath(); g.arc(x + i * 8 + 4, y + j * 8 + 4, 3, 0, 7); g.fill(); } },
    BOAT: (x, y) => { g.fillStyle = '#12486b'; fit('Glass Bottom Boats', x + 512, y + 66, 980, 'italic bold $px Georgia', 100); },
    CART: (x, y) => { g.fillStyle = '#501214'; fit('CAMPUS FACILITIES  14', x + 512, y + 66, 980, 'bold $px Arial', 84); },
    BUS_NUM: (x, y) => { g.fillStyle = '#16171a'; fit('4417', x + 200, y + 66, 380, 'bold $px Arial', 110); fit('EMERGENCY EXIT', x + 716, y + 66, 560, 'bold $px Arial', 60); },
    SCHOOL: (x, y) => { g.fillStyle = '#eee'; fit('PLEASE REMAIN SEATED', x + 512, y + 66, 980, 'bold $px Arial', 70); },
    TAXI: (x, y) => { g.fillStyle = '#eee'; fit('RIVER CITY CAB  512-555-0142', x + 512, y + 66, 980, 'bold $px Arial', 70); },
    TOW: (x, y) => { g.fillStyle = '#eee'; fit("MARCO'S PLUMBING  512-555-0186", x + 512, y + 66, 980, 'bold $px Arial', 70); },
  };
  D.signs.forEach(([t], i) => G[t]((i % 2) * 1024, 1536 + (i >> 1) * 128));
  // ---- wear: mud, scrapes, rust, litter. The shader cuts everything below 45% alpha, so edges are ragged, never soft.
  let z = 77; const Q = () => (z = (z * 48271) % 2147483647) / 2147483647, span = (a, b) => a + (b - a) * Q(), tone = (list) => list[(Q() * list.length) | 0];
  const blob = (x, y, r, wild = 0.35, sx = 1) => { const n = 9 + ((Q() * 5) | 0), k = Q() * 7; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r * (1 + Math.sin(a * 3 + k) * wild * 0.5 + Math.sin(a * 7 + k * 2) * wild * 0.35 + (i % n ? (Q() - 0.5) * wild : 0)); g.lineTo(x + Math.cos(a) * q * sx, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  const line = (x0, y0, x1, y1, w, sag = 0) => { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + sag, (y0 + y1) / 2 + sag, x1, y1); g.stroke(); };
  const MUDS = ['#7d6751', '#6c5743', '#8b7660', '#594836', '#746049'], RUSTS = ['#6b3216', '#7f421d', '#4a2412', '#8f5527', '#3a1d10'], PRIMER = '#8a8782', METAL = '#a9a9a8';
  const W = {
    // Thrown off a tyre: the wheel is at the top edge, drops fly down and thin out.
    MUD: (x, y, w, h) => { for (let i = 0; i < 60; i++) { g.fillStyle = tone(MUDS); blob(x + Q() * w, y + Q() ** 2 * h * 0.34, span(4, 15), 0.7, span(0.7, 1.4)); } for (let i = 0; i < 1900; i++) { const t = Q() ** 1.9, px = x + Q() * w, py = y + t * h, r = Q() ** 2 * 5 * (1.1 - t * 0.7) + 0.7; g.fillStyle = tone(MUDS); g.beginPath(); g.ellipse(px, py, r, r * span(0.8, 1.9), 0, 0, 7); g.fill(); } },
    // A car park wall taken too tightly.
    SCRAPE: (x, y, w, h) => { for (let i = 0; i < 120; i++) { const py = y + h * (0.5 + (Q() + Q() - 1) * 0.44), a = x + 4 + Q() ** 1.5 * w * 0.7, e = Math.min(x + w - 4, a + span(0.05, 0.5) * w); g.strokeStyle = tone(['#a3a09c', '#867a75', '#6e5751', '#867a75', '#4a2a22', '#8b817b']); line(a, py, e, py + span(-4, 4), i % 7 ? span(0.7, 1.9) : span(2, 4.5), span(-3, 3)); } for (let i = 0; i < 22; i++) { g.strokeStyle = tone(RUSTS); const py = y + h * span(0.25, 0.75), a = x + w * span(0.1, 0.7); line(a, py, a + span(8, 50), py + span(-2, 2), span(1.2, 3.4)); } },
    // The same on black plastic: whitened, never shiny.
    RUB: (x, y, w, h) => { for (let i = 0; i < 100; i++) { const px = x + 8 + (Q() + Q()) / 2 * (w - 60), py = y + 10 + (Q() + Q() + Q()) / 3 * (h - 20), l = span(6, 60), t = span(-0.3, 0.3); g.strokeStyle = tone(['#5e5a54', '#6b675f', '#504d48', '#77726a']); line(px, py, Math.min(x + w - 3, px + l), py + l * t, span(0.8, 1.8), span(-4, 4)); } },
    KEY: (x, y, w, h) => { g.strokeStyle = METAL; line(x + 4, y + h * 0.35, x + w - 6, y + h * 0.6, 2.2, -7); g.strokeStyle = PRIMER; line(x + w * 0.2, y + h * 0.42, x + w * 0.9, y + h * 0.66, 1.4, -4); g.strokeStyle = tone(RUSTS); line(x + w * 0.45, y + h * 0.36, x + w * 0.62, y + h * 0.44, 2.4); },
    CHIPS: (x, y, w, h) => { for (let i = 0; i < 90; i++) { const px = x + 5 + Q() * (w - 10), py = y + 5 + Q() ** 0.6 * (h - 10), r = span(0.8, 3.4); g.fillStyle = PRIMER; blob(px, py, r, 0.5); if (r > 2) { g.fillStyle = tone(RUSTS); blob(px, py, r * 0.6, 0.5); } } },
    SPLAT: (x, y, w, h) => { g.fillStyle = tone(MUDS); blob(x + w * 0.45, y + h * 0.5, 24, 0.7, 1.4); for (let i = 0; i < 90; i++) { const a = Q() * 6.28, r = span(14, 60); g.fillStyle = tone(MUDS); blob(x + w * 0.45 + Math.cos(a) * r * 1.4, y + h * 0.5 + Math.sin(a) * r * 0.9, span(0.8, 4.6) * (1.2 - r / 80), 0.5); } },
    // Paint lifted by what grows under it: primer at the rim, scale in the middle, a run of brown water below.
    BLISTER: (x, y, w, h) => { const spots = Array.from({ length: 9 }, () => [x + w * span(0.2, 0.8), y + h * span(0.15, 0.6), span(8, 24)]); g.fillStyle = '#5d4a42'; for (const [a, b, r] of spots) blob(a, b, r + 2, 0.45, 1.2); for (const [a, b, r] of spots) { g.fillStyle = '#7f421d'; blob(a, b, r, 0.5, 1.2); g.fillStyle = '#4a2412'; blob(a + 1, b + 1, r * 0.62, 0.6, 1.2); } for (let i = 0; i < 90; i++) { g.fillStyle = tone(RUSTS); blob(x + w * span(0.12, 0.88), y + h * span(0.08, 0.72), span(0.8, 3), 0.5); } g.strokeStyle = '#6b3a20'; for (const [a, b, r] of spots) if (r > 13) line(a, b + r * 0.5, a + span(-2, 2), Math.min(y + h - 4, b + span(40, 95)), span(1.2, 2.8)); },
    // Clear coat gone in sheets: a chalky map with bays.
    PEEL: (x, y, w, h) => { g.fillStyle = '#95655e'; for (let i = 0; i < 26; i++) blob(x + w * (0.5 + (Q() + Q() - 1) * 0.36), y + h * (0.5 + (Q() + Q() - 1) * 0.34), span(6, 20), 0.8, 1.3); g.fillStyle = '#a3766f'; for (let i = 0; i < 130; i++) blob(x + w * (0.5 + (Q() + Q() - 1) * 0.4), y + h * (0.5 + (Q() + Q() - 1) * 0.4), span(1, 6), 0.9); g.fillStyle = PRIMER; for (let i = 0; i < 16; i++) blob(x + w * span(0.3, 0.7), y + h * span(0.3, 0.7), span(2, 6), 0.7); },
    PAPER: (x, y, w, h) => { box(x, y, w, h, 0, '#e6e1d3'); g.fillStyle = '#33322f'; fit('RIVER ROAD', x + w / 2, y + 16, w - 16, 'bold $px Arial', 13); fit('AUTO PARTS', x + w / 2, y + 30, w - 16, 'bold $px Arial', 13); for (let i = 0; i < 12; i++) { box(x + 8, y + 46 + i * 10, span(26, 52), 3, 0, '#77746c'); box(x + w - 24, y + 46 + i * 10, 16, 3, 0, '#77746c'); } g.fillStyle = 'rgba(120,84,40,.5)'; g.beginPath(); g.arc(x + 58, y + 128, 24, 0, 7); g.arc(x + 58, y + 128, 21, 0, 7, true); g.fill(); },
    MAP: (x, y, w, h) => { box(x, y, w, h, 0, '#dcd8bd'); box(x + 50, y, 46, 50, 0, '#c4d2a8'); g.strokeStyle = '#6f9bb0'; line(x + 6, y + h, x + w, y + 14, 5, 12); g.strokeStyle = '#c9803a'; line(x, y + 20, x + w, y + 76, 3, -6); g.strokeStyle = '#8d897b'; for (let i = 0; i < 9; i++) line(x + Q() * w, y, x + Q() * w, y + h, 1); g.strokeStyle = '#b0261c'; g.lineWidth = 2.5; g.beginPath(); g.arc(x + 60, y + 58, 11, 0, 7); g.stroke(); g.strokeStyle = 'rgba(90,85,70,.7)'; line(x + w / 2, y, x + w / 2, y + h, 1); line(x, y + h / 2, x + w, y + h / 2, 1); },
    PHOTO: (x, y, w, h) => { box(x, y, w, h, 0, '#efece4'); box(x + 4, y + 4, w - 8, h - 12, 0, '#8fa9b4'); box(x + 4, y + 24, w - 8, h - 32, 0, '#7c8355'); g.fillStyle = '#3c2b22'; for (const [a, s] of [[34, 1], [50, 0.9], [64, 0.7]]) { g.beginPath(); g.arc(x + a, y + 17, 4 * s, 0, 7); g.fill(); g.fillRect(x + a - 5 * s, y + 20, 10 * s, 14 * s); } },
    NOTE: (x, y, w, h) => { box(x, y, w, h, 0, '#ecd96e'); g.fillStyle = '#26324a'; g.font = 'italic 13px Georgia'; g.fillText('oil !!', x + w / 2, y + 16); g.fillText('call Dad', x + w / 2, y + 33); },
    // Along wheel arches and sills. The metal's edge is at the bottom.
    LIP: (x, y, w, h) => { for (let i = 0; i < 230; i++) { const px = x + 4 + Q() * (w - 8), t = Q() ** 1.8, wave = 0.55 + 0.45 * Math.sin(px * 0.021) * Math.sin(px * 0.0071 + 1); g.fillStyle = i % 15 ? tone(RUSTS) : PRIMER; blob(px, y + h - 2 - t * h * 0.78 * wave, span(2, 8.5) * (1 - t * 0.5), 0.6, 1.5); } for (let i = 0; i < 90; i++) { g.fillStyle = tone(['#3a1d10', '#2a1710']); blob(x + 4 + Q() * (w - 8), y + h - 3, span(1.5, 4.5), 0.5, 2); } },
    // Dirt that collects against an edge, at the bottom.
    FILM: (x, y, w, h) => { for (let i = 0; i < 520; i++) { const t = Q() ** 2.2; g.fillStyle = tone(MUDS); blob(x + 3 + Q() * (w - 6), y + h - 2 - t * h * 0.9, span(0.8, 5.5) * (1 - t * 0.7), 0.6, 1.6); } },
    WEB: (x, y, w, h) => { box(x, y, w, h, 0, '#a5581c'); for (let i = 0; i < 32; i++) box(x + i * 4, y, 1.4, h, 0, i % 2 ? '#84420f' : '#bd6c28'); for (const k of [6, h - 12]) box(x, y + k, w, 5, 0, '#26241f'); },
    TREAD: (x, y, w, h) => { box(x, y, w, h, 0, '#8d8f90'); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(x + i * 16 + 8, y + j * 16 + 8); g.rotate((i + j) % 2 ? 0.78 : -0.78); g.fillStyle = '#d3d5d5'; g.beginPath(); g.ellipse(0, -0.8, 6.6, 1.9, 0, 0, 7); g.fill(); g.fillStyle = '#5a5c5d'; g.beginPath(); g.ellipse(0, 1.2, 6.2, 1.2, 0, 0, 7); g.fill(); g.restore(); } },
    // Live oak and pecan, three of them.
    LEAF: (x, y, w, h) => { [['#7d5a2c', 64], ['#8f6f35', 64], ['#5d4424', 64]].forEach(([c, s], i) => { const a = x + i * 64 + 32, b = y + 32; g.fillStyle = c; g.beginPath(); g.moveTo(a - 29, b); g.bezierCurveTo(a - 12, b - 17 - i * 3, a + 12, b - 15, a + 29, b + 1); g.bezierCurveTo(a + 12, b + 13 + i * 3, a - 12, b + 16, a - 29, b); g.fill(); g.strokeStyle = '#3f2d16'; line(a - 29, b, a + 27, b, 1.6); for (let k = -2; k < 3; k++) { line(a + k * 9, b, a + k * 9 + 6, b - 8, 0.9); line(a + k * 9, b, a + k * 9 + 6, b + 8, 0.9); } }); },
    DRIP: (x, y, w, h) => { for (let i = 0; i < 26; i++) { const px = x + 5 + Q() * (w - 10); g.strokeStyle = tone(['#4a3020', '#5e3a22', '#3d352c']); line(px, y + 1, px + span(-1.5, 1.5), y + h * span(0.35, 0.97), span(1, 3.4)); } },
  };
  for (const [name, [x, y, w, h]] of Object.entries(D.wear)) { g.save(); g.beginPath(); g.rect(x + 1, y + 1, w - 2, h - 2); g.clip(); W[name](x, y, w, h); g.restore(); }
  return c.toDataURL('image/png');
}, D);
await b.close();
await writeFile(new URL('decals.png', out), Buffer.from(url.split(',')[1], 'base64'));
