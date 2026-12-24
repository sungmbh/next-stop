# Write one small file per area. 6-write.py part parts out
import sys,os,glob,json,gzip,re,time,collections as C,hashlib
import pyarrow.parquet as pq
part,parts,O=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3];os.makedirs(O,exist_ok=True);t0=time.time()
nice={'casual_eatery':'Casual restaurant','non_alcoholic_beverage_venue':'Drinks shop','cafe':'Café','coffee_shop':'Café','pharmacy_and_drug_store':'Pharmacy','bank_or_credit_union':'Bank','christian_place_of_worship':'Church','gym':'Gym','fast_food_restaurant':'Fast food','convenience_store':'Convenience store'}
lab=lambda k:nice.get(k) or (k or 'place').replace('_',' ').capitalize()
LAND={'species_management_area':'Nature reserve','strict_nature_reserve':'Nature reserve','wilderness_area':'Nature reserve','protected_landscape_seascape':'Protected area','grave_yard':'Cemetery','religious':'Place of worship','aboriginal_land':'Protected area'}
X=json.load(open('w/extra.json'));UP={(a,b,c) for a,b,c in X['up']};NEW=X['new'];DOWN={(a,b,c) for a,b,c in X['down']}
T1=json.load(open('w/tiers.json'))['tiers'][0];G=sorted(glob.glob('w/p/grp=*'),key=lambda s:int(s.split('=')[1]));idx={}
for j,g in enumerate(G):
    if j%parts!=part:continue
    B=C.defaultdict(list);t=pq.ParquetDataset(g).read(columns=['tile','name','k','alt','street','la','lo','kind','cf']);cols=[t.column(c).to_pylist() for c in('tile','name','k','alt','street','la','lo','kind','cf')];del t
    for r in zip(*cols):B[r[0]].append(r)
    del cols
    for n,R in B.items():
        R=[(*r[:8],1.0) if (r[2],r[5],r[6]) in UP else (*r[:8],min(r[8],.8)) if (r[2],r[5],r[6]) in DOWN else r for r in R]+[(n,a,k,'','',y,x,LAND.get(c,c),1.0) for a,k,y,x,c in NEW.get(str(n),())];R.sort(key=lambda r:-r[8]);S=C.defaultdict(list);w=[]
        for r in R:
            y,x=r[5]//150,r[6]//150;k=r[2] or r[1]
            if any(abs(s[0]-r[5])<110 and abs(s[1]-r[6])<130 for i in(-1,0,1) for q in(-1,0,1) for s in S.get((k,y+i,x+q),())):continue
            S[(k,y,x)].append((r[5],r[6]));w.append(r)
        many=C.Counter(r[2] for r in w);first=n<T1
        w.sort(key=lambda r:(r[5]//200,r[6]));K={};pa=po=0;L=[];Q=[]
        for r in w:L.append(r[5]-pa);Q.append(r[6]-po);pa,po=r[5],r[6]
        d={'names':'\n'.join(r[1] for r in w),'english':'\n'.join(r[3] or '' for r in w),'street':'\n'.join((r[4] or '') if first or many[r[2]]>1 else '' for r in w),'lat':L,'lon':Q,'kind':[K.setdefault(lab(r[7]),len(K)) for r in w],'weak':''.join('1' if r[8]<.5 else '2' if r[8]<.9 else '0' for r in w)};d['kinds']=list(K)
        assert d['names'].count('\n')==len(w)-1==d['street'].count('\n')==d['english'].count('\n'),n
        b=gzip.compress(json.dumps(d,ensure_ascii=False,separators=(',',':')).encode(),9,mtime=0);open(f'{O}/{n}.bin','wb').write(b)
        ys=[r[5] for r in w];xs=[r[6] for r in w];idx[n]=[min(ys),min(xs),max(ys),max(xs),len(w),len(b),hashlib.sha256(b).hexdigest()]
    json.dump(idx,open(f'{O}/idx{part}.json','w'));print(j,len(G),len(idx),sum(v[4] for v in idx.values()),round(sum(v[5] for v in idx.values())/1e6),'MB',round(time.time()-t0),'s',flush=True)
print('finished',flush=True)
