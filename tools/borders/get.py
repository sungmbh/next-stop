# Step 1 of 2 for poi-borders-*.bin: the outlines of districts and neighborhoods around the five cities, from the
# newest Overture release (division areas). Reads only the parts of the files that touch them. Needs pyarrow.
#   python3 tools/borders/get.py outlines.pkl && python3 tools/borders/make.py outlines.pkl .
import sys,pyarrow.parquet as pq,pyarrow as pa,urllib.request,re,io,time,concurrent.futures as F,pickle
B='https://overturemaps-us-west-2.s3.amazonaws.com/';t0=time.time()
box={'tp':(24.74,25.32,121.2,121.95),'tc':(23.99,24.48,120.4,121.1),'sf':(37.2,38.1,-122.6,-121.7),'lv':(35.9,36.35,-115.4,-114.9),'la':(33.4,34.5,-119.9,-117.4)}
class R(io.RawIOBase):
    def __init__(s,u,n):s.u,s.n,s.p=u,n,0
    def seekable(s):return True
    def readable(s):return True
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def tell(s):return s.p
    def read(s,k=-1):
        if k<0:k=s.n-s.p
        if not k:return b''
        for a in range(4):
            try:b=urllib.request.urlopen(urllib.request.Request(s.u,headers={'Range':f'bytes={s.p}-{s.p+k-1}'}),timeout=40).read();break
            except Exception:
                if a==3:raise
                time.sleep(1)
        s.p+=len(b);return b
    def readinto(s,b):d=s.read(len(b));b[:len(d)]=d;return len(d)
L=urllib.request.urlopen(B+'?list-type=2&prefix=release/&delimiter=/',timeout=30).read().decode();rel=sorted(re.findall(r'<Prefix>release/([^<]+)/</Prefix>',L))[-1];print('release',rel)
x=urllib.request.urlopen(B+'?list-type=2&prefix=release/'+rel+'/theme=divisions/type=division_area/',timeout=30).read().decode()
K=re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',x);J=[]
def look(a):
    k,s=a;f=pq.ParquetFile(pa.PythonFile(R(B+k,int(s)),mode='r'));m=f.metadata;ix={m.schema.column(i).path:i for i in range(m.num_columns)};o=[]
    for g in range(m.num_row_groups):
        r=m.row_group(g);v=lambda c,w:getattr(r.column(ix['bbox.'+c]).statistics,w)
        hit=[c for c,(a0,a1,b0,b1) in box.items() if v('ymin','min')<a1 and v('ymax','max')>a0 and v('xmin','min')<b1 and v('xmax','max')>b0]
        if hit:o.append((k,s,g,hit,r.total_byte_size>>20))
    return o
with F.ThreadPoolExecutor(8) as e:J=[y for l in e.map(look,K) for y in l]
print(len(J),'parts',sum(j[4] for j in J),'MB',round(time.time()-t0),'s',flush=True)
def job(a):
    k,s,g,hit,_=a;f=pq.ParquetFile(pa.PythonFile(R(B+k,int(s)),mode='r'),pre_buffer=True);t=f.read_row_group(g,columns=['division_id','subtype','class','bbox','names','geometry']);b=t['bbox'].combine_chunks();q=[b.field(c).to_pylist() for c in('ymin','ymax','xmin','xmax')];keep=[]
    for i,(y0,y1,x0,x1) in enumerate(zip(*q)):
        m,o=(y0+y1)/2,(x0+x1)/2
        for c in hit:
            a0,a1,b0,b1=box[c]
            if a0<m<a1 and b0<o<b1:keep.append((i,c));break
    if not keep:return []
    rows=t.take([i for i,_ in keep]).to_pylist();return [(c,r['division_id'],r['subtype'],r['class'],r['names'],r['geometry']) for (_,c),r in zip(keep,rows)]
out=[]
with F.ThreadPoolExecutor(6) as e:
    for l in e.map(job,J):out+=l
pickle.dump((rel,out),open(sys.argv[1],'wb'));print(len(out),'outlines',round(time.time()-t0),'s')
