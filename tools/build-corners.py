# Every street corner in the US and Canada, from Overture Maps' road network (mostly OpenStreetMap, ODbL), for searches
# like "5th and Pine Seattle". corners.mjs reads the result.
#   python3 build-corners.py find <folder of street parquet files> <work folder> <part> <parts>    two or more at once
#   python3 build-corners.py write <work folder> <repo folder> <folder for the files>
# Street files need the columns n (name), g (WKB line), x and y (its lower left corner).
import gzip, hashlib, json, os, re, sys, time, unicodedata
import numpy as np
SHORT = dict(street='st', avenue='ave', av='ave', boulevard='blvd', road='rd', drive='dr', court='ct', place='pl', lane='ln', highway='hwy', parkway='pkwy', terrace='ter', circle='cir', expressway='expy', north='n', south='s', east='e', west='w')
KIND = set('st ave blvd rd dr ct pl ln hwy pkwy ter cir expy way'.split()); SIDE = set('nsew') | {'ne', 'nw', 'se', 'sw', 'northeast', 'northwest', 'southeast', 'southwest'}

def base(name):  # "North Main Street" and "Main St" are the same street
    s = ''.join(c for c in unicodedata.normalize('NFKD', name.lower()) if not unicodedata.combining(c))
    w = [SHORT.get(x, x) for x in re.split(r'[^a-z0-9]+', re.sub(r"['’.]", '', s)) if x]
    while len(w) > 1 and w[0] in SIDE: w.pop(0)
    while len(w) > 1 and w[-1] in SIDE: w.pop()
    if len(w) > 1 and w[-1] in KIND: w.pop()
    return ' '.join(w)

def find(src, work, part, parts):
    import duckdb
    q = duckdb.connect(); q.execute("set threads=2; set memory_limit='5GB'"); os.makedirs(work, exist_ok=True); t0 = time.time(); total = 0
    edges = sorted(v for (v,) in q.execute(f"select unnest(quantile_cont(x, [{','.join(str(i / 48) for i in range(1, 48))}])) from read_parquet('{src}/*.parquet')").fetchall())
    edges = [-181.0] + edges + [181.0]
    for b in range(part, len(edges) - 1, parts):
        out = f'{work}/c{b:02d}.npz'
        if os.path.exists(out): continue
        a, z = edges[b], edges[b + 1]
        t = q.execute(f"select n, g[10:] g, (octet_length(g) - 9) // 16 k from read_parquet('{src}/*.parquet') where x >= {a - .15} and x < {z} and octet_length(g) < 400000").to_arrow_table()
        n = t['n'].combine_chunks().dictionary_encode(); names = n.dictionary.to_pylist(); ids = n.indices.to_numpy(); k = t['k'].to_numpy().astype(np.int64)
        def raw(c):
            at = np.frombuffer(c.buffers()[1], np.int32 if str(c.type) == 'binary' else np.int64)[c.offset:]
            return np.frombuffer(c.buffers()[2], np.uint8)[at[0]:at[len(c)]]
        xy = np.concatenate([raw(c) for c in t['g'].chunks]).view(np.float64).reshape(-1, 2)
        assert len(xy) == k.sum(), (len(xy), k.sum())
        bases = {}; same = np.array([bases.setdefault(base(s), len(bases)) for s in names], np.int32)
        who = np.repeat(ids, k); ok = (xy[:, 0] >= a) & (xy[:, 0] < z); xy, who = xy[ok], who[ok]
        key = (np.round((xy[:, 0] + 180) * 1e6).astype(np.int64) << 28) | np.round((xy[:, 1] + 90) * 1e6).astype(np.int64)
        o = np.lexsort((who, key)); key, who = key[o], who[o]
        new = np.ones(len(key), bool); new[1:] = (key[1:] != key[:-1]) | (who[1:] != who[:-1]); key, who = key[new], who[new]
        # Every pair of different streets that share a point.
        P = []
        for d in (1, 2, 3):
            hit = np.flatnonzero((key[d:] == key[:-d]) & (same[who[d:]] != same[who[:-d]])); P.append(np.stack([who[hit], who[hit + d], key[hit] >> 28, key[hit] & ((1 << 28) - 1)], 1))
        P = np.concatenate(P)
        # Divided roads cross at up to four points: keep one per 150 meters or so.
        cell = np.stack([np.minimum(P[:, 0], P[:, 1]), np.maximum(P[:, 0], P[:, 1]), P[:, 2] // 2000, P[:, 3] // 1500], 1); _, one = np.unique(cell, axis=0, return_index=True); P = P[np.sort(one)]
        used = np.unique(P[:, :2]); back = np.full(len(names), -1, np.int64); back[used] = np.arange(len(used))
        np.savez(out, a=back[P[:, 0]].astype(np.int32), b=back[P[:, 1]].astype(np.int32), x=P[:, 2].astype(np.int64), y=P[:, 3].astype(np.int64), names=np.array('\n'.join(names[i].replace('\n', ' ') for i in used)))
        total += len(P); print(b, len(t), 'pieces', len(P), 'corners', round(time.time() - t0), 's', flush=True)
    print('done', part, total, flush=True)

if __name__ == '__main__' and sys.argv[1] == 'find': find(sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]))

def write(work, repo, out):
    import glob
    names, seen, A, B, X, Y = [], {}, [], [], [], []
    for f in sorted(glob.glob(f'{work}/c*.npz')):
        d = np.load(f); own = str(d['names']).split('\n'); to = np.array([seen.setdefault(n, len(seen)) for n in own], np.int64)
        A.append(to[d['a']]); B.append(to[d['b']]); X.append(np.round(d['x'] / 100).astype(np.int64) - 1800000); Y.append(np.round(d['y'] / 100).astype(np.int64) - 900000)
    names = list(seen); a, b, x, y = map(np.concatenate, (A, B, X, Y))
    tiles = []
    def cut(ix, n):
        if n == 1: tiles.append(ix); return
        h = np.ptp(y[ix]); w = np.ptp(x[ix]) * np.cos(np.radians(np.median(y[ix]) / 1e4)); v = y if h >= w else x
        l = n // 2 if n % 2 == 0 else 1; at = len(ix) * l // n; o = np.argpartition(v[ix], at); cut(ix[o[:at]], l); cut(ix[o[at:]], n - l)
    cut(np.arange(len(a)), 768)
    os.makedirs(out, exist_ok=True); box, bins = [], []
    for ix in tiles:
        # The street with more corners comes first, so its corners sit together in the file.
        s, n = np.unique(np.concatenate([a[ix], b[ix]]), return_counts=True); rank = np.empty(len(s), np.int64); rank[np.argsort(-n, kind='stable')] = np.arange(len(s))
        p, q = rank[np.searchsorted(s, a[ix])], rank[np.searchsorted(s, b[ix])]; p, q = np.minimum(p, q), np.maximum(p, q)
        o = np.lexsort((x[ix], y[ix], p)); own = s[np.argsort(-n, kind='stable')]
        d = lambda v: np.diff(v[o], prepend=0).tolist()
        bins.append(gzip.compress(json.dumps(dict(s='\n'.join(names[i] for i in own), a=d(p), b=q[o].tolist(), y=d(y[ix]), x=d(x[ix])), separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
        box += [int(y[ix].min()), int(x[ix].min()), int(y[ix].max()), int(x[ix].max())]
    v = hashlib.sha256(b''.join(bins)).hexdigest()[:10]
    for i, z in enumerate(bins): open(f'{out}/poi-w-c-{i}.bin', 'wb').write(z)
    open(f'{repo}/poi-c.bin', 'wb').write(gzip.compress(json.dumps(dict(v=v, box=box), separators=(',', ':')).encode(), 9, mtime=0))
    print(len(a), 'corners', len(names), 'streets', len(bins), 'files', round(sum(map(len, bins)) / 1e6, 1), 'MB, largest', max(map(len, bins)))

if __name__ == '__main__' and sys.argv[1] == 'write': write(*sys.argv[2:5])
