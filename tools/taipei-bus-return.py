"""When does a Taipei bus really start its way back? Compares the published timetable with recordings of the live feed.

python3 tools/taipei-bus-return.py <folder with the city's files> <repo> fit shifts.json live1.gz live2.gz ...
python3 tools/taipei-bus-return.py <folder with the city's files> <repo> test shifts.json live3.gz ...   ("-" for no shifts)

The recordings are GetEstimateTime.gz, saved every few minutes for an hour or more. Test on recordings that weren't
used for fitting. Then run build-taipei-bus-times.py with shifts.json.
"""
import gzip,json,math,collections as C,sys,statistics as S,datetime
L=lambda n:json.loads(gzip.open(n).read());src,repo=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/';b=L(repo+'taipei.bin')['bus'];st=b['stops']
B=lambda n:L(n)['BusInfo'];mode,name,files=sys.argv[3],sys.argv[4],sys.argv[5:]
order=C.defaultdict(list)
for x in B(src+'GetPathDetail.gz'):
    if x['type']=='0':order[x['pathAttributeId']].append((x['sequenceNo'],x['stopId']))
order={k:[s for _,s in sorted(v)] for k,v in order.items()};var=C.defaultdict(list)
for x in B(src+'GetRoute.gz'):
    if x['pathAttributeId'] not in var[x['Id']]:var[x['Id']].append(x['pathAttributeId'])
tt=C.defaultdict(lambda:C.defaultdict(set))
for x in B(src+'GetTimeTable.gz'):
    if x['DateType']=='0':tt[x['PathAttributeId']][x['DateValue']].add(int(x['DepartureTime'][:2])*60+int(x['DepartureTime'][2:]))
semi={x['PathAttributeId'] for x in B(src+'GetSemiTimeTable.gz')}
def dist(a,c):
    a=st.get(str(a));c=st.get(str(c));return math.hypot((a[1]-c[1])*111195,(a[2]-c[2])*111195*math.cos(math.radians(a[1]))) if a and c else 0
def clock(seq):
    o=[0]
    for x,y in zip(seq,seq[1:]):o.append(o[-1]+dist(x,y)*1.21/1000*1.88+.77)
    return o
sh={} if name=='-' or mode=='fit' else json.load(open(name));err=C.defaultdict(list);seen={}
for f in files:
    d=L(f);now=datetime.datetime.strptime(d['EssentialInfo']['UpdateTime'],'%Y/%m/%d %H:%M:%S');wd=str((now.weekday()+1)%7+1);nm=now.hour*60+now.minute+now.second/60
    eta={(x['RouteID'],x['StopID']):int(x['EstimateTime']) for x in d['BusInfo']};done=set()
    for p in b['paths']:
        rid,seq=p[0],p[3]
        if (rid,seq[0],seq[-1]) in done:continue
        done.add((rid,seq[0],seq[-1]))
        if len(var[rid])>1:continue
        for k in var[rid]:
            dep=sorted(tt[k][wd]);ids=order.get(k,[])
            if len(dep)<4 or k in semi or min(y-x for x,y in zip(dep,dep[1:]))<20:continue
            pos={s:i for i,s in enumerate(ids)};inn=[s for s in seq if s in pos]
            if len(inn)<len(seq)*.8 or pos[inn[0]]<4:continue
            if k not in seen:seen[k]=clock(ids)
            c=seen[k];start=max(0,c[pos[inn[0]]]+sh.get(f'{rid}|{k}',0))
            for s in inn:
                e=eta.get((rid,s),-9)
                if 0<=e<=3600:
                    at=nm+e/60;err[(rid,k,start)].append(min((at-x-start-(c[pos[s]]-c[pos[inn[0]]]) for x in dep),key=abs))
v=[x for l in err.values() for x in l];w=lambda n:round(sum(abs(x)<=n for x in v)/len(v),2)
if mode=='fit':
    out={}
    for (r,k,start),l in err.items():
        if len(l)<12:continue
        # Only where the buses agree with each other. A longer shift may belong to the bus before or after.
        q=sorted(l);m=S.median(q);near=sum(abs(x-m)<=5 for x in l)/len(l)
        if near>=.6 and 3<=abs(m)<=30:out[f'{r}|{k}']=round(m)
    json.dump(out,open(name,'w'));print('lines',len(err),'shifted',len(out),sorted(out.values()))
print(mode,len(v),'within 5',w(5),'within 10',w(10),'median',round(S.median(v),1))
