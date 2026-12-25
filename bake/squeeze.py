"""python bake/squeeze.py  - packs bake/out/<name>.bin into public/w/<name>.bin for the web.

Triangles are sorted along a space-filling curve and points renumbered in order of first use, so neighbours
sit next to each other. Every channel is then stored as the difference to the point before, low and high bytes
apart, and gzipped. Nothing is lost: figure.js undoes the steps exactly."""
import gzip, json, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = HERE + '/out'; OUT = HERE + '/../public/w'

def spread(v):
    v = v.astype(np.uint64); v = (v | v << 32) & 0x1f00000000ffff; v = (v | v << 16) & 0x1f0000ff0000ff
    v = (v | v << 8) & 0x100f00f00f00f00f; v = (v | v << 4) & 0x10c30c30c30c30c3; return (v | v << 2) & 0x1249249249249249

for name in ('body', 'body-s', 'arm'):
    j = json.load(open(f'{SRC}/{name}.json')); b = open(f'{SRC}/{name}.bin', 'rb').read(); n, A = j['verts'], j['at']
    pos = np.frombuffer(b, '<i2', n * 4, A[0]).reshape(n, 4)[:, :3]; nor = np.frombuffer(b, '<i2', n * 4, A[1]).reshape(n, 4)[:, :3]
    info, bi, bw = (np.frombuffer(b, 'u1', n * 4, A[k]).reshape(n, 4) for k in (2, 3, 4))
    F = np.frombuffer(b, '<u4' if j['wide'] else '<u2', j['index'], A[5]).reshape(-1, 3).astype(np.int64)
    c = (pos[F].astype(np.int64).mean(1) + 32768).astype(np.uint64) >> np.uint64(5); F = F[np.argsort(spread(c[:, 0]) | spread(c[:, 1]) << np.uint64(1) | spread(c[:, 2]) << np.uint64(2), kind='stable')]
    flat = F.ravel(); u, first = np.unique(flat, return_index=True); order = u[np.argsort(first)]; new = np.empty(n, np.int64); new[order] = np.arange(len(order)); assert len(order) == n
    I = new[flat]; high = np.maximum.accumulate(np.concatenate([[-1], I[:-1]])) + 1; back = (high - I).astype('<u4')   # 0 = the next new point
    # sixteen-bit channels as wrapped differences, eight-bit channels as they are
    P = np.concatenate([pos, nor], 1)[order].astype(np.int32); D = np.diff(P, axis=0, prepend=0); D = ((D << 1) ^ (D >> 31)) & 0x1ffff; W = (P - np.concatenate([np.zeros((1, 6), np.int32), P[:-1]])) & 0xffff
    Z = np.where(W >= 32768, (65535 - W) * 2 + 1, W * 2).astype('<u2')   # small steps, both ways, become small numbers
    by = lambda a, k: b''.join(a.reshape(-1).view('u1')[i::k].tobytes() for i in range(k))
    raw = b''.join([by(np.ascontiguousarray(Z[:, k]), 2) for k in range(6)] + [np.diff(info[order][:, k], prepend=0).astype('u1').tobytes() for k in range(2)] + [x[order][:, k].tobytes() for x in (bi, bw) for k in range(4)] + [by(back, 4)[:3 * len(back)]])
    z = gzip.compress(raw, 9, mtime=0); open(f'{OUT}/{name}.bin', 'wb').write(z); j.pop('at'); json.dump(j, open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    print(name, n, 'points', len(b) // 1024, 'KB ->', len(z) // 1024, 'KB')
