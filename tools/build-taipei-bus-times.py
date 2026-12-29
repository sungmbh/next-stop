"""The city's published bus timetable for Taipei, lined up with the bus lines in taipei.bin.

python3 tools/build-taipei-bus-times.py <folder with the city's files> <repo> [shifts.json]

The folder needs GetTimeTable.gz, GetSemiTimeTable.gz, GetRoute.gz and GetPathDetail.gz from
https://tcgbusfs.blob.core.windows.net/blobbus/. The city lists when a bus leaves the first stop, either as exact
times or as "every 5 to 15 minutes" between two times. The bus then runs out and back, so the way back starts after
the ride out. shifts.json holds minutes to add for lines where the live feed shows the way back starts sooner or later.

Writes poi-tp-times.bin: {v, paths}, in the order of bus.paths. Each path has a list of [start, exact, bands]:
start is how many minutes after leaving the first stop the bus is at this path's first stop, exact is
[[days, [minutes after midnight, as steps]]] and bands is [[days, from, to, minutes between buses]].
days is a sum of bits, Monday 1 to Sunday 64. Rebuild it when taipei.bin changes, and every few months.
"""
import collections as C, datetime, gzip, json, math, sys

def load(p): return json.loads(gzip.open(p).read())
def main():
    src, repo = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
    shifts = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
    rows = lambda n: load(src + n + '.gz')['BusInfo']
    bus = load(repo + 'taipei.bin')['bus']; stops = bus['stops']
    order = C.defaultdict(list)
    for x in rows('GetPathDetail'):
        if x['type'] == '0': order[x['pathAttributeId']].append((x['sequenceNo'], x['stopId']))
    order = {k: [s for _, s in sorted(v)] for k, v in order.items()}
    variants = C.defaultdict(list)
    for x in rows('GetRoute'):
        if x['pathAttributeId'] not in variants[x['Id']]: variants[x['Id']].append(x['pathAttributeId'])
    minute = lambda t: int(t[:2]) * 60 + int(t[2:])
    bit = lambda v: 1 << (int(v) + 5) % 7  # the city counts Sunday as 1
    exact, bands = C.defaultdict(C.Counter), C.defaultdict(C.Counter)
    for x in rows('GetTimeTable'):
        if x['DateType'] == '0': exact[x['PathAttributeId']][minute(x['DepartureTime'])] |= bit(x['DateValue'])
    for x in rows('GetSemiTimeTable'):
        a, b = sorted((int(x['LowHeadway'] or 0), int(x['LongHeadway'] or 0)))
        if x['DateType'] == '0' and b: bands[x['PathAttributeId']][(minute(x['StartTime']), minute(x['EndTime']), round(((a or b) + b) / 2))] |= bit(x['DateValue'])
    def far(a, b):
        a, b = stops.get(str(a)), stops.get(str(b))
        return math.hypot((a[1] - b[1]) * 111195, (a[2] - b[2]) * 111195 * math.cos(math.radians(a[1]))) if a and b else 0
    def clock(seq):  # the same pace as busPace in tp.mjs
        out = [0]
        for a, b in zip(seq, seq[1:]): out.append(out[-1] + far(a, b) * 1.21 / 1000 * 1.88 + .77)
        return out
    done, timed = [], 0
    for n, (route, label, toward, seq) in enumerate(bus['paths']):
        found = []
        for k in variants[route]:
            if not exact.get(k) and not bands.get(k): continue
            ids = order.get(k, []); at = {}
            for i, s in enumerate(ids): at.setdefault(s, i)
            on = [(i, at[s]) for i, s in enumerate(seq) if s in at]
            if len(on) < .8 * len(seq) or on[0][0] > 3: continue
            t, (i, j) = clock(ids), on[0]
            start = max(0, t[j] - clock(seq)[i])
            if j > 3: start = max(0, start + shifts.get(f'{route}|{k}', 0))
            by = C.defaultdict(list)
            for m, days in sorted(exact[k].items()): by[days].append(m)
            found.append([round(start), [[d, [b - a for a, b in zip([0] + v, v)]] for d, v in by.items()], [[d, a, b, h] for (a, b, h), d in sorted(bands[k].items())]])
        timed += bool(found); done.append(found or 0)
    raw = json.dumps({'v': datetime.date.today().isoformat(), 'paths': done}, separators=(',', ':')).encode()
    open(repo + 'poi-tp-times.bin', 'wb').write(gzip.compress(raw, 9, mtime=0))
    print(timed, 'of', len(done), 'paths have times')
if __name__ == '__main__': main()
