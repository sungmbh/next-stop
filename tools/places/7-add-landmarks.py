# Parks, stadiums, zoos and so on that are mapped with an outline: confirm the pins inside it, add the place if there's none.
import duckdb,json,glob,numpy as np,collections as C,time,math
t0=time.time();q=duckdb.connect();q.execute("set threads=4;set memory_limit='8GB'")
q.execute("""create temp table r as select row_number() over() i,name,k,ke,class,(s+n)/2 y,(w+e)/2 x,(n-s)*111 h,(e-w)*111*cos(radians((s+n)/2)) b,s-.0015 s,n+.0015 n,w-.002 w,e+.002 e from 'w/ref.parquet' where length(name)<=90 and e-w<1 and n-s<1
 qualify row_number() over(partition by k,round((s+n)/2,2),round((w+e)/2,2) order by (n-s)*(e-w) desc)=1""")
q.execute("create temp table keys as select distinct k from r union select distinct ke from r where ke<>''")
q.execute("create temp table kt as select kind,mode(top) top from read_parquet(['w/a00.parquet','w/a05.parquet','w/a10.parquet']) group by kind")
q.execute("create temp table p as select a.k,a.la,a.lo,a.la/1e5 y,a.lo/1e5 x,cf,coalesce(kt.top,'') in('food_and_drink','lodging','shopping','health_care','services_and_business','lifestyle_services','travel_and_transportation') other from read_parquet('w/p/*/*.parquet') a semi join keys on a.k=keys.k left join kt on a.kind=kt.kind")
print('pins',q.execute("select count(*) from p").fetchall(),round(time.time()-t0),'s',flush=True)
q.execute("create temp table c1 as select i,kk,s,n,w,e,unnest(range(floor(s*10)::int,floor(n*10)::int+1)) cy from (select i,k kk,s,n,w,e from r union all select i,ke,s,n,w,e from r where ke<>'' and ke<>k)")
q.execute("create temp table c2 as select *,unnest(range(floor(w*10)::int,floor(e*10)::int+1)) cx from c1")
q.execute("create temp table m as select distinct c.i,p.k,p.la,p.lo,p.cf from c2 c join p on p.k=c.kk and floor(p.y*10)::int=c.cy and floor(p.x*10)::int=c.cx join r on r.i=c.i where p.y between c.s and c.n and p.x between c.w and c.e and not(p.other and r.class in('park','stadium','zoo','theme_park','garden','national_park','state_park','nature_reserve','natural_monument','golf_course'))")
up=q.execute("select distinct k,la,lo from m where cf<.9").fetchall()
# The same name near a mapped park, stadium or zoo, but outside its outline: keep the pin, don't call it confirmed.
q.execute("create temp table big as select i,k,floor(y*5)::int cy,floor(x*5)::int cx,y,x from r where class in('park','stadium','zoo','theme_park','garden','national_park','state_park','nature_reserve','natural_monument','golf_course') and length(k)>5")
q.execute("create temp table b2 as select k,y,x,cy+a cy,cx+b cx from big,(select unnest([-1,0,1]) a),(select unnest([-1,0,1]) b)")
down=q.execute("select distinct p.k,p.la,p.lo from p join b2 on p.k=b2.k and floor(p.y*5)::int=b2.cy and floor(p.x*5)::int=b2.cx where p.cf>=.9 and not exists(select 1 from m where m.k=p.k and m.la=p.la and m.lo=p.lo)").fetchall()
new=q.execute("select name,k,class,y,x from r where greatest(h,b)<6 and not exists(select 1 from m where m.i=r.i) and length(k)>2").fetchall();print('confirmed',len(up),'outside',len(down),'missing',len(new),round(time.time()-t0),'s')
I={}
for f in glob.glob('w/tiles/idx?.json'):I.update({int(k):v for k,v in json.load(open(f)).items()})
T=json.load(open('w/tiers.json'))['tiers'][0];B=np.array([I[n][:4] for n in range(T)])/1e5;out=C.defaultdict(list)
for n,k,c,y,x in new:
    d=np.hypot(np.maximum(np.maximum(B[:,0]-y,0),y-B[:,2]),np.maximum(np.maximum(B[:,1]-x,0),x-B[:,3])*math.cos(math.radians(y)));j=int(np.argmin(d+((B[:,2]-B[:,0])+(B[:,3]-B[:,1]))*1e-6))
    if d[j]<.5:out[j].append([n,k,round(y*1e5),round(x*1e5),c])
json.dump({'up':[[a,b,c] for a,b,c in up],'down':[[a,b,c] for a,b,c in down],'new':out},open('w/extra.json','w'),ensure_ascii=False);print('added',sum(map(len,out.values())),'to',len(out),'files',round(time.time()-t0),'s')
