# Which pins carry a well-known name in the wrong spot? 4-check-pins.py rule [part parts]
import duckdb,os,sys,json,re,math,time,collections as C
rule=sys.argv[1];t0=time.time()
q=duckdb.connect();q.execute("set threads=2;set memory_limit='5GB';set temp_directory='w/duck_%s'"%'_'.join(sys.argv[1:]))
SRC="(select *, (cast(regexp_extract(filename,'a(\\d\\d)',1) as bigint)<<24)+file_row_number as rid from read_parquet('w/a[0-9][0-9].parquet',filename=true,file_row_number=true))"
def dist(a,b):return math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*math.cos(math.radians(a[0])))
nice={'casual_eatery':'Casual restaurant','non_alcoholic_beverage_venue':'Drinks shop','cafe':'Café','coffee_shop':'Café','pharmacy_and_drug_store':'Pharmacy','bank_or_credit_union':'Bank','christian_place_of_worship':'Church','gym':'Gym','fast_food_restaurant':'Fast food','convenience_store':'Convenience store'}
lab=lambda k:nice.get(k) or (k or 'place').replace('_',' ').capitalize()
BROAD=set('''Historic site|Geographic entities|Park|Beach|Museum|Art museum|History museum|Science museum|Childrens museum|Stadium arena|Amusement park|Zoo|Aquarium|College university|University|Education|Hospital|Hotel|Resort|Casino|Shopping mall|Arts and entertainment|Theatre venue|Music venue|Library|Monument|Convention center|Pier|Mountain|Lake|Night market|Temple|Attraction|Tourist attraction|Movie theater|Theatre|Sports and recreation|Viewpoint|Marina|Campus building|Place of worship|Event venue|Garden|Botanical garden|National park|State park|Hiking trail|Baseball stadium|Football stadium|Basketball stadium|Performing arts venue|Memorial|Landmark|Bridge|Public plaza|Plaza|Shopping|Lodging|Travel service|Airline|Church|Government office|Civic organization|Social or community service|Place|Bus station|Train station|Metro station|Light rail and subway station|Travel and transportation|Cultural and historic|Landmark and historical building|Structure and geography'''.split('|'))
ONE=BROAD-{'Place','Shopping','Church','Lodging','Travel service','Airline','Government office','Civic organization','Social or community service','Movie theater','Education','Place of worship','Library','Event venue','Campus building'}
han=lambda s:bool(re.search('[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]',s))
log=C.defaultdict(list);drop={};order=[]
def out(rid,r,*a):
    if rid not in drop:drop[rid]=r;order.append(rid);log[r].append(a)
if rule=='air':
    A=json.load(open(os.environ.get('AIRPORTS','airports.json')))
    aw=r'\b(airports?|aerodrome|aeropuerto|aeroporto|aeroport|a[eé]roport|flughafen|luchthaven|lotnisko|havaliman[iı]|bandara|flygplats|lufthavn)\b|機場|机场|空港|공항|аэропорт|สนามบิน|مطار'
    ot=re.compile(r'\b(mrt|metro|bart|station|stop|parking|park|hotel|inn|suites?|lounge|cargo|hangar|restaurant|museum|shuttle|rentals?|rent|cars?|offices?|taxi|limo|limousine|cab|bus|gates?|marriott|hilton|hyatt|sheraton|westin|hampton|courtyard|club|motel|van|transportation|transfers?|services?|cafe|coffee|grill|bar|post|storage|blvd|ave|avenue|rd|road|street|school|plaza|commerce|business|center|centre|security|police|fire|lot|garage|repair|crowne|customs|duty|store|company|co|inc|ltd|city|near|to|from|hostel|apartments?|villa|house|residence|estacionamiento|calle|carrera|colonia|barrio|autopista|carretera|rua|avenida|bahnhof|hbf|parkhaus|rue|gare|stazione|via|terminal de|express|travel|tours?|agency|driving|academy|training|authority|estate|village|area|side|market|mall|food|bakery|hospital|clinic|church|mosque|golf|industrial|ground|view|link|line|gym)\b|捷運|站|飯店|酒店|停車|接送|接駁|旅館|巴士|商店|門市|店|夜市|市場|咖啡|租車|公寓|公園|里|駅|ホテル|駐車|역|호텔|주차|路|街')
    st=lambda s:' '.join(re.sub(r'\b(international|intl|int l|regional|municipal|domestic|national|airports?|aerodrome|aeropuerto|aeroporto|aeroport|flughafen|luchthaven|lotnisko|havalimani|bandara|flygplats|lufthavn|internacional|internazionale|de|del|la|the|di|do|da|terminals?|arrivals?|departures?|[0-9a-g])\b|國際|国际|機場|机场|空港|공항|국제|航廈|航站','  ',s).split())
    import unicodedata as U
    key=lambda s:re.sub(r'[^\w]+',' ',''.join(c for c in U.normalize('NFKD',s).lower() if not U.combining(c)).replace("'",'').replace('ı','i')).strip()
    N=C.defaultdict(list);full=C.defaultdict(list);cell=C.defaultdict(list)
    for a in A:
        p=(a[2],a[3],a[0]);s=st(key(a[1]));cell[(int(a[2]//1),int(a[3]//1))].append(p);full[key(a[1])].append(p)
        if len(s)>3:N[s].append(p)
    for r in q.execute(f"select rid,name,alt,la,lo,kind,town from {SRC} where regexp_matches(lower(name||' '||alt),'{aw}') or kind in('airport','airport_terminal')").fetchall():
        rid,n,alt,la,lo,kind,town=r;P=(la/1e5,lo/1e5);k=key(n);C0=('n',)
        if ot.search(k+' '+n.lower()) or not re.search(aw,k+' '+n.lower()):continue
        s=st(k);ref=full.get(k) or N.get(s)
        if not ref:continue
        d=min(dist(P,x) for x in ref)
        if d>6000 and (d<300000 or k in full and a[1].count(' ')>1 and kind in('airport','airport_terminal') and len(k.split())>2):
            # a different airport may stand right here
            if min((dist(P,x) for i in(-1,0,1) for j in(-1,0,1) for x in cell[(int(P[0]//1)+i,int(P[1]//1)+j)]),default=9e9)<4000:continue
            out(rid,'airport',n,town,kind,round(d/1000,1),ref[0][2])
if rule=='most':
    part,parts=int(sys.argv[2]),int(sys.argv[3])
    chain=re.compile(r'kaiser|hilton|marriott|hyatt|holidayinn|bestwestern|motel|super8|daysinn|sheraton|ramada|comfortinn|qualityinn|laquinta|residenceinn|courtyard|hampton|extendedstay|suites|westin|doubletree|fairfield|travelodge|rodeway|howardjohnson|outlet|starbucks|college$|ymca|universityofphoenix|farmersmarket|goodwill|regal|amc|topgolf|cityof|countyof|ibis|novotel|mercure|accor|premierinn|formule|radisson|商旅|福德|天后|宮$|廟$|家樂福|夜市$|棒球場$|公園$|中心$|highway|wilderness|nationalforest|nationalpark|recreationarea|trail|river|canyon|hills?$|beach$|cinema|cinepolis|cinemex|unimed|sesc|toyoko|apa|アパ|ホテル|東横|神社$|公民館$|小学校$|中学校$|oyo|reddoorz|zoohotel|plage|playa|praia|mountain|river|lake$')
    G=C.defaultdict(list)
    q.execute(f"create temp table k1 as select k from {SRC} where main and length(k)>=3 and hash(k)%{parts}={part} group by k having count(*) between 4 and 3000 and sum((replace(kind,'_',' ') in ({','.join(repr(x.lower()) for x in ONE)}))::int)>=3")
    for rid,k,n,la,lo,kind,town in q.execute(f"select rid,k,name,la,lo,kind,town from {SRC} semi join k1 using(k)").fetchall():G[k].append((la/1e5,lo/1e5,rid,lab(kind),n,town))
    print('rows',sum(map(len,G.values())),'names',len(G),round(time.time()-t0),'s',flush=True)
    for k,L in G.items():
        if len(k)<(3 if han(k) else 6) or chain.search(k):continue
        cl=[];H=C.defaultdict(list)
        for p in L:
            y,x=int(p[0]//.01),int(p[1]//.02);hit=None
            for i in(-1,0,1):
                for j in(-2,-1,0,1,2):
                    for c in H.get((y+i,x+j),()):
                        if dist(c[0],p)<900:hit=c;break
                    if hit:break
                if hit:break
            if hit:hit.append(p)
            else:hit=[p];cl.append(hit);H[(y,x)].append(hit)
        cl.sort(key=len,reverse=True)
        if len(cl[0])<3:continue
        big=[c for c in cl if len(c)>=3 and sum(p[3] in ONE for p in c)>=len(c)*.7]
        for c in cl:
            if len(c)>1 or c[0][3] not in BROAD:continue
            p=c[0];near=[(dist(b[0],p),b) for b in big if abs(b[0][0]-p[0])<.4]
            if not near:continue
            d,b=min(near,key=lambda x:x[0])
            if not 1500<d<40000:continue
            around=sum(len(o) for o in cl if dist(o[0],b[0])<40000)
            if len(b)/around>=.6:out(p[2],'most agree',p[4],p[5],p[3],round(d/1000,1),len(b))
if rule=='map':
    R=C.defaultdict(list)
    for n,k,ke,sub,cl,wd,s,w,nn,e in q.execute("select * from 'w/ref.parquet'").fetchall():
        if cl in('university','college','school','hospital','kindergarten','cemetery','grave_yard'):continue
        for x in {k,ke}-{''}:
            if len(x)>=(4 if han(x) else 8) and max(nn-s,e-w)<.6:R[x].append((s,w,nn,e,cl,n,wd))
    q.execute("create temp table k1(k varchar)");q.executemany("insert into k1 values (?)",[]) if 0 else None
    import pyarrow as pa
    ks=pa.table({'k':list(R)});q.register('ks',ks)
    G=C.defaultdict(list)
    for rid,k,n,la,lo,kind,town in q.execute(f"select rid,k,name,la,lo,kind,town from {SRC} semi join ks using(k) where main").fetchall():G[k].append((la/1e5,lo/1e5,rid,lab(kind),n,town))
    UNI={'Hospital','College university','University','Education','Campus building','Hotel','Lodging','Resort','Church','Place of worship','Social or community service','Government office'}
    B0=0
    out_box=lambda p,b:dist(p,(min(max(p[0],b[0]),b[2]),min(max(p[1],b[1]),b[3])))
    chain=re.compile(r'community|elementary|school$|highschool|memorialpark$|cemetery|citypark$|centralpark$|municipal|college$|hospitalregional|hospitalgeneral|公園$|小学校|中学校')
    for k,L in G.items():
        B=R[k]
        if len(L)>400 or chain.search(k):continue
        home=[p for p in L if min(out_box(p,o) for o in B)<=1200]
        if len(home)<2 or len(home)<.6*len(L):continue
        for b in B:
            near=[p for p in L if abs(p[0]-b[0])<.6 and out_box(p,b)<60000];good=[p for p in near if out_box(p,b)<=1200]
            if not good:continue
            for p in near:
                d=out_box(p,b)
                if d<=1500 or p[3] not in BROAD or min(out_box(p,o) for o in B)<=1500:continue
                far=[o for o in near if dist(o,p)<500]
                if len(far)>1 or len(good)<2 or p[3] in UNI:continue
                out(p[2],'map',p[4],p[5],p[3],round(d/1000,1),b[4],len(good))
tag='_'.join(sys.argv[1:]);json.dump(order,open(f'w/ord_{tag}.json','w'));json.dump(sorted(drop),open(f'w/drop_{tag}.json','w'));json.dump(log,open(f'w/log_{tag}.json','w'),ensure_ascii=False)
print(tag,{k:len(v) for k,v in log.items()},round(time.time()-t0),'s')
