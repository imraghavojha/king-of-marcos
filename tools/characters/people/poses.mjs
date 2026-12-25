// Every clip on one sheet, without the graphics chip: the game's own pose code on the packed people, drawn as plain shaded shapes.
// node --experimental-strip-types tools/characters/people/poses.mjs [out.png] [--who robe] [--clips kerb,tend] [--yaw 0.6]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { Body } from '../../../src/client/stage/folk/body.ts';
import { loadFolk, loadMotion } from '../../../src/client/stage/folk/data.ts';

const args = process.argv.slice(2), option = (n, or) => { const i = args.indexOf(`--${n}`); return i < 0 ? or : args[i + 1]; }, out = args[0]?.endsWith('.png') ? args[0] : 'refs/shots/people/poses.png', yaw = Number(option('yaw', '0.55'));
const read = async (path) => Uint8Array.from(readFileSync(`assets/built/${path}`)).buffer, assets = { ensure: async () => {}, buffer: read, json: async (p) => JSON.parse(new TextDecoder().decode(await read(p))) };
const people = (await assets.json('characters/people/people.json')).people, motion = await loadMotion(assets), ids = option('who', people.map((p) => p.id).join(',')).split(','), clips = option('clips', Object.keys(motion.clips).join(',')).split(',');
const cast = await Promise.all(ids.map((id) => { const who = people.find((p) => p.id === id); return loadFolk(assets, who, new Uint16Array(who.moving * 24), 0); })), cells = [];
// chair+handsHead+0.85: the arms of another clip and a lean on top, as folk/mind.ts does it on a seat.
clips.forEach((entry, n) => {
  const [name, arms = null, lean = 0] = entry.split('+');
  const folk = cast[n % cast.length], body = new Body(motion, folk.who, 40 + n), c = motion.clips[name], speed = c.stride ? c.stride / c.seconds : 0, wish = { clip: name, arms, lean: +lean, look: null, mood: [0, 0, 0, 0.3, 0, 0], talk: false, fade: 0.1, still: false };
  for (let i = 0; i < (c.at === 'once' ? 9 : 40); i++) body.update(1 / 30, wish, speed, [0, 0, 0], 0);
  const { position, skinIndex, skinWeight, tint } = folk.body[1].attributes, m = body.matrix, k = position.count, p = new Float32Array(k * 3), cs = Math.cos(yaw), sn = Math.sin(yaw), index = folk.body[1].index.array;
  for (let i = 0; i < k; i++) { const v = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = skinWeight.getComponent(i, j), o = skinIndex.getComponent(i, j) * 12; if (w) for (let r = 0; r < 3; r++) v[r] += w * (m[o + r * 4] * position.getX(i) + m[o + r * 4 + 1] * position.getY(i) + m[o + r * 4 + 2] * position.getZ(i) + m[o + r * 4 + 3]); } p[i * 3] = v[0] * cs + v[2] * sn; p[i * 3 + 1] = v[1]; p[i * 3 + 2] = v[2] * cs - v[0] * sn; }
  cells.push({ name: `${entry} (${folk.who.id})`, p, index: Uint32Array.from(index), color: Uint8Array.from(tint.array) });
});
const head = cells.map((c) => ({ name: c.name, n: c.p.length / 3, t: c.index.length })), raw = Buffer.concat(cells.flatMap((c) => [c.p, c.index, c.color].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)))); writeFileSync('/tmp/people/poses.json', JSON.stringify(head)); writeFileSync('/tmp/people/poses.raw', raw);
execFileSync('python3', ['-c', `
import json,numpy as np
from PIL import Image,ImageDraw
H=json.load(open('/tmp/people/poses.json'));b=open('/tmp/people/poses.raw','rb').read();o=0;W,HH=230,270;cols=min(10,len(H));S=Image.new('RGB',(W*cols,HH*((len(H)+cols-1)//cols)),(38,44,54))
for i,h in enumerate(H):
    p=np.frombuffer(b,'<f4',h['n']*3,o).reshape(-1,3);o+=h['n']*12;t=np.frombuffer(b,'<u4',h['t'],o).reshape(-1,3);o+=h['t']*4;c=np.frombuffer(b,'u1',h['n']*4,o).reshape(-1,4);o+=h['n']*4
    # A depth buffer of points: three per triangle side is plenty at this size.
    q=p[t];n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;n*=np.sign(-n[:,2:3]+1e-9);l=.25+.85*np.clip(n@np.array([-.45,.6,-.66]),0,1);col=c[t[:,0],:3]*(.4+.6*c[t[:,0],3:4]/255)
    u=np.array([(a/9,d/9) for a in range(10) for d in range(10-a)]);k=np.stack([1-u.sum(1),u[:,0],u[:,1]],1);P=np.einsum('ka,taj->tkj',k,q).reshape(-1,3);C=np.repeat(col*l[:,None],len(k),0)
    x=(W/2+P[:,0]*120).astype(int);y=(HH-28-P[:,1]*120).astype(int);ok=(x>=0)&(x<W)&(y>=0)&(y<HH);order=np.argsort(-P[ok,2]);im=np.array(Image.new('RGB',(W,HH),(38,44,54)));im[HH-28]=(80,86,96);im[y[ok][order],x[ok][order]]=np.clip(C[ok][order]*1.15,0,255);T=Image.fromarray(im);ImageDraw.Draw(T).text((6,HH-18),h['name'],fill=(230,230,230));S.paste(T,(i%cols*W,i//cols*HH))
S.save('${out}')`]);
console.log(out, cells.length, 'clips');
