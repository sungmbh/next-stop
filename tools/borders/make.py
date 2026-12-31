# Step 2 of 2: outlines.pkl from get.py -> poi-borders-<city>.bin, thinned to about 15 m. Needs shapely.
# In Taiwan only districts and townships count; a barbecue area can end in the same character.
import pickle,json,gzip,re,sys,collections as C,shapely
from shapely import wkb
from shapely.geometry import Polygon
rel,raw=pickle.load(open(sys.argv[1],'rb'));out=sys.argv[2]
for city in('tp','tc','sf','lv','la'):
    rows=[];seen=C.Counter()
    for c,id,st,cl,names,g in raw:
        if c!=city or cl!='land' or st in('region','country','dependency'):continue
        n=(names or {}).get('primary');com=dict((names or {}).get('common') or [])
        if not n:continue
        if city in('tp','tc'):
            if st not in('locality','county','localadmin') or not re.search('[區鄉鎮市]$',n):continue
        elif st=='county':continue
        p=wkb.loads(g);p=p if p.is_valid else p.buffer(0);p=p.simplify(.00014,preserve_topology=True)
        polys=[q for q in(p.geoms if hasattr(p,'geoms') else [p]) if isinstance(q,Polygon) and not q.is_empty];polys.sort(key=lambda q:-q.area);big=polys[0].area;polys=[q for q in polys if q.area>big*.02][:12]
        rings=[]
        for q in polys:
            for r in [q.exterior,*[i for i in q.interiors if Polygon(i).area>big*.01]]:
                a=b=0;l=[]
                for x,y in list(r.coords)[:-1]:
                    Y,X=round(y*1e5),round(x*1e5);l+=[Y-a,X-b];a,b=Y,X
                rings.append(l)
        al=[n]+[com[k] for k in('en','zh-Hant','zh','ja','ko') if com.get(k)]+[u['value'] for u in((names or {}).get('rules') or []) if u.get('value')][:4]
        rows.append([list(dict.fromkeys(al)),{'macrohood':3,'neighborhood':2,'microhood':1,'locality':4}.get(st,2),rings]);seen[st]+=1
    b=gzip.compress(json.dumps({'release':rel,'areas':rows},ensure_ascii=False,separators=(',',':')).encode(),9,mtime=0);open(f'{out}/poi-borders-{city}.bin','wb').write(b);print(city,len(rows),dict(seen),'points',sum(len(r)//2 for x in rows for r in x[2]),'KB',len(b)>>10,[x[0][0] for x in rows][:12])
