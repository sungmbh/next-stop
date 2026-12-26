#!/usr/bin/env python3
"""Builds poi-tc-bus.bin, the Taichung bus and MRT timetable, from TDX (tdx.transportdata.tw) answers saved as JSON:
route.json, sor.json (StopOfRoute), sch.json (Schedule) and eta.json (EstimatedTimeOfArrival) for City/Taichung,
and mrt_line.json, mrt_st.json, mrt_tt.json (S2STravelTime), mrt_freq.json (Frequency) for Metro TMRT.
TDX publishes departure times from the first stop only, so times at later stops are estimates: from how long
buses were predicted to take between stops when the data was saved, else from the distance.
Usage: python3 tools/ingest-taichung-bus.py <folder>. The TDX key is only used to download, never stored here."""
import collections, gzip, json, math, re, statistics, sys, datetime

folder = sys.argv[1]
load = lambda n: json.load(open(f'{folder}/{n}.json', encoding='utf-8'))
def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 101500)
def seconds(t):
    h, m = t.split(':')[:2]
    return int(h) * 3600 + int(m) * 60
DAYS = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split()
def mask(day):
    return sum(1 << i for i, d in enumerate(DAYS) if day.get(d))
name = lambda n: (n.get('En') or n.get('Zh_tw') or '').strip()

stops, patterns, routes, order = {}, [], {}, {}
sor = load('sor')
runs = collections.defaultdict(list)
for e in load('eta'):
    if e.get('EstimateTime') is not None and e.get('PlateNumb') not in (None, '', '-1'):
        runs[(e['SubRouteUID'], e['Direction'], e['PlateNumb'])].append((e.get('StopSequence'), e['StopUID'], e['EstimateTime']))
seen = collections.defaultdict(list)
for rows in runs.values():
    rows.sort()
    for a, b in zip(rows, rows[1:]):
        if b[0] == a[0] + 1 and 0 < b[2] - a[2] < 1200:
            seen[(a[1], b[1])].append(b[2] - a[2])
used = measured = 0
for r in sor:
    rows = sorted(r['Stops'], key=lambda s: s['StopSequence'])
    if len(rows) < 2:
        continue
    for s in rows:
        p = s['StopPosition']
        stops[s['StopUID']] = [name(s['StopName']), round(p['PositionLat'], 5), round(p['PositionLon'], 5), s['StopName'].get('Zh_tw', '')]
    at, offsets = 0, [0]
    for a, b in zip(rows, rows[1:]):
        x, y = stops[a['StopUID']], stops[b['StopUID']]
        far = metres(x[1:3], y[1:3])
        got = seen.get((a['StopUID'], b['StopUID']))
        used += 1
        if got and statistics.median(got) >= far / 17:
            dt = statistics.median(got); measured += 1
        else:
            dt = far * 1.25 / 5.0 + 15
        at += max(20, round(dt))
        offsets.append(at)
    routes[r['RouteUID']] = [r['RouteName']['Zh_tw'] if not r['RouteName'].get('En') else r['RouteName']['En'], 3]
    order.setdefault((r['SubRouteUID'], r['Direction']), len(patterns))
    patterns.append([r['RouteUID'], str(r['Direction']), stops[rows[-1]['StopUID']][0], [s['StopUID'] for s in rows], f"{r['SubRouteUID']}|{r['Direction']}", offsets])

trips = set()
for r in load('sch'):
    p = order.get((r['SubRouteUID'], r['Direction']))
    if p is None:
        continue
    for t in r.get('Timetables') or []:
        first = min(t['StopTimes'], key=lambda s: s['StopSequence'])
        if first.get('DepartureTime') and first['StopSequence'] == 1 and t.get('ServiceDay'):
            trips.add((p, mask(t['ServiceDay']), seconds(first['DepartureTime'])))
    for f in r.get('Frequencys') or []:
        at, end = seconds(f['StartTime']), seconds(f['EndTime'])
        step = max(5, (f['MinHeadwayMins'] + f['MaxHeadwayMins']) / 2) * 60
        while at < end:
            trips.add((p, mask(f['ServiceDay']), int(at))); at += step

# The MRT Green Line, both directions.
line = load('mrt_line')[0]
where = {s['StationID']: s for s in load('mrt_st')}
ids = [s['StationID'] for s in sorted(line['Stations'], key=lambda s: s['Sequence'])]
for i in ids:
    s = where[i]; p = s['StationPosition']
    stops['TMRT-' + i] = [name(s['StationName']) + ' MRT', round(p['PositionLat'], 5), round(p['PositionLon'], 5), s['StationName']['Zh_tw']]
routes['TMRT-G'] = ['Green Line', 1]
ride = {}
for r in load('mrt_tt'):
    for t in r['TravelTimes']:
        ride[(t['FromStationID'], t['ToStationID'])] = t['RunTime'] + t.get('StopTime', 0)
freq = load('mrt_freq')
for direction, seq in enumerate((ids, ids[::-1])):
    offsets = [0]
    for a, b in zip(seq, seq[1:]):
        offsets.append(offsets[-1] + (ride.get((a, b)) or ride.get((b, a)) or 120))
    p = len(patterns)
    patterns.append(['TMRT-G', str(direction), stops['TMRT-' + seq[-1]][0], ['TMRT-' + i for i in seq], '', offsets])
    for f in freq:
        if f['RouteID'] != freq[0]['RouteID']:
            continue
        for h in f['Headways']:
            at, end = seconds(h['StartTime']), seconds(h['EndTime'])
            step = (h['MinHeadwayMins'] + h['MaxHeadwayMins']) / 2 * 60
            while at < end:
                trips.add((p, mask(f['ServiceDay']), int(at))); at += step

data = {'built': datetime.date.today().isoformat(), 'stops': stops, 'routes': routes, 'patterns': patterns, 'trips': sorted(trips)}
with open('poi-tc-bus.bin', 'wb') as out:
    out.write(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))
print(len(stops), 'stops', len(patterns), 'patterns', len(trips), 'trips; stop-to-stop times measured', measured, 'of', used)
