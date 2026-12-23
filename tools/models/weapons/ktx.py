"""Mipmapped KTX2 from the finished maps, with the encoder that ships in Blender.  ktx.py <folder> <quality 0-100> <size...>

The encoder writes one level per call, so every level is encoded alone and the file is put together here.
"""
import ctypes
import struct
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

LIB = '/Applications/Blender.app/Contents/Resources/lib/libbf_intern_ktx_bridge.dylib'
lib = ctypes.CDLL(LIB)
lib.encodeToFile.restype = ctypes.c_int
lib.encodeToFile.argtypes = [ctypes.c_char_p, ctypes.c_void_p] + [ctypes.c_uint32] * 3 + [ctypes.c_int] * 4


def one(px, data):
    h, w = px.shape[:2]
    # Blocks are 4 texels: pad the last levels by repeating.
    H, W = max(4, h), max(4, w)
    p = np.pad(px, ((0, H - h), (0, W - w), (0, 0)), 'edge')[::-1].copy()
    p = np.dstack([p, np.full((H, W, 1), 255, np.uint8)])
    with tempfile.TemporaryDirectory() as t:
        f = t + '/a.ktx2'
        err = lib.encodeToFile(f.encode(), p.ctypes.data, W, H, 4, QUALITY, int(data), 1, 18)
        if err:
            raise SystemExit(f'encoder error {err}')
        return Path(f).read_bytes()


def build(path, data, normal):
    a = np.load(path).astype(np.float32) / 255
    srgb = not data
    if srgb:
        a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    levels = []
    while True:
        if srgb:
            b = np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
        elif normal:
            v = a * 2 - 1
            b = v / np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-6) * .5 + .5
        else:
            b = a
        levels.append(np.clip(np.rint(b * 255), 0, 255).astype(np.uint8))
        if a.shape[0] == 1:
            break
        a = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 3).mean((1, 3))
    with ThreadPoolExecutor(6) as ex:
        files = list(ex.map(lambda l: one(l, data), levels))
    head = files[0]
    f = list(struct.unpack('<9I4I2Q', head[12:80]))
    dfd, kvd = head[f[9]:f[9] + f[10]], head[f[11]:f[11] + f[12]]
    n = len(files)
    parts = []
    for b in files:
        o, size, full = struct.unpack('<3Q', b[80:104])
        parts.append((b[o:o + size], full))
    at = 80 + 24 * n
    f[2], f[3], f[7] = levels[0].shape[1], levels[0].shape[0], n
    f[9], f[11] = at, at + len(dfd)
    f[13] = f[14] = 0
    at += len(dfd) + len(kvd)
    index, body = [None] * n, b''
    for i in range(n - 1, -1, -1):  # smallest first
        index[i] = struct.pack('<3Q', at + len(body), len(parts[i][0]), parts[i][1])
        body += parts[i][0]
    path.with_suffix('.ktx2').write_bytes(head[:12] + struct.pack('<9I4I2Q', *f) + b''.join(index) + dfd + kvd + body)


folder, QUALITY = Path(sys.argv[1]), int(sys.argv[2])
with ThreadPoolExecutor(3) as pool:
    jobs = [pool.submit(build, folder / f'{key}_{size}.npy', data, key == 'normal') for size in sys.argv[3:] for key, data in (('color', False), ('orm', True), ('normal', True))]
    for j in jobs:
        j.result()
