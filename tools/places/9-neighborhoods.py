# Neighborhoods, districts, small towns and stations, with a center, a size and every name people use.
#   curl the one file of theme=divisions/type=division to w/div.parquet, run 1 to 8 first, then:  python3 9-neighborhoods.py
# Reads the outline boxes of theme=divisions/type=division_area from w/areas.parquet (division_id, bbox).
import pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc,struct,json,math,glob,concurrent.futures as F
P='w/div.parquet';LANG=['en','zh-Hant','zh','zh-Hans','ja','ko','de']
KM={'macrohood':1.8,'neighborhood':1.3,'microhood':1,'county':4,'localadmin':3,'city':5,'town':2.5,'village':1.5,None:1.5}
def size():
    A={};t=pq.read_table('w/areas.parquet');b=t['bbox'].combine_chunks()
    for i,y0,y1,x0,x1 in zip(t['division_id'].to_pylist(),*(b.field(k).to_pylist() for k in('ymin','ymax','xmin','xmax'))):
        A[i]=max(A.get(i,0),math.hypot((y1-y0)*111,(x1-x0)*111*math.cos(math.radians(y0)))/2)
    return A
def group(g):
    o=[]
    for r in pq.ParquetFile(P).read_row_group(g,columns=['id','geometry','country','subtype','class','names','population','wikidata']).to_pylist():
        st,cl=r['subtype'],r['class'];n=r['names'] or {};name=n.get('primary')
        if not name or st in('region','country','dependency') or cl=='hamlet':continue
        com=dict(n.get('common') or []);k=len(com);pop=r['population'] or 0
        if cl=='village' and k<3 and pop<1000:continue
        b=r['geometry'];x,y=struct.unpack(('<' if b[0]==1 else '>')+'dd',b[5:21]);names=[name]+[com[l] for l in LANG if com.get(l)]+[u['value'] for u in (n.get('rules') or []) if u.get('value')][:4]
        o.append([r['id'],st,cl,r['country'],round(y,4),round(x,4),k,pop,list(dict.fromkeys(names)),com.get('en') or '',bool(r['wikidata'])])
    return o
def stations(f):
    t=pq.read_table(f,columns=['name','alt','kind','la','lo','cf']);t=t.filter(pc.and_(pc.is_in(t['kind'],pa.array(['train_station','light_rail_and_subway_station','metro_station'])),pc.greater(t['cf'],.6)))
    return [[r['name'],r['alt'] or '',round(r['la']/1e5,4),round(r['lo']/1e5,4)] for r in t.to_pylist()]
def busy(f):
    # How many places there are in each square of 0.01 degrees. Popular neighborhoods have a lot.
    t=pq.read_table(f,columns=['la','lo']);c=pc.add(pc.multiply(pc.cast(pc.floor(pc.divide(pc.cast(t['la'],pa.float64()),1000.)),pa.int64()),100000),pc.cast(pc.floor(pc.divide(pc.cast(t['lo'],pa.float64()),1000.)),pa.int64()))
    return {r['values']:r['counts'] for r in pc.value_counts(c).to_pylist() if r['counts']>40}
if __name__=='__main__':
    n=pq.ParquetFile(P).num_row_groups
    with F.ProcessPoolExecutor(4) as x:
        A=x.submit(size);S=x.map(stations,sorted(glob.glob('w/a??.parquet')));rows=[r for g in x.map(group,range(n)) for r in g];A=A.result();S=[s for g in S for s in g]
        B={}
        for d in x.map(busy,sorted(glob.glob('w/a??.parquet'))):
            for c,v in d.items():B[c]=B.get(c,0)+v
    out=[]
    for id,st,cl,co,y,x_,k,pop,names,en,wd in rows:
        r=A.get(id,0)
        if r>12:continue
        kind=st if st!='locality' else cl;known=r>.15;r=r*.95 if known else KM.get(kind,1.5)
        w={'macrohood':3,'county':2.5,'localadmin':1.5,'city':3,'town':2.5,'neighborhood':2,'microhood':1,'village':1,None:1.5}[kind]+math.log2(1+k)+(pop>50000)
        out.append([y,x_,round(r,2),round(w,1),names,en,co,int(wd),int(known),B.get(math.floor(y*100)*100000+math.floor(x_*100),0)])
    for nm,en,y,x_ in S:out.append([y,x_,.8,1,[v for v in(nm,en) if v],en,'station',0,0])
    json.dump(out,open('w/hoods.json','w'),ensure_ascii=False);print(len(out),'of them stations',len(S))
