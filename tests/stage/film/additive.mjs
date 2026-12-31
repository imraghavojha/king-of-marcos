// The active Low renderer draws a reference lamp into an offscreen target,
// with the mission's actual light and fog buffers. The same texture is
// compared with ordinary alpha blending, where the air should be visible.
import assert from 'node:assert/strict';
export async function checkLight(page) {
  const result = await page.evaluate(() => {
    const { THREE: T, ctx } = window.__game, { lean } = window.__lean;
    const { bridge, gl } = lean, cam = ctx.camera;
    const texture = new T.DataTexture(new Uint8Array([
      0,0,0,255, 0,0,0,255, 0,0,0,255,
      0,0,0,255, 255,128,48,255, 0,0,0,255,
      0,0,0,255, 0,0,0,255, 0,0,0,255,
    ]), 3, 3);
    texture.needsUpdate = true;
    const lamp = new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending:T.AdditiveBlending });
    const distance = 25, height = 2*distance*Math.tan(cam.fov*Math.PI/360);
    const card = new T.Mesh(new T.PlaneGeometry(height*cam.aspect,height),lamp);
    card.quaternion.copy(cam.quaternion);
    card.position.copy(cam.position).addScaledVector(cam.getWorldDirection(new T.Vector3()),distance);
    card.updateMatrixWorld(true);
    bridge.announce([card]); bridge.finish();
    const frame = gl.createFramebuffer(), buffer = gl.createRenderbuffer();
    const previous = gl.getParameter(gl.FRAMEBUFFER_BINDING), view = gl.getParameter(gl.VIEWPORT);
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
      gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,160,90);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,buffer);
      gl.viewport(0,0,160,90);
      const read = (x,y) => {
        const pixel = new Uint8Array(4);
        gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return [...pixel.slice(0,3)];
      };
      lamp.blendDst = T.OneFactor;
      const draw = blending => {
        lamp.blending = blending;
        gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
        bridge.paint([{object:card,material:lamp,key:bridge.keyOf(card,lamp),group:null,far:distance,
          x:card.position.x,y:card.position.y,z:card.position.z,r:height,runs:null,near:null}],lean.litThings,null);
        return {middle:read(80,45),edge:read(12,45),corner:read(12,8)};
      };
      return { mission:ctx.level.mission.id, add:draw(T.AdditiveBlending), alpha:draw(T.NormalBlending),
        custom:draw(T.CustomBlending), error:gl.getError() };
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER,previous); gl.viewport(...view);
      gl.deleteRenderbuffer(buffer); gl.deleteFramebuffer(frame);
      card.geometry.dispose(); texture.dispose(); lamp.dispose();
    }
  });
  console.log('Low light probe',JSON.stringify(result));
  assert.equal(result.error,0);
  assert.ok(Math.max(...result.alpha.edge)>0,'control must see fog on the ordinary plane');
  assert.ok(Math.max(...result.add.middle)>0,'the centre must still emit light');
  for (const sample of [result.add.edge,result.add.corner,result.custom.edge,result.custom.corner]) assert.deepEqual(sample,[0,0,0],'a black additive texel must add no fog or light');
}

// Separate labelled clip after the real handoff. Most other additive
// effects have special shaders. Exercise the generic mapped lamp on actual
// backgrounds as well, without inserting test objects into gameplay footage.
export async function recordProbe(page, file) {
  const { screen } = await import('./screen.mjs');
  const { mux } = await import('../../../tools/rig/mux.mjs');
  const { writeFileSync } = await import('node:fs');
  const { gzipSync } = await import('node:zlib');
  const capture = await screen(page,file);
  try {
    await page.evaluate(async () => {
      const {ctx,THREE:T} = window.__game;
      const label = document.createElement('div');
      label.style.cssText = 'position:fixed;left:12px;top:12px;color:white;background:black;padding:8px;z-index:999';
      label.textContent = 'Test light · ' + ctx.level.mission.id;
      document.body.append(label);
      const bytes = new Uint8Array(64*64*4);
      for (let i = 0; i < 4096; i++) {
        const d = Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
        const v = Math.round(255*Math.max(0,1-d)**3);
        bytes.set([v,v,v,255],i*4);
      }
      const map = new T.DataTexture(bytes,64,64);
      map.minFilter = map.magFilter = T.LinearFilter;
      map.needsUpdate = true;
      const m = new T.MeshBasicMaterial({ map, transparent:true, depthWrite:false, blending:T.AdditiveBlending });
      const lamp = new T.Mesh(new T.PlaneGeometry(2,2),m);
      const cam = ctx.camera;
      lamp.quaternion.copy(cam.quaternion);
      lamp.position.set(1.1,0.3,-5).applyMatrix4(cam.matrixWorld);
      lamp.renderOrder = 11;
      ctx.scene.add(lamp);
      const start = performance.now();
      await new Promise(resolve => {
        function light() {
          const t = (performance.now()-start)/1000;
          m.color.setRGB(1,0.38,0.08).multiplyScalar(t < 0.6 || t > 2.2 ? 0 : 18);
          if (t < 2.9) requestAnimationFrame(light); else resolve();
        }
        light();
      });
      ctx.scene.remove(lamp); lamp.geometry.dispose(); m.dispose(); map.dispose(); label.remove();
    });
  } finally { await capture.stop(); }
  writeFileSync(file+'.json.gz',gzipSync(JSON.stringify({pts:capture.pts})));
  mux(file);
}

// Fixed 896 × 504 compositor capture from the boat opening. At 2.8 s
// the glass spans the centre of the halo. Compare its brightness with
// four nearby patches, independent of the machine's frame rate.
export async function checkBow(file, first, pts) {
  const {execFileSync} = await import('node:child_process');
  const start = (first.at-pts[0]/1000)/1000;
  const luma = execFileSync('ffmpeg',['-loglevel','error','-ss',String(start+2.8),'-threads','2',
    '-i',file+'.mp4','-vf','scale=896:504,format=gray','-frames:v','1','-f','rawvideo','-']);
  assert.equal(luma.length,896*504);
  const patch = (x,y) => {
    let sum = 0;
    for (let j=y-8;j<y+8;j++) for (let i=x-8;i<x+8;i++) sum += luma[j*896+i];
    return Math.round(sum/256);
  };
  const middle = patch(450,171), around = [patch(333,164),patch(564,164),patch(450,110),patch(450,204)];
  console.log('Bow lamp', { middle, around });
  assert.ok(middle>Math.max(...around),'the bow lamp should be brighter than its surrounding halo');
}
