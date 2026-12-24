# The list of areas the app loads first, and a build id made from the contents of every file.
import json,glob,gzip,hashlib,math
T=json.load(open('w/tiers.json'))['tiers'];I={}
for f in glob.glob('w/tiles/idx?.json'):I.update({int(k):v for k,v in json.load(open(f)).items()})
N=T[1];assert sorted(I)==list(range(N)),len(I)
v=hashlib.sha256(''.join(I[n][6] for n in range(N)).encode()).hexdigest()[:12]
def tier(a,b):
    S=[math.floor(I[n][0]/100) for n in range(a,b)];W=[math.floor(I[n][1]/100) for n in range(a,b)];d=lambda l:[x-y for x,y in zip(l,[0]+l)]
    return {'from':a,'south':d(S),'west':d(W),'tall':[math.ceil(I[n][2]/100)-s for n,s in zip(range(a,b),S)],'wide':[math.ceil(I[n][3]/100)-w for n,w in zip(range(a,b),W)],'kb':[max(1,round(I[n][5]/1024)) for n in range(a,b)]}
d={'v':v,'files':N,'places':sum(x[4] for x in I.values()),'first':tier(0,T[0]),'more':tier(T[0],N)}
b=gzip.compress(json.dumps(d,separators=(',',':')).encode(),9,mtime=0);open('w/poi-w.bin','wb').write(b)
json.dump({'v':v,'sha':[I[n][6] for n in range(N)]},open('w/build.json','w'))
kb=sorted(x[5] for x in I.values());print(v,N,'files',d['places'],'places',round(sum(kb)/1e6),'MB, median',kb[N//2]//1024,'KB, largest',kb[-1]//1024,'KB, index',len(b)//1024,'KB')
