# Outline boxes only: read three columns from the big outline files without downloading them.
import pyarrow.parquet as pq,pyarrow as pa,urllib.request,re,io,sys,concurrent.futures as F,time
B='https://overturemaps-us-west-2.s3.amazonaws.com/';t0=time.time()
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
            try:b=urllib.request.urlopen(urllib.request.Request(s.u,headers={'Range':f'bytes={s.p}-{s.p+k-1}'}),timeout=30).read();break
            except Exception:
                if a==3:raise
                time.sleep(1)
        s.p+=len(b);return b
    def readinto(s,b):d=s.read(len(b));b[:len(d)]=d;return len(d)
x=urllib.request.urlopen(B+'?list-type=2&prefix=release/'+sys.argv[1]+'/theme=divisions/type=division_area/',timeout=30).read().decode()
K=re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',x)
def job(a):
    k,s,g=a;f=pq.ParquetFile(pa.PythonFile(R(B+k,int(s)),mode='r'),pre_buffer=True);return f.read_row_group(g,columns=['division_id','subtype','class','bbox'])
J=[]
for k,s in K:
    n=pq.ParquetFile(pa.PythonFile(R(B+k,int(s)),mode='r')).num_row_groups;J+=[(k,s,g) for g in range(n)]
print(len(J),'groups',round(time.time()-t0))
with F.ThreadPoolExecutor(24) as e:T=pa.concat_tables(list(e.map(job,J)))
pq.write_table(T,'w/areas.parquet');print(T.num_rows,round(time.time()-t0),'s')
