# Every named train station, metro station and ferry terminal in the world, for "Kaohsiung Station" or "Alameda ferry".
#   python3 14-stations.py <folder of infrastructure parquet files> <out.jsonl> <repo>     then: node 13-region-files.mjs st <out.jsonl> <repo> <files>
# The parquet files hold Overture's base/infrastructure rows: name, common (other languages), class, xmin, ymin, xmax, ymax.
# The number of languages a name is on file in goes in the street field: it tells King's Cross in London from a theme park's.
import collections, gzip, json, re, sys, unicodedata
import duckdb
KIND = {'railway_station': 'Train station', 'railway_halt': 'Train station', 'train_station': 'Train station', 'subway_station': 'Metro station', 'ferry_terminal': 'Ferry terminal'}
rows = duckdb.connect().execute(f"select name, element_at(common, 'en')[1], class, (ymin + ymax) / 2, (xmin + xmax) / 2, coalesce(cardinality(common), 0) from read_parquet('{sys.argv[1]}/infrastructure_*.parquet') where class in {tuple(KIND)}").fetchall()
order = list(KIND); rows.sort(key=lambda r: (order.index(r[2]), -r[5]))
same = lambda s: re.sub(r'[\W_]+', '', unicodedata.normalize('NFKD', s.casefold())).replace('臺', '台')
hsr = json.loads(gzip.open(sys.argv[3] + '/poi-hsr.bin').read())['stations']
spots = collections.defaultdict(list)
for r in rows: spots[same(r[0])].append((r[3], r[4]))
seen, count = collections.defaultdict(list), collections.Counter()
with open(sys.argv[2], 'w') as f:
    for name, en, c, la, lo, langs in rows:
        name = re.sub(r'\s+', ' ', name).strip(); en = re.sub(r'\s+', ' ', en or '').strip(); en = '' if en == name else en
        if not any(x.isalnum() for x in name): continue
        k = same(name); ferry = c == 'ferry_terminal'
        # "台中車站" is the main station in town, not the high-speed one outside it, which has its own row below.
        if any(same(zh) == k and abs(a - la) < .006 and abs(b - lo) < .006 for _, zh, a, b in hsr) and any(abs(a - la) > .015 or abs(b - lo) > .015 for a, b in spots[k] if abs(a - la) < .5): count['high-speed'] += 1; continue
        if any(abs(a - la) < .009 and abs(b - lo) < .012 and w == ferry for a, b, w in seen[k]): count['twice'] += 1; continue
        seen[k].append((la, lo, ferry)); count[KIND[c]] += 1
        f.write(json.dumps([name, en, str(langs or ''), round(la * 1e5), round(lo * 1e5), KIND[c], '0'], ensure_ascii=False) + '\n')
    # Taiwan's high-speed rail stations come from the timetable the app already has.
    for en, zh, la, lo in hsr:
        f.write(json.dumps([f'高鐵{zh}站', f'{en} HSR Station', '', round(la * 1e5), round(lo * 1e5), 'High-speed rail station', '0'], ensure_ascii=False) + '\n')
print(dict(count))
