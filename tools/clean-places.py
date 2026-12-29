#!/usr/bin/env python3
# Cleans the city place lists (poi-places-<city>-<n>.bin). Run it after every data build:
#   python3 tools/clean-places.py          fixes the files in place
#   python3 tools/clean-places.py --check  changes nothing, exits 1 if anything still needs cleaning
import collections, glob, gzip, html, json, os, re, sys, unicodedata
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CLOSED = re.compile(r'permanently\s+closed|closed\s+permanently|[(\[（【]\s*(?:now\s+)?closed\s*[)\]）】]|永久歇業|已歇業|已歇业|已停業|已停业|已结业|已結業|已倒閉|結束營業|结束营业|[(（]\s*歇業\s*[)）]|^歇業$'
    r'|^[(（【\[]?閉店[)）】\]]|[(（【\[][^()（）【】\[\]]*閉店[)）】\]]$|【[^【】]*閉店】$|[(（\[]폐[업점][)）\]]'
    r'|dauerhaft\s+geschlossen|\(geschlossen\)|(?:définitivement\s+fermée?s?|fermée?s?\s+définitivement)|\(fermée?\)|cerrad[oa]\s+(?:permanente|definitiva)(?:mente)?|permanentemente\s+cerrad[oa]|\(cerrad[oa]\)'
    r'|permanentemente\s+fechad[oa]|fechad[oa]\s+(?:permanente|definitiva)mente|\(fechad[oa]\)|chius[oa]\s+definitivamente|definitivamente\s+chius[oa]|\(chius[oa]\)|(?:permanent|definitief)\s+gesloten|\(gesloten\)|\(закрыт[оа]?\)|zamknięte\s+na\s+stałe|\(ปิดกิจการ\)', re.I)
EMPTY = re.compile(r'^(?:null|undefined|no name|untitled|test(?:ing)?|asdf+|#?n/a)$', re.I)

# One text in another alphabet's bytes: "GalerÃ\xada", "KÃ¼ste", "SzkoĹ\x82a". Only what reads as proper UTF-8 again is changed.
def tables():
    out = []
    for name in ('cp1252', 'cp1250'):
        t = {}
        for b in range(128, 256):
            t[chr(b)] = b if b < 160 or name == 'cp1252' else t.get(chr(b))
            try: t[bytes([b]).decode(name)] = b
            except UnicodeError: pass
        out.append({k: v for k, v in t.items() if v is not None})
    return out
TABLES = tables()
LEADS = re.compile('[\u00c3\u00c2\u00cc\u00c4\u00c5\u00ce\u00cf\u00d0\u00d1\u00e2\u00e3\u00e4-\u00ef\u0139\u0102\u0118\u0147\u010e\u0110][^\x00-\x7f]')
RUN = re.compile('[^\x00-\x7f]+')
def unscramble(s):
    def fix(m):
        run = m.group()
        for t in TABLES:
            if not all(c in t for c in run): continue
            try: out = bytes(t[c] for c in run).decode('utf-8')
            except UnicodeError: continue
            if all(unicodedata.category(c)[0] in 'LMPSN' or c in '\u200c\u200d\u200b\u00a0\ufe0f' for c in out): return out
        return run
    return RUN.sub(fix, s) if LEADS.search(s) else s

ENTITY = re.compile(r'&(?:amp|quot|apos|lt|gt|nbsp|#\d{2,6}|#x[\da-f]{2,5})(?:;|(?![\w;]))|&[a-z]{2,8}\d?;', re.I)
TAG = re.compile(r'</?(?:i|b|br|p|u|em|strong|span|div|font|sup|sub|h[1-6])\s*/?>', re.I)
C1 = {chr(b): bytes([b]).decode('cp1252') for b in range(128, 160) if b not in (129, 141, 143, 144, 157)}
# Burmese, Khmer, Lao and Thai mark where words end with a zero-width space; Persian needs its zero-width joiners.
SPACED = re.compile('[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]')
def text(s, count):
    if not s or s.isascii() and '&' not in s and '<' not in s and '  ' not in s and s.strip() == s and s.isprintable(): return s
    before = s
    if '&' in s:
        s = re.sub(r"&apos;? S\b", "'s", s, flags=re.I); s = re.sub(r'&apos (?=[A-Z])', "'", s, flags=re.I)
        s = re.sub(r'(?<=\w)&amp;? (?=\w)', '&', s)
        for _ in range(2): s = ENTITY.sub(lambda m: html.unescape(m.group().rstrip(';') + ';'), s)
    if '<' in s: s = TAG.sub(' ', s)
    s = unscramble(unscramble(s))
    keep = '\u200c\u200d' + ('\u200b' if SPACED.search(s) else '')
    s = ''.join(C1.get(c, c) for c in s)
    s = ''.join(c for c in s if c in keep or (c != '\ufffd' and unicodedata.category(c) not in ('Cc', 'Cf', 'Co', 'Cn')))
    s = re.sub(' {2,}', ' ', s).strip(' \u200b\u200c')
    if s != before:
        count['text fixed'] += 1
        # Spaces at the ends can't be seen, so on their own they are no reason to write a big file again.
        if re.sub(' +', ' ', before).strip(' \u200b\u200c\u200e\u200f') != s: count['seen'] += 1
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
        if not any(c.isalnum() for c in unicodedata.normalize('NFKD', names[i])) or EMPTY.match(names[i]): count['no name'] += 1; continue
        if CLOSED.search(names[i]): count['marked closed'] += 1; continue
        if i < len(english) and CLOSED.search(english[i]): count['marked closed'] += 1; continue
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
