#!/usr/bin/env python3
"""Builds the Taichung door-number files (poi-tc-door-<n>.bin and poi-tc-roads.bin).
Doors: Taichung City's monthly "GIS 門牌資料" CSV (open government data,
https://opendata.taichung.gov.tw/search/5020689c-1667-4e2d-ab3f-8ffba6da4803).
English road names: an Overpass JSON of named roads (OpenStreetMap), saved as {road: english}.
Usage: python3 tools/ingest-taichung-doors.py doors.csv en.json month"""
import csv, gzip, json, sys, unicodedata, collections
SHARDS = 64

def clean(s):
    return unicodedata.normalize('NFKC', s).strip().replace('台', '臺')

def shard(road):
    h = 0
    for c in road:
        h = (h * 31 + ord(c)) % 1000003
    return h % SHARDS

def pack(path, value):
    with open(path, 'wb') as f:
        f.write(gzip.compress(json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode(), 9, mtime=0))

def main(doors, english, month):
    en = json.load(open(english, encoding='utf-8'))
    out = [collections.defaultdict(lambda: collections.defaultdict(dict)) for _ in range(SHARDS)]
    count = 0
    with open(doors, encoding='utf-8-sig') as f:
        rows = csv.reader(f)
        next(rows)
        for x in rows:
            town, road, lane, alley, number = x[1], clean(x[4] or x[5]), clean(x[7 - 1]), clean(x[7]), clean(x[8])
            if not road or '號' not in number or not x[11] or not x[12]:
                continue
            number = number.split('號')[0].replace('之', '-')  # floors share their building's door
            key = lane.replace('巷', '') + '|' + alley.replace('弄', '')
            out[shard(road)][road][str((int(town) - 6600000) // 100)].setdefault(key, {}).setdefault(number, [round(float(x[12]) * 1e5), round(float(x[11]) * 1e5)])
            count += 1
    roads = []
    for n, part in enumerate(out):
        pack(f'poi-tc-door-{n}.bin', part)
        roads += [[road, en.get(road, '')] for road in part]
    pack('poi-tc-roads.bin', {'month': month, 'roads': sorted(roads)})
    print(count, 'doors,', len(roads), 'roads,', sum(1 for r in roads if r[1]), 'with English names')

if __name__ == '__main__':
    main(*sys.argv[1:4])
