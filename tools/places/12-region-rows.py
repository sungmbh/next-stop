# Every place of a region, for the "find it by any word" files (poi-m-*.bin). Run after steps 1 to 4 and 7:
#   python3 12-region-rows.py <tw|sf|la|lv> <repo folder> <out.jsonl>
# Taiwan takes all of the island. The US regions only take what the city's own list doesn't already hold.
import collections, glob, gzip, json, os, re, sys, unicodedata
import duckdb
region, repo, out = sys.argv[1:4]
sys.path.insert(0, repo + '/tools')
clean = __import__('clean-places')
BOX = {'sf': (36.95, 38.9, -123.1, -121.5), 'lv': (35.95, 36.31, -115.36, -114.98), 'la': (33.36, 34.62, -119.95, -117.4)}
nice = {'casual_eatery': 'Casual restaurant', 'non_alcoholic_beverage_venue': 'Drinks shop', 'cafe': 'Café', 'coffee_shop': 'Café', 'pharmacy_and_drug_store': 'Pharmacy',
        'bank_or_credit_union': 'Bank', 'christian_place_of_worship': 'Church', 'gym': 'Gym', 'fast_food_restaurant': 'Fast food', 'convenience_store': 'Convenience store'}
label = lambda k: nice.get(k) or (k or 'place').replace('_', ' ').capitalize()
where = "cc='TW'" if region == 'tw' else "cc='US' and la between {} and {} and lo between {} and {}".format(*(int(v * 1e5) for v in BOX[region]))
q = duckdb.connect(); q.execute("set threads=2; set memory_limit='4GB'")
rows = q.execute(f"select name, k, alt, street, town, la, lo, kind, cf, regexp_extract(filename, 'a(\\d+)\\.parquet', 1)::int f, file_row_number n from read_parquet('w/a[0-9]*.parquet', filename=true, file_row_number=true) where {where} order by cf desc").fetchall()
# Pins found to be in the wrong spot are listed by file and row.
drop = {d for f in glob.glob('w/drop_*.json') for d in json.load(open(f))}
extra = json.load(open('w/extra.json')); up = {tuple(d) for d in extra['up']}; down = {tuple(d) for d in extra['down']}
same = lambda s: re.sub(r'[\W_]+', '', unicodedata.normalize('NFKD', s.casefold())).replace('臺', '台')
held = collections.defaultdict(list)
if region != 'tw':
    for f in glob.glob(f'{repo}/poi-places-{region}-?.bin'):
        d = json.loads(gzip.open(f).read()); la = lo = 0
        for a, b, y, x in zip(d['names'].split('\n'), d['english'].split('\n'), d['lat'], d['lon']):
            la += y; lo += x
            for n in {same(a), same(b)} - {''}: held[n].append((la, lo))
seen = collections.defaultdict(list); count = collections.Counter()
with open(out, 'w') as f:
    for name, k, alt, street, town, la, lo, kind, cf, f_, n_ in rows:
        if (f_ << 24) + n_ in drop: count['wrong pin'] += 1; continue
        name, alt, street = (clean.text(s or '', count) for s in (name, alt, street))
        if not any(c.isalnum() for c in name): count['no name'] += 1; continue
        if clean.CLOSED.search(name): count['closed'] += 1; continue
        key = same(name)
        if any(abs(a - la) < 270 and abs(b - lo) < 330 for a, b in held.get(key, ())): count['already in the city list'] += 1; continue
        if any(abs(a - la) < 110 and abs(b - lo) < 130 for a, b in seen[key]): count['twice'] += 1; continue
        seen[key].append((la, lo)); count['kept'] += 1
        cf = 1 if (k, la, lo) in up else min(cf, .8) if (k, la, lo) in down else cf
        f.write(json.dumps([name, alt, street, la, lo, label(kind), '1' if cf < .5 else '2' if cf < .9 else '0'], ensure_ascii=False) + '\n')
print(region, dict(count))
