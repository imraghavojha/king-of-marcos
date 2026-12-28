// The entries under the code of a game: one under the other, and what is hidden is not to be seen. A plain page with the game's own styles, no graphics chip.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const css = readFileSync(new URL('../../src/client/ui/style.css', import.meta.url), 'utf8'), wrap = /'invite'/.test(readFileSync(new URL('../../src/client/ui/friends.ts', import.meta.url), 'utf8')) ? 'invite' : '';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.setContent(`<style>${css}</style><div id="ui"><div class="screen"><div class="menu"><div class="${wrap}"><div>ABCDE</div><button class="pick" id="a">Copy invite</button><button class="pick" id="b">Friends outside this network</button><button class="pick" id="c" hidden>hidden</button></div></div></div></div>`);
  const [a, b, c] = await Promise.all(['#a', '#b', '#c'].map((q) => page.locator(q).boundingBox()));
  assert.equal(c, null, 'a hidden entry is not there'); assert.ok(b.y >= a.y + a.height, 'one under the other');
  console.log('good');
} finally { await browser.close(); }
