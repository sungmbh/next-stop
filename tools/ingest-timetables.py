#!/usr/bin/env python3
"""Turns an agency's GTFS zip into the compact timetable the app reads (same layout as sf-muni.bin).
Usage: python3 ingest.py feed.zip out.bin [--caltrain]"""
import csv, gzip, io, json, re, sys, zipfile
from datetime import date, timedelta

def main(src, out, caltrain=False):
    z = zipfile.ZipFile(src)
    def rows(name):
        if name not in z.namelist():
            return
        for r in csv.DictReader(io.TextIOWrapper(z.open(name), 'utf-8-sig')):
            yield {k.strip(): (v or '').strip() for k, v in r.items() if k}
    today = date.today()
    first_day, last_day = (today - timedelta(2)).strftime('%Y%m%d'), (today + timedelta(200)).strftime('%Y%m%d')
    days = 'monday tuesday wednesday thursday friday saturday sunday'.split()
    calendar, exceptions = {}, {}
    for r in rows('calendar.txt'):
        if r['end_date'] >= first_day and r['start_date'] <= last_day:
            calendar[r['service_id']] = [{d: int(r[d]) for d in days}, r['start_date'], r['end_date']]
    for r in rows('calendar_dates.txt'):
        if first_day <= r['date'] <= last_day:
            exceptions.setdefault(r['service_id'], {})[r['date']] = int(r['exception_type'])
    live = set(calendar) | {s for s, d in exceptions.items() if 1 in d.values()}
    calendar = {s: v for s, v in calendar.items() if s in live}
    exceptions = {s: v for s, v in exceptions.items() if s in live}

    routes = {}
    for r in rows('routes.txt'):
        label = r.get('route_short_name') or r.get('route_long_name') or r['route_id']
        if caltrain:
            label = re.sub(r'\s+(Weekday|Weekend)$', '', label)
        color = r.get('route_color', '')
        routes[r['route_id']] = [label, int(r.get('route_type') or 3)] + ([color] if re.fullmatch('[0-9a-fA-F]{6}', color) else [])

    trips = {r['trip_id']: r for r in rows('trips.txt') if r['service_id'] in live}
    times = {}
    for r in rows('stop_times.txt'):
        if r['trip_id'] in trips:
            times.setdefault(r['trip_id'], []).append((int(r['stop_sequence']), r['stop_id'], r['arrival_time'], r['departure_time'], r.get('pickup_type') != '1', r.get('drop_off_type') != '1', r.get('stop_headsign', '')))
    seconds = lambda t: sum(int(x) * m for x, m in zip(t.split(':'), (3600, 60, 1))) if t else None
    frequencies = {}
    for r in rows('frequencies.txt'):
        frequencies.setdefault(r['trip_id'], []).append((seconds(r['start_time']), seconds(r['end_time']), int(r['headway_secs'])))

    patterns, seen, index, used = [], {}, {}, set()
    for tid, list_ in times.items():
        list_.sort()
        if len(list_) < 2:
            continue
        ev = [[seconds(a) if a else seconds(d), seconds(d) if d else seconds(a)] for _, _, a, d, *_ in list_]
        known = [i for i, e in enumerate(ev) if e[0] is not None]
        if not known or known[0] != 0 or known[-1] != len(ev) - 1:
            continue
        for a, b in zip(known, known[1:]):  # stops between timed ones are spread evenly
            for i in range(a + 1, b):
                t = round(ev[a][1] + (ev[b][0] - ev[a][1]) * (i - a) / (b - a))
                ev[i] = [t, t]
        trip = trips[tid]
        head = trip.get('trip_headsign') or list_[0][6]
        stops = [[s[1], s[4], s[5]] for s in list_]
        key = json.dumps([trip['route_id'], trip.get('direction_id', ''), head, stops])
        if key not in seen:
            seen[key] = len(patterns)
            patterns.append([trip['route_id'], trip.get('direction_id', ''), head, stops])
        used.update(s[1] for s in list_)
        start = ev[0][1] if tid in frequencies else ev[0][0]  # headway starts count from the first departure
        offsets = [t - start for e in ev for t in e]
        entry = lambda begin: [seen[key], trip['service_id'], [s[0] for s in list_], begin, offsets]
        if tid in frequencies:
            for a, b, step in frequencies[tid]:
                for begin in range(a, b, step):
                    index[f'{tid}@{begin}'] = entry(begin)
        else:
            index[tid] = entry(start)

    stops = {}
    for r in rows('stops.txt'):
        if r['stop_id'] in used:
            name = r['stop_name']
            if caltrain:
                name = re.sub(r'\s+(Northbound|Southbound)$', '', name)
            stops[r['stop_id']] = [name, round(float(r['stop_lat']), 6), round(float(r['stop_lon']), 6), r['stop_id']]
    if not patterns[0][2] or any(not p[2] for p in patterns):
        for p in patterns:
            p[2] = p[2] or stops[p[3][-1][0]][0]
    used_routes = {p[0] for p in patterns}
    data = {'stops': stops, 'routes': {k: v for k, v in routes.items() if k in used_routes}, 'patterns': patterns, 'tripIndex': index, 'calendar': calendar, 'exceptions': exceptions}
    open(out, 'wb').write(gzip.compress(json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
    lats, lons = [s[1] for s in stops.values()], [s[2] for s in stops.values()]
    ends = [c[2] for c in calendar.values()] + [d for e in exceptions.values() for d in e]
    print(out, 'stops', len(stops), 'trips', len(index), 'bytes', len(open(out, 'rb').read()), 'box', [round(min(lats), 3), round(max(lats), 3), round(min(lons), 3), round(max(lons), 3)], 'ends', max(ends))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], '--caltrain' in sys.argv)
