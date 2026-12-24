# Cut the world into areas with about the same number of places each.
import duckdb,numpy as np,json,glob,time,collections as C,sys
import pyarrow as pa,pyarrow.parquet as pq
t0=time.time();LV=int(sys.argv[1]) if len(sys.argv)>1 else 12
UNI={'Hospital','College university','University','Education','Campus building','Hotel','Lodging','Resort','Library','Church','Place of worship','Government office','Social or community service','Music venue','Movie theater'}
drop=set(json.load(open('w/drop_air.json')))|set(json.load(open('w/drop_map.json')));n_air,n_map=len(json.load(open('w/drop_air.json'))),len(json.load(open('w/drop_map.json')))
most=0
for f in glob.glob('w/log_most_?_6.json'):
    L=json.load(open(f)).get('most agree',[]);R=json.load(open(f.replace('log_','ord_')))
    for r,x in zip(R,L):
        if x[2] in UNI or x[3]>10 and x[4]<4:continue
        drop.add(r);most+=1
print('removed',{'airports':n_air,'mapped places':n_map,'majority':most},flush=True)
q=duckdb.connect();q.execute("set threads=3;set memory_limit='6GB';set temp_directory='w/duck'")
F=sorted(glob.glob('w/a[0-9][0-9].parquet'));la=[];lo=[];main=[];cnt=[]
SEC="(kind like 'automotive%' or kind like '%repair%' or kind like 'auto\\_%' escape '\\' or kind like '%car\\_wash%' escape '\\' or kind in('driving_school','motorcycle_repair','tire_shop','towing_service','car_dealer','truck_rental'))"
for f in F:
    r=q.execute(f"select la,lo,(main and not {SEC})::tinyint m from read_parquet('{f}')").fetchnumpy();la.append(r['la']);lo.append(r['lo']);main.append(r['m']);cnt.append(len(r['la']))
la=np.concatenate(la).astype(np.int32);lo=np.concatenate(lo).astype(np.int32);main=np.concatenate(main);tile=np.full(len(la),-1,np.int32)
start=np.cumsum([0]+cnt);keep=np.ones(len(la),bool)
for r in drop:keep[start[r>>24]+(r&0xffffff)]=False
print(len(la),'places',round(time.time()-t0),'s',flush=True)
num=0;tiers=[]
def cut(ix,lv):
    global num
    if lv==0:tile[ix]=num;num+=1;return
    y,x=la[ix],lo[ix];h=(int(y.max())-int(y.min()));w=(int(x.max())-int(x.min()))*np.cos(np.radians(float(np.median(y))/1e5));v=y if h>=w else x
    o=np.argpartition(v,len(ix)//2);cut(ix[o[:len(ix)//2]],lv-1);cut(ix[o[len(ix)//2:]],lv-1)
for m in(1,0):
    a=num;ix=np.flatnonzero((main==m)&keep).astype(np.int32);cut(ix,LV);tiers.append(num);print('tier',m,len(ix),'areas',num-a,'each',len(ix)//(num-a),round(time.time()-t0),'s',flush=True)
json.dump({'tiers':tiers,'removed':[n_air,n_map,most]},open('w/tiers.json','w'))
for i,f in enumerate(F):pq.write_table(pa.table({'tile':tile[start[i]:start[i+1]]}),f.replace('/a','/t'))
del la,lo,main,tile,keep
import shutil,os;shutil.rmtree('w/p',ignore_errors=True)
for f in F:pass
q.execute("set preserve_insertion_order=false")
sel=' union all '.join(f"select t.tile,t.tile//128 as grp,a.name,a.k,a.alt,a.street,a.la,a.lo,a.kind,a.cf from read_parquet('{f}') a positional join read_parquet('{f.replace('/a','/t')}') t" for f in F)
q.execute(f"copy (select * from ({sel}) where tile>=0) to 'w/p' (format parquet,compression zstd,partition_by (grp),overwrite_or_ignore true)")
print('sorted into groups',round(time.time()-t0),'s')
