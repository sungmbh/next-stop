#!/usr/bin/env python3
# Street corners and named trails for the whole Bay Area, from OpenStreetMap (ODbL), so "University Ave and Shattuck"
# and "Dipsea trailhead" are found outside San Francisco too. Writes poi-x-sf.bin and poi-trail-sf.bin.
#   python3 tools/build-bayarea-osm.py <work folder> <repo folder>
import collections, gzip, json, math, os, subprocess, sys, time
work, out = sys.argv[1], sys.argv[2]
os.makedirs(work, exist_ok=True)
API = 'https://overpass-api.de/api/interpreter'
def fetch(name, query):
    path = f'{work}/{name}.json'
    for wait in (0, 20, 40, 60):
        try: return json.load(open(path))['elements']
        except (OSError, ValueError): pass
        time.sleep(wait)
        subprocess.run(['curl', '-s', '-m', '200', '--compressed', '-A', 'next-stop-build', '--data-urlencode', 'data=' + query, API, '-o', path], check=False)
    return json.load(open(path))['elements']
ROADS = '^(motorway_link|trunk|primary|secondary|tertiary|residential|unclassified|living_street|pedestrian)$'
streets = []
boxes = [(a, b) for a in [(37.10, 37.42), (37.42, 37.72), (37.72, 38.02), (38.02, 38.40)] for b in [(-122.65, -122.20), (-122.20, -121.70)]]
for i, (a, b) in enumerate(boxes):
    streets += fetch(f'st{i}', f'[out:json][timeout:180][maxsize:1000000000];way["highway"~"{ROADS}"]["name"]({a[0]},{b[0]},{a[1]},{b[1]});out tags geom qt;')
trails = fetch('trails', '[out:json][timeout:90];(way["highway"~"^(path|footway|track|bridleway|cycleway|steps)$"]["name"~"Trail|Falls"](36.9,-123.1,38.9,-121.5);node["highway"="trailhead"](36.9,-123.1,38.9,-121.5);node["waterway"="waterfall"]["name"](36.9,-123.1,38.9,-121.5););out tags geom;')
assert len(streets) > 150000 and len(trails) > 5000, 'the download looks cut short'
def apart(a, b): return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 88000)
def save(name, data):
    with open(f'{out}/{name}', 'wb') as f: f.write(gzip.compress(json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
    print(name, os.path.getsize(f'{out}/{name}'))

# Corners: points that two differently named streets share.
at = collections.defaultdict(set)
for w in streets:
    for p in w.get('geometry', []): at[(p['lat'], p['lon'])].add(w['tags']['name'])
pairs = collections.defaultdict(list)
for p, names in at.items():
    if 1 < len(names) < 6:
        n = sorted(names)
        for i in range(len(n)):
            for j in range(i + 1, len(n)): pairs[(n[i], n[j])].append(p)
index, rows = {}, []
for (a, b), pts in sorted(pairs.items()):
    groups = []
    for p in sorted(pts):
        g = next((g for g in groups if apart(g[0], p) < 200), None)
        if g: g.append(p)
        else: groups.append([p])
    for g in groups:
        for n in (a, b): index.setdefault(n, len(index))
        rows += [index[a], index[b], round(sum(p[0] for p in g) / len(g) * 1e5), round(sum(p[1] for p in g) / len(g) * 1e5)]
save('poi-x-sf.bin', {'s': list(index), 'x': rows})

# Trails: one entry for each separate stretch of a name, at its road end nearest San Francisco.
roads = {(round(p[0] * 2000), round(p[1] * 2000)) for p in at}
for w in streets:
    for p in w.get('geometry', []): roads.add((round(p['lat'] * 2000), round(p['lon'] * 2000)))
def by_road(p):
    x, y = round(p[0] * 2000), round(p[1] * 2000)
    return any((x + i, y + j) in roads for i in (-1, 0, 1) for j in (-1, 0, 1))
named, found = collections.defaultdict(list), []
for e in trails:
    t = e.get('tags', {}); name = t.get('name', '')
    if e['type'] == 'node':
        if name: found.append([name, round(e['lat'], 5), round(e['lon'], 5), 1 if t.get('highway') == 'trailhead' else 2])
    elif e.get('geometry'): named[name].append([(p['lat'], p['lon']) for p in e['geometry']])
SF = (37.7749, -122.4194)
for name, ways in named.items():
    groups = []
    for w in ways:
        near = [g for g in groups if any(apart(p, q) < 600 for p in (w[0], w[-1]) for v in g for q in (v[0], v[-1], v[len(v) // 2]))]
        merged = [w] + [v for g in near for v in g]
        groups = [g for g in groups if all(g is not n for n in near)] + [merged]
    for g in groups:
        ends = [p for w in g for p in (w[0], w[-1])]
        best = min(ends, key=lambda p: (not by_road(p), apart(p, SF)))
        found.append([name, round(best[0], 5), round(best[1], 5), 0])
save('poi-trail-sf.bin', sorted(found))
print(len(rows) // 4, 'corners', len(found), 'trails')
