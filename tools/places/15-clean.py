# Cleans the big place files that only live on the site, with the same rules as tools/clean-places.py.
#   python3 15-clean.py rows  <in.jsonl> <out.jsonl>         rows for step 13; run it before that step
#   python3 15-clean.py world <folder> <new folder> <repo>   the poi-w files (0.bin, 1.bin ...) and poi-w.bin
#   python3 15-clean.py names <folder> <new folder> <repo>   the poi-n files (0.bin, 1.bin ...) and poi-n.bin
# "world" and "names" write only the files that change, and list them in changed.json as {number: [places, sha256, bytes]}.
# Then raise the number after "?v=" where the index is loaded: area.mjs, names.mjs or more.mjs and stations.mjs.
import bisect, collections as C, gzip, hashlib, importlib.util, json, os, re, sys, unicodedata
from multiprocessing import Pool
spec = importlib.util.spec_from_file_location('clean', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'clean-places.py'))
rules = importlib.util.module_from_spec(spec); sys.dont_write_bytecode = True; spec.loader.exec_module(rules)
SEEN = ('seen', 'no name', 'marked closed', 'duplicate')
read = lambda p: json.loads(gzip.open(p).read())
def write(p, d):
    b = gzip.compress(json.dumps(d, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0)
    with open(p, 'wb') as f: f.write(b)
    return b
def gone(n, c):
    if rules.CLOSED.search(n): c['marked closed'] += 1; return True
    if rules.EMPTY.match(n) or not any(x.isalnum() for x in unicodedata.normalize('NFKD', n)): c['no name'] += 1; return True

def rows(src, out):
    c, seen, keep = C.Counter(), C.defaultdict(list), []
    for l in open(src):
        p = json.loads(l); q = [*(rules.text(x or '', c) for x in p[:3]), *p[3:]]
        if gone(q[0], c) or q[1] and rules.CLOSED.search(q[1]): continue
        k = (q[0].casefold(), q[1].casefold(), q[5])
        if any(abs(a - q[3]) <= 40 and abs(b - q[4]) <= 40 and not (s and q[2] and s != q[2]) for a, b, s in seen[k]): c['duplicate'] += 1; continue
        seen[k].append((q[3], q[4], q[2])); keep.append(q)
    with open(out, 'w') as f: f.write(''.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) + '\n' for x in keep))
    print(len(keep), 'places left;', dict(c))

def world_file(a):
    n, src, out = a; d = read(f'{src}/{n}.bin'); o, c = rules.clean(d)
    if o is None or not any(c.get(k) for k in SEEN): return n, None, 0, c
    b = write(f'{out}/{n}.bin', o); return n, [len(o['lat']), hashlib.sha256(b).hexdigest(), len(b)], len(d['lat']) - len(o['lat']), c

def name_key(s):  # nameKey() in names.mjs
    k = ''.join(c for c in unicodedata.normalize('NFKD', s).lower() if unicodedata.category(c)[0] != 'M'); k = re.sub("['’.]", '', k)
    k = ' '.join(''.join(c if unicodedata.category(c)[0] in 'LN' else ' ' for c in k).split()); k = k[4:] if k.startswith('the ') else k
    return ' '.join(w for w in k.split(' ') if w != 'and') or k
def name_rows(p, c, moved):
    d = read(p); a = o = 0; keep = []
    for n, s, x, y, k in zip(d['n'].split('\n'), d['s'].split('\n'), d['a'], d['o'], d['k']):
        a += x; o += y; q = rules.text(n, c)
        if not gone(q, c): (keep if name_key(q) == name_key(n) else moved).append((q, rules.text(s, c), a, o, d['kinds'][k]))
    return keep
def name_look(a):
    i, src = a; c, moved = C.Counter(), []; name_rows(f'{src}/{i}.bin', c, moved); return i, any(c.get(k) for k in SEEN), moved, c
def name_file(a):
    i, src, out, add = a; keep = name_rows(f'{src}/{i}.bin', C.Counter(), [])
    if add: keep = sorted(keep + add, key=lambda r: name_key(r[0]))
    K, A, O, a, o = {}, [], [], 0, 0
    for r in keep: A.append(r[2] - a); O.append(r[3] - o); a, o = r[2], r[3]
    d = {'n': '\n'.join(r[0] for r in keep), 's': '\n'.join(r[1] for r in keep), 'a': A, 'o': O, 'k': [K.setdefault(r[4], len(K)) for r in keep]}; d['kinds'] = list(K)
    b = write(f'{out}/{i}.bin', d); return i, [len(keep), hashlib.sha256(b).hexdigest(), len(b)], name_key(keep[0][0])

def finish(name, index, changed, out, repo, total):
    json.dump(changed, open(f'{out}/changed.json', 'w'))
    index['v'] = hashlib.sha256((index['v'] + ''.join(f'{n}{changed[n][1]}' for n in sorted(changed))).encode()).hexdigest()[:12]
    write(f'{repo}/{name}', index); print(name, index['v'], index['places'], 'places;', len(changed), 'files changed;', round(sum(x[2] for x in changed.values()) / 1e6), 'MB;', dict(total))

def main():
    mode, src, out = sys.argv[1:4]
    if mode == 'rows': return rows(src, out)
    repo = sys.argv[4]; os.makedirs(out, exist_ok=True); changed, total = {}, C.Counter()
    with Pool() as pool:
        if mode == 'world':
            index = read(f'{repo}/poi-w.bin')
            for n, x, less, c in pool.imap_unordered(world_file, [(n, src, out) for n in range(index['files'])], 16):
                total += c
                if not x: continue
                changed[n] = x; index['places'] -= less
                for t in (index['first'], index['more']):
                    if t['from'] <= n < t['from'] + len(t['kb']): t['kb'][n - t['from']] = max(1, round(x[2] / 1024))
            finish('poi-w.bin', index, changed, out, repo, total)
        elif mode == 'names':
            index = read(f'{repo}/poi-n.bin'); first = index['first']; dirty, add = set(), C.defaultdict(list)
            for i, d, moved, c in pool.imap_unordered(name_look, [(i, src) for i in range(len(first))], 16):
                total += c
                if d: dirty.add(i)
                for r in moved: add[max(0, bisect.bisect_right(first, name_key(r[0])) - 1)].append(r)
            old = list(first)
            for i, x, k in pool.imap_unordered(name_file, [(i, src, out, add.get(i)) for i in sorted(dirty | set(add))], 8): changed[i] = x; first[i] = k if k != old[i] else old[i]
            index['places'] -= total['marked closed'] + total['no name']; finish('poi-n.bin', index, changed, out, repo, total)

if __name__ == '__main__': main()
