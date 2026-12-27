#!/usr/bin/env python3
# World-famous places (Wikidata, CC0), so "Space Needle" or "Grand Central Terminal" is found from anywhere.
# Writes poi-far.bin in the same shape as the poi-marks files: [name, [other names], lat, lon, type, fame].
# fame is the number of Wikipedia languages that have an article.
#   python3 tools/build-famous-places.py <work folder> <repo folder>
import gzip, json, os, re, subprocess, sys, time, urllib.parse
work, out = sys.argv[1], sys.argv[2]
os.makedirs(work, exist_ok=True)
FAME = 18
CLASSES = {'Q33506': 'Museum', 'Q207694': 'Museum', 'Q17431399': 'Museum', 'Q62832': 'Observatory', 'Q1440300': 'Tower', 'Q11303': 'Skyscraper',
    'Q12518': 'Tower', 'Q55488': 'Station', 'Q18543139': 'Station', 'Q55678': 'Station', 'Q1339195': 'Station', 'Q12280': 'Bridge', 'Q12570': 'Bridge',
    'Q158438': 'Bridge', 'Q16560': 'Palace', 'Q23413': 'Castle', 'Q751876': 'Castle', 'Q16970': 'Church', 'Q2977': 'Cathedral', 'Q163687': 'Basilica',
    'Q5393308': 'Temple', 'Q845945': 'Shrine', 'Q32815': 'Mosque', 'Q483110': 'Stadium', 'Q46169': 'National park', 'Q22698': 'Park',
    'Q194195': 'Amusement park', 'Q2416723': 'Theme park', 'Q43501': 'Zoo', 'Q2281788': 'Aquarium', 'Q4989906': 'Monument', 'Q24354': 'Theatre',
    'Q153562': 'Opera house', 'Q570116': 'Attraction', 'Q174782': 'Square', 'Q863454': 'Pier', 'Q179700': 'Statue', 'Q143912': 'Arch',
    'Q34038': 'Waterfall', 'Q40080': 'Beach', 'Q11315': 'Shopping mall', 'Q31374404': 'Shopping mall', 'Q3918': 'University', 'Q1060829': 'Concert hall',
    'Q839954': 'Archaeological site', 'Q22746': 'Park', 'Q1254933': 'Observatory', 'Q148319': 'Planetarium', 'Q2319498': 'Landmark', 'Q35112127': 'Historic building'}
def ask(name, query):
    path = f'{work}/{name}.json'
    for wait in (0, 10, 30, 60):
        try: return json.load(open(path))['results']['bindings']
        except (OSError, ValueError, KeyError): pass
        time.sleep(wait)
        subprocess.run(['curl', '-s', '-m', '90', '-G', 'https://query.wikidata.org/sparql', '-H', 'Accept: application/sparql-results+json',
            '-A', 'next-stop-build', '--data-urlencode', 'query=' + query, '-o', path], check=False)
    return json.load(open(path))['results']['bindings']
found = {}
for c, kind in CLASSES.items():
    for r in ask(c, f'SELECT ?i ?s ?p WHERE {{ ?i wdt:P31 wd:{c}; wikibase:sitelinks ?s; wdt:P625 ?p. FILTER(?s>={FAME}) }}'):
        q = r['i']['value'].rsplit('/', 1)[1]
        m = re.match(r'Point\(([-\d.]+) ([-\d.]+)\)', r['p']['value'])
        if m and q not in found: found[q] = [round(float(m[2]), 5), round(float(m[1]), 5), kind, int(r['s']['value'])]
ids = sorted(found)
names = {}
for n in range(0, len(ids), 200):
    values = ' '.join('wd:' + i for i in ids[n:n + 200])
    for r in ask(f'names{n}', f'SELECT ?i ?n ?main WHERE {{ VALUES ?i {{ {values} }} {{ ?i rdfs:label ?n. BIND(1 AS ?main) }} UNION {{ ?i skos:altLabel ?n. BIND(0 AS ?main) }} FILTER(lang(?n) IN ("en","zh-hant","zh-tw")) }}'):
        q = r['i']['value'].rsplit('/', 1)[1]
        names.setdefault(q, []).append((r['n'].get('xml:lang'), r['main']['value'] == '1', r['n']['value']))
rows = []
for q, (lat, lon, kind, fame) in found.items():
    got = names.get(q, [])
    main = next((n for l, m, n in got if m and l == 'en'), None)
    if not main: continue
    # A one-word nickname ("Tower", "MoMA") is too likely to mean something else.
    also = sorted({n for l, m, n in got if n != main and (m or (len(n) >= 7 and ' ' in n) or (re.search('[\u4e00-\u9fff]', n) and len(n) >= 4))})
    rows.append([main, also, lat, lon, kind, fame])
rows.sort(key=lambda r: (-r[5], r[0]))
assert len(rows) > 2500, 'the download looks cut short'
with open(f'{out}/poi-far.bin', 'wb') as f: f.write(gzip.compress(json.dumps(rows, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
print(len(rows), 'places', os.path.getsize(f'{out}/poi-far.bin'), 'bytes')
