#!/usr/bin/env python3
# Builds mrt-last.json from Taipei Metro's open data "first and last train" file (data.taipei, Open Government Data License 1.0).
# Run again when Taipei Metro updates its timetable.
import csv,io,json,urllib.request
URL='https://data.taipei/api/dataset/58e8be7e-3c77-4222-9d8c-26003c2a2cab/resource/c3e1e320-0e29-4521-9ca7-4163190edee1/download'
rows=list(csv.reader(io.StringIO(urllib.request.urlopen(URL,timeout=60).read().decode('cp950')),quotechar="'"))
head=rows[0];col={n:head.index(n) for n in ('StationID','DestinationStaionID','LastTrainTime')}
out={};updated=''
for r in rows[1:]:
    out.setdefault(r[col['StationID']],[]).append([r[col['DestinationStaionID']],r[col['LastTrainTime']]]);updated=max(updated,r[-1])
assert len(out)>100
json.dump({'source':URL,'updated':updated,'stations':out},open('mrt-last.json','w'),separators=(',',':'))
print(len(out),updated)
