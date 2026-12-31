// Capture the compositor once across cuts and navigations. Preserve the
// presentation timestamps for the same muxer as the movement rig.
import { spawn } from 'node:child_process';
import { once } from 'node:events';

export async function screen(page, file) {
  const cdp = await page.context().newCDPSession(page), pts = [];
  const ff = spawn('ffmpeg', ['-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-',
    '-pix_fmt','yuv420p','-vcodec','libx264','-threads','2','-preset','veryfast','-bf','0','-crf','23','-f','h264',file+'.h264'],
    { stdio: ['pipe','ignore','inherit'] });
  const done = once(ff,'close');
  cdp.on('Page.screencastFrame', ({metadata,data,sessionId}) => {
    void cdp.send('Page.screencastFrameAck',{sessionId}).catch(() => {});
    const stamp = Math.round(metadata.timestamp*1e6);
    if (stamp <= (pts.at(-1) ?? 0) || ff.stdin.writableEnded) return;
    pts.push(stamp);
    ff.stdin.write(Buffer.from(data,'base64'));
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:86});
  return { pts, async stop() {
    await cdp.send('Page.stopScreencast').catch(() => {});
    ff.stdin.end();
    if ((await done)[0]) throw Error('Encoder failed');
    await cdp.detach().catch(() => {});
  } };
}
