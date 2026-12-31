"""python3 -I tools/characters/mover/bake.py <folder with 100STYLE.zip, ual.zip and ual-2.zip>.
With --walk instead of the folder: only puts the straight walk at the end of the poses.bin that is there."""
import json, re, struct, sys, zipfile
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.spatial.transform import Rotation as R, Slerp

source = Path(sys.argv[1])
rig = json.loads(Path('assets/built/characters/players/motion.json').read_text())
rest, parent = np.array(rig['rest']), rig['parents']
mapped = [*range(10), *range(13, 17), *range(20, 28)]
mirror = np.diag([-1., 1., -1.])
norm = np.linalg.norm


def frame(a, b):
    x = a / norm(a)
    z = np.cross(x, b)
    z /= norm(z)
    return np.column_stack([x, np.cross(z, x), z])


def fk(g, root):
    p = np.empty(g.shape[:-1])
    p[:, 0] = root
    for i in range(1, g.shape[1]):
        j = parent[i]
        p[:, i] = p[:, j] + g[:, j] @ (rest[i] - rest[j])
    return p


def basis(i):
    d = rest[i + 1] - rest[i]
    if i in (9, 16):
        pinky = rig['tips']['pinky' + ('L' if i == 9 else 'R')]
        return frame(d, rest[40 if i == 9 else 43] - pinky)
    if i in (7, 8, 14, 15):
        a = 7 if i < 10 else 14
        return frame(d, np.cross(rest[a+1]-rest[a], rest[a+2]-rest[a+1]))
    return frame(d, [1, 0, 0])


def neutral(name):
    with zipfile.ZipFile(source / '100STYLE.zip') as z:
        header, text = z.read(f'100STYLE/Neutral/Neutral_{name}.bvh').decode().split('MOTION')
    assert set(re.findall(r'([XYZ]rotation .+)', header)) == {'Yrotation Xrotation Zrotation'}
    data = np.loadtxt(text.splitlines()[3:])[::2]
    chain = [-1, 0, 1, 2, 3, 4, 5, 4, 7, 8, 9, 4, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21]
    g = R.from_euler('YXZ', data[:, 3:].reshape(-1, 3), degrees=True).as_matrix().reshape(len(data), -1, 3, 3)
    for i, j in enumerate(chain[1:], 1):
        g[:, i] = g[:, j] @ g[:, i]
    out = np.tile(np.eye(3), (len(data), 28, 1, 1))
    out[:, mapped] = mirror @ g[:, [0, 1, 2, 4, 5, 6, 11, 12, 13, 14, 7, 8, 9, 10, 19, 20, 21, 22, 15, 16, 17, 18]] @ mirror
    for s, upper, leg in [(-1, 7, 20), (1, 14, 24)]:
        for i in range(upper, upper + 3):
            roll = [0, s, 0] if i < upper + 2 else [0, 0, -1]
            out[:, i] = out[:, i] @ frame([s, 0, 0], roll) @ basis(i).T
        for i in range(leg, leg + 3):
            d = [0, -1, 0] if i < leg + 2 else [0, -9.69983, -19.151588]
            align = frame(d, [1, 0, 0]) @ basis(i).T
            out[:, i] = out[:, i] @ align
        out[:, leg + 3] = out[:, leg + 3] @ align
    scale = (norm(rest[21]-rest[20]) + norm(rest[22]-rest[21])) / (43.743899 + 43.214199)
    root = (data[:, :3] @ mirror + [0, .139252, -.014209]) * scale
    root -= out[:, 0] @ ((rest[20]+rest[24]) * .5 - rest[0])
    return out, root


def library(no):
    with zipfile.ZipFile(source / ('ual.zip' if no == 1 else 'ual-2.zip')) as z:
        b = z.read(next(i for i in z.namelist() if i.endswith('_Standard.glb')))
    end = 20 + struct.unpack_from('<I', b, 12)[0]
    d = json.loads(b[20:end])
    nodes = d['nodes']
    names = {n['name']: i for i, n in enumerate(nodes)}

    def read(k):
        a = d['accessors'][k]
        v = d['bufferViews'][a['bufferView']]
        assert a['componentType'] == 5126 and 'byteStride' not in v
        n = a['count']
        at = end+8+v.get('byteOffset', 0)+a.get('byteOffset', 0)
        return np.frombuffer(b, '<f4', n*int(a['type'][-1] if a['type'] != 'SCALAR' else 1), at).reshape(n, -1)

    def sample(name):
        a = next(x for x in d['animations'] if x['name'] == name)
        times = np.arange(0, max(read(s['input'])[-1, 0] for s in a['samplers'])+.01, 1/30)
        tracks = {}
        for c in a['channels']:
            s, t = a['samplers'][c['sampler']], c['target']
            x, y = read(s['input'])[:, 0], read(s['output'])
            if t['path'] == 'rotation' and len(x) > 1:
                y = Slerp(x, R.from_quat(y))(times.clip(x[0], x[-1])).as_quat()
            else:
                y = np.array([np.interp(times, x, col) for col in y.T]).T
            tracks[t['node'], t['path']] = y
        world = {}

        def visit(i, m):
            def val(k, v):
                return np.broadcast_to(tracks.get((i, k), nodes[i].get(k, v)), (len(times), len(v)))
            w = np.tile(np.eye(4), (len(times), 1, 1))
            w[:, :3, :3] = R.from_quat(val('rotation', [0, 0, 0, 1])).as_matrix() * val('scale', [1, 1, 1])[:, None]
            w[:, :3, 3] = val('translation', [0, 0, 0])
            world[nodes[i]['name']] = m @ w
            for j in nodes[i].get('children', []):
                visit(j, m @ w)
        visit(names['Armature'], np.eye(4))
        return world
    return sample


def action(sample, name):
    base, pose = sample('A_TPose'), sample(name)
    names = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head']
    for chain in ('clavicle upperarm lowerarm hand', 'thigh calf foot ball'):
        names += [n + '_' + side for side in 'lr' for n in chain.split()]
    g = np.tile(np.eye(3), (len(pose['pelvis']), 28, 1, 1))
    for i, n in zip(mapped, names):
        rot = pose[n][:, :3, :3] @ np.linalg.inv(base[n][0, :3, :3])
        g[:, i] = mirror @ R.from_matrix(rot).as_matrix() @ mirror
    for s, upper, leg in [(-1, 7, 20), (1, 14, 24)]:
        for i in range(upper, upper + 3):
            roll = [0, s, 0] if i < upper + 2 else [0, 0, -1]
            g[:, i] = g[:, i] @ frame([s, 0, 0], roll) @ basis(i).T
        for i in range(leg, leg + 2):
            g[:, i] = g[:, i] @ frame([0, -1, 0], [1, 0, 0]) @ basis(i).T
    if name == 'Sprint_Loop':
        # Preserve the pumping arms and the relative shoulder turn. The
        # stock mannequin runs pitched down 43 degrees. Bring our longer
        # chest upright around its bind axes, checking hips-to-neck lean.
        for i, deg in enumerate([16, 24, 31, 39, 29, 25] + [39]*14):
            g[:, i] = R.from_euler('x', deg, degrees=True).as_matrix() @ g[:, i]
    if name.startswith('Crouch'):
        for i in range(1, 20):
            deg = 13 if i <= 3 else 5 if i == 4 else 0 if i == 5 else 8
            g[:, i] = R.from_euler('x', deg, degrees=True).as_matrix() @ g[:, i]
    if name.startswith('Jump') or name == 'Sprint_Loop':
        # Retarget the mannequin's wide shoulder abduction to a narrower
        # pump beside the ribs. Keep the elbow and wrist angles intact.
        for i, sign in [(7, 1), (14, -1)]:
            arm = g[:, i] @ (rest[i+1]-rest[i])
            turn = np.clip(np.arctan2(-sign*arm[:, 0], -arm[:, 1])-.26, 0, .57)
            g[:, i:i+3] = R.from_euler('z', (turn*sign)[:,None]).as_matrix()[:,None] @ g[:, i:i+3]
    hip = (pose['thigh_l'][:, :3, 3] + pose['thigh_r'][:, :3, 3]) / 2
    root = (hip @ mirror - [0, .104, 0]) * 1.048 + [0, .078, 0]
    root -= g[:, 0] @ ((rest[20]+rest[24]) * .5 - rest[0])
    if name == 'Sprint_Loop':
        # In-place UAL was authored on a much faster belt. Match the
        # ground phase to 3.06 m per stride before computing foot flags.
        frames = np.arange(21)
        sample = np.interp(frames, [0, 1, 6, 8, 11, 16, 18, 20],
                           [0, 1.24, 3.75, 7.2, 12.24, 14.75, 17.5, 20])
        root = np.column_stack([np.interp(sample, frames, col) for col in root.T])
        for i in mapped:
            g[:, i] = Slerp(frames, R.from_matrix(g[:, i]))(sample).as_matrix()
    return g, root


def calibrate(g, r):
    # Neutral's average standing neck pitch and asymmetric wrist roll.
    for i, angle in [(9, -15), (16, 44)]:
        b = basis(i)
        g[:, i] = g[:, i] @ b @ R.from_euler('x', angle, degrees=True).as_matrix() @ b.T
    for i in (4, 5):
        pitch = -np.arcsin(g[:, i, 1, 2])
        g[:, i] = g[:, i] @ R.from_euler('x', np.clip(-pitch-.09, .08, .79)[:, None]).as_matrix()
    for i in (22, 23, 26, 27):
        g[:, i] = g[:, i] @ R.from_euler('xz', [3, -1.15 if i < 24 else 2], degrees=True).as_matrix()
    r[:, 1] -= .049
    return g, r



def longer(g, r, span, rate):
    """Flight retiming from people/panic.py: spend less of each stride on the ground.
    Scale only the smooth path. Retain the pelvic sway and the same bone lengths."""
    p = fk(g, r)[:, [23, 27]]
    speed = norm(np.gradient(p, axis=0)*30, axis=2)
    plants = median_filter((speed < .48) & (p[:, :, 1] < .055), size=(3, 1))
    down = plants.any(axis=1)
    share = down.mean()
    stretch = (1-share/span)/max(1-share, .1)
    duration = np.where(down, 1/span, stretch)/rate
    time = duration.cumsum() - .5*duration
    # Preserve each captured stride period even when a turn temporarily
    # lengthens the flight or both feet touch. Redistribute within a step.
    regular = np.arange(len(g))/rate
    time = regular + np.clip(time-gaussian_filter1d(time, 4, mode="nearest"), -1.6, 1.6)
    time = np.maximum.accumulate(time-.20*regular)+.20*regular
    samples = np.interp(np.arange(time[0], time[-1]), time, np.arange(len(g)))
    i = np.minimum(samples.astype(int), len(g)-2)
    f = (samples-i)[:, None]
    path = gaussian_filter1d(r, 3, axis=0)
    path[:, 1] = 0
    # Path speed is continuous through support, toe-off and landing.
    straight = np.linspace(0, len(g)-1, len(samples))
    centre = np.column_stack([np.interp(straight, np.arange(len(g)), col) for col in path.T])
    sway = r-path
    root = centre*span + sway[i]*(1-f) + sway[i+1]*f
    tilt = R.from_matrix(g.reshape(-1,3,3)).as_quat().reshape(len(g),-1,4)
    a, b = tilt[i], tilt[i+1]
    q = a*(1-f[:, :, None]) + b*f[:, :, None]*np.where((a*b).sum(-1,keepdims=True)<0,-1,1)
    out = R.from_quat(q.reshape(-1,4)).as_matrix().reshape(len(root),-1,3,3)
    flight = ~down[i]
    for a, b in np.flatnonzero(np.diff(np.r_[False, flight, False])).reshape(-1, 2):
        if 2 < b-a < 10:
            arc = 9.81*((b-a)/30)**2/8*(1-1/span**2)
            root[a:b, 1] += arc*np.sin(np.pi*(np.arange(b-a)+.5)/(b-a))
    return out, root, plants[i]

def pack(key, g, r, moving, plants=None):
    # Holden's simulation bone. The high frequency sway stays in the pelvis.
    frames = np.arange(len(g))
    centre = gaussian_filter1d(r, 3, axis=0)
    forward = gaussian_filter1d(g[:, 3, :, 2]*.6 + g[:, 0, :, 2]*.4, 3, axis=0)
    yaw = np.unwrap(np.arctan2(forward[:, 0], forward[:, 2]))
    if not moving:
        yaw[:] = 0
        centre[:] = 0
        if key in ('Crouch_Fwd_Loop', 'Crouch_Idle_Loop'):
            centre[:, 2] = .14
    centre[:, 1] = 0
    inv = R.from_euler('y', -yaw[:, None]).as_matrix()
    local = np.swapaxes(g[:, parent[:28]], -1, -2) @ g
    local[:, 0] = inv @ g[:, 0]
    q = R.from_matrix(local[:, mapped].reshape(-1, 3, 3)).as_quat(canonical=True).reshape(len(g), -1)
    pos = fk(g, r)
    feet = pos[:, [23, 27]]
    velocity = np.gradient(feet, axis=0)*30
    speed = norm(velocity, axis=2)
    contact = median_filter(((feet[:, :, 1] < .057) & (speed < .75)).astype(int), size=(3, 1))
    if plants is not None:
        contact = plants.astype(int)
    if key == 'Sprint_Loop':
        contact = (feet[:, :, 1] < .044).astype(int)
    if key.startswith('Crouch'):
        contact = ((feet[:, :, 1] < .044) & (velocity[:, :, 2] > -.08)).astype(int)
    if key.startswith('Jump_') and key != 'Jump_Land':
        contact[:] = 0

    def rel(x):
        return np.einsum('nij,n...j->n...i', inv, x).reshape(len(x), -1)
    vel = rel(np.gradient(centre, axis=0)*30)[:, [0, 2]]
    turn = np.gradient(yaw)*30
    # Feet, velocities, hip velocity and three future positions/directions, in character space.
    features = [rel(feet-centre[:, None]), rel(velocity), rel(np.gradient(r, axis=0)*30)]
    for offset in (5, 10, 15):
        j = np.minimum(frames+offset, len(g)-1)
        features.extend([rel(centre[j]-centre)[:, [0, 2]], np.sin(yaw[j]-yaw), np.cos(yaw[j]-yaw)])
    meta = np.column_stack([rel(r-centre)-rest[0], vel, turn, contact[:, 0]+2*contact[:, 1]])
    packed = np.column_stack([meta*1000, q*32767, np.column_stack(features)*1000])
    assert np.isfinite(packed).all() and abs(packed).max() < 32768, key
    print(key, len(g), 'contacts', contact.mean(axis=0).round(2), 'peak', round(norm(vel, axis=1).max(), 2))
    return np.rint(packed).astype('<i2')



def accad():
    """The takes of the Male 2 retarget: name, turned joints, path of the hips and shoes that carry."""
    folder = Path('assets/built/characters/players')
    info = json.loads((folder/'moves.json').read_text())
    data = np.fromfile(folder/'moves.bin', '<i2').reshape(-1, info['width'])
    for take in info['takes']:
        def cut(a, b, take=take):
            path = np.array(take['path'][a:b])
            rows = data[take['start']+a:take['start']+b]
            g = R.from_quat(rows[:, :112].astype(float).reshape(-1, 4)).as_matrix().reshape(-1, 28, 3, 3)
            turn = R.from_euler('y', path[:, 2:3]).as_matrix()
            g[:, 0] = turn @ g[:, 0]
            for i in range(1, 28):
                g[:, i] = g[:, parent[i]] @ g[:, i]
            root = np.einsum('nij,nj->ni', turn, rest[0]+rows[:,112:115]/8192)
            root[:, [0,2]] += path[:, :2]
            return g, root, np.column_stack([rows[:,115]&1, rows[:,115]>>1])
        yield take['name'], cut


def transitions():
    """The existing Male 2 retarget has complete starts, brakes and 180s.
    Preserve its measured path and contact flags, including asymmetric steps."""
    cuts = {'C1_StandToRun': ('Launch', 55, 82), 'C2_RunToStand': ('Brake', 10, 59),
            'C16_RunTurnAround': ('Pivot', 24, 78), 'B1_StandToWalk': ('Start', 29, 48),
            'B2_WalkToStand': ('Halt', 56, 99)}
    for name, cut in accad():
        if name in cuts:
            key, a, b = cuts[name]
            yield key, pack(key, *cut(a, b)[:2], True, cut(a, b)[2])


def walk():
    """Two straight steps of the same man at 1.70 m/s, one second long. The Neutral walk goes round in bends at half
    that speed. Turned to where the hips go, and closed: what is missing at the end, 4 degrees at most, is shared out."""
    first, long, margin = 56, 30, 16
    g, root, flags = next(cut for name, cut in accad() if name == 'B3_Walk')(first-margin, first+long+margin+1)
    way = root[margin+long]-root[margin]
    turn = R.from_euler('y', np.pi-np.arctan2(way[0], way[2])).as_matrix()
    rows = pack('Walk_Loop', turn @ g, root @ turn.T, True, flags)[margin:margin+long+1].astype(float)
    for i in range(7, 95, 4):
        for f in range(1, long+1):
            if rows[f, i:i+4] @ rows[f-1, i:i+4] < 0:
                rows[f, i:i+4] *= -1
    gap = rows[0]-rows[-1]
    gap[6] = 0
    rows += np.arange(long+1)[:, None]/long*gap
    rows[-1, 6] = rows[0, 6]
    for i in range(7, 95, 4):
        rows[:, i:i+4] *= 32767/norm(rows[:, i:i+4], axis=1)[:, None]
    return np.rint(rows).astype('<i2')


def write(out, clips):
    with out.open('wb') as f:
        desc = json.dumps({k: len(v) for k, v in clips.items()}).encode()
        assert len(desc) <= 512
        f.write(desc.ljust(512, b' '))
        for rows in clips.values():
            rows.tofile(f)


if __name__ == '__main__' and sys.argv[1] == '--walk':
    out = Path('src/client/characters/mover/poses.bin')
    old = out.read_bytes()
    rows, clips, at = np.frombuffer(old[512:], '<i2').reshape(-1, 122), {}, 0
    for name, count in json.loads(old[:512]).items():
        clips[name], at = rows[at:at+count], at+count
    clips['Walk_Loop'] = walk()
    write(out, clips)
elif __name__ == '__main__':
    import csv
    with zipfile.ZipFile(source/'100STYLE.zip') as z:
        cuts = next(row for row in csv.DictReader(z.read('100STYLE/Frame_Cuts.csv').decode().splitlines())
                    if row['STYLE_NAME'] == 'Neutral')
    out = Path('src/client/characters/mover/poses.bin')
    clips = {}
    for name in 'ID FW FR BW BR SW SR TR1'.split():
        # Retime the slow takes to the game's walk and jog cadence.
        a, b = int(cuts[name+'_START'])//2, int(cuts[name+'_STOP'])//2
        g, r = calibrate(*neutral(name))
        i = slice(a, b, 1 if name == 'ID' else 2)
        if name in ('FR','BR','SR'):
            gg, rr, plants = longer(g[a:b], r[a:b], 1.85 if name == 'FR' else 1.52, 1.24)
            clips[name] = pack(name, gg, rr, True, plants)
        else:
            clips[name] = pack(name, g[i], r[i], True)
        if name == 'ID':
            # After the second calibration the same actor walks to a halt.
            clips['Stop'] = pack('Stop', g[873:1049:2], r[873:1049:2], True)
    for n, names in enumerate(['Sprint_Loop Crouch_Fwd_Loop Crouch_Idle_Loop Jump_Start Jump_Loop Jump_Land Hit_Chest Hit_Head Death01',
                               'Hit_Knockback LayToIdle'], 1):
        sample = library(n)
        for name in names.split():
            g, r = action(sample, name)
            clips[name] = pack(name, g, r, False)
    clips.update(transitions())
    clips['Walk_Loop'] = walk()
    write(out, clips)
