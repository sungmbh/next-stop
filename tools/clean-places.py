#!/usr/bin/env python3
# Cleans the city place lists (poi-places-<city>-<n>.bin). Run it after every data build:
#   python3 tools/clean-places.py          fixes the files in place
#   python3 tools/clean-places.py --check  changes nothing, exits 1 if anything still needs cleaning
import collections, glob, gzip, html, json, os, re, sys, unicodedata
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CLOSED = re.compile(r'permanently\s+closed|永久歇業|已歇業|已停業|結束營業|[(（]\s*歇業\s*[)）]', re.I)

def text(s, count):
    before = s
    if '&' in s: s = html.unescape(s)
    # UTF-8 that was read as Latin-1, like "GalerÃ\xada".
    if re.search('[Ãìêëí][\x80-\xbf]', s):
        try: s = s.encode('latin-1').decode('utf-8')
        except UnicodeError: pass
    s = ''.join(c for c in s if c == '\u200d' or (c != '\ufffd' and unicodedata.category(c) not in ('Cc', 'Cf', 'Co', 'Cn')))
    s = ' '.join(s.split(' ')).strip() if '  ' not in s else re.sub(' {2,}', ' ', s).strip()
    if s != before: count['text fixed'] += 1
    return s

def clean(d):
    count = collections.Counter()
    size = len(d['lat'])
    names, english = d['names'].split('\n'), d['english'].split('\n')
    street = d['street'].split('\n') if d.get('street') else None
    lat, lon, la, lo = [], [], 0, 0
    for a, b in zip(d['lat'], d['lon']):
        la += a; lo += b; lat.append(la); lon.append(lo)
    rank = {'0': 0, '2': 1, '1': 2}
    keep, seen = [], collections.defaultdict(list)
    for i in range(size):
        names[i] = text(names[i], count)
        if i < len(english): english[i] = text(english[i], count)
        if street and i < len(street): street[i] = text(street[i], count)
        if not any(c.isalnum() for c in names[i]): count['no name'] += 1; continue
        if CLOSED.search(names[i]): count['marked closed'] += 1; continue
        # The same listing twice: same name and type within about 40 meters, and no second address to lose.
        key = (names[i].casefold(), (english[i] if i < len(english) else '').casefold(), d['kind'][i])
        for k, j in enumerate(seen[key]):
            if abs(lat[i] - lat[j]) <= 40 and abs(lon[i] - lon[j]) <= 40:
                a, b = (street[i], street[j]) if street else ('', '')
                if a and b and a.casefold() != b.casefold(): continue
                count['duplicate'] += 1
                if (rank[d['weak'][i]], not a) < (rank[d['weak'][j]], not b):
                    keep[keep.index(j)] = i; seen[key][k] = i
                break
        else:
            keep.append(i); seen[key].append(i)
    keep.sort()
    if not count: return None, count
    out = dict(d)
    out['names'] = '\n'.join(names[i] for i in keep)
    out['english'] = '\n'.join(english[i] if i < len(english) else '' for i in keep)
    if street: out['street'] = '\n'.join(street[i] if i < len(street) else '' for i in keep)
    out['kind'] = [d['kind'][i] for i in keep]
    out['weak'] = ''.join(d['weak'][i] for i in keep)
    for field, v in (('lat', lat), ('lon', lon)):
        out[field] = [v[i] - (v[keep[n - 1]] if n else 0) for n, i in enumerate(keep)]
    return out, count

def main():
    check = '--check' in sys.argv
    total, rows, dirty = collections.Counter(), 0, []
    for path in sorted(glob.glob(os.path.join(root, 'poi-places-*.bin'))):
        d = json.loads(gzip.open(path).read())
        out, count = clean(d)
        rows += len(d['lat']); total += count
        if out is None: continue
        dirty.append(os.path.basename(path))
        if not check:
            with open(path, 'wb') as f:
                f.write(gzip.compress(json.dumps(out, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
    assert rows, 'no place files found'
    print(rows, 'places checked;', dict(total) or 'all clean')
    if check and dirty: print('NEEDS CLEANING', ' '.join(dirty)); sys.exit(1)

if __name__ == '__main__': main()
