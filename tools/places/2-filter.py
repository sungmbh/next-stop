# Keep named, open places above the same confidence limits as the city lists, one row each.  2-filter.py part
import duckdb,time,sys
part=int(sys.argv[1]);q=duckdb.connect();q.execute(f"set threads=1;set memory_limit='3GB';set temp_directory='w/duck{part}';set enable_progress_bar=false")
import os
t=time.time();files=[f'w/full/{i:02d}.parquet' for i in range(16) if i%4==part and not os.path.exists(f'w/a{i:02d}.parquet')]
q.execute("""create macro clean(s) as trim(regexp_replace(s,'[\\s\\x00-\\x1f]+',' ','g'))""")
q.execute("""create macro norm(s) as regexp_replace(lower(strip_accents(s)),'[^\\p{L}\\p{N}]+','','g')""")
MAIN="('food_and_drink','lodging','arts_and_entertainment','cultural_and_historic','geographic_entities','sports_and_recreation','education','travel_and_transportation','community_and_government')"
KEEP2="('department_store','shopping_mall','market','bookstore','supermarket','grocery_store','convenience_store','hospital','pharmacy_and_drug_store','bank_or_credit_union','clinic_or_treatment_center')"
for f in files:
    n=f[-10:-8]
    q.execute(f"""copy (with a as (select clean(names.primary) as name, names.common as com, list_transform(names.rules,lambda x: x.value) as alts, confidence as cf, coalesce(taxonomy.primary,basic_category,'') as kind, coalesce(basic_category,'') as basic,
      coalesce(taxonomy.hierarchy[1],'') as top, addresses[1].freeform as street, addresses[1].country as cc, operating_status as st, addresses[1].locality as town, bbox.ymin as la, bbox.xmin as lo, list_transform(sources,lambda x: x.dataset) as ds
      from read_parquet('{f}') where names.primary is not null and coalesce(operating_status,'')<>'permanently_closed'),
     b as (select *, top in {MAIN} or basic in {KEEP2} as main, top in ('food_and_drink','lodging','arts_and_entertainment') as food from a where length(name)>0 and basic<>'atm' and kind<>'atm' and (len(list_filter(ds,lambda d: d not in ('BrightQuery','Overture')))>0 or st='open' and cf>=.9))
     select left(name,90) as name, norm(name) as k,
      left(array_to_string(list_filter(list_distinct([clean(x) for x in list_concat([com['en'],com['zh-Hant'],com['zh'],com['zh-TW'],com['ja'],com['ko']],coalesce(alts,[])) if x is not null]),lambda x: length(x)>0 and norm(x)<>norm(name)),' '),70) as alt,
      left(clean(split_part(coalesce(street,''),',',1)),40) as street, cc, left(clean(coalesce(town,'')),40) as town, cast(round(la*1e5) as int) as la, cast(round(lo*1e5) as int) as lo, kind, top, cast(cf as float) as cf, main, len(list_filter(ds,lambda d: d not in ('BrightQuery','Overture')))=0 as reg
     from b where cf>=case when food then .12 when main or top in ('shopping','health_care','lifestyle_services') then .35 when top='services_and_business' then .77 else .6 end)
     to 'w/a{n}.parquet' (format parquet, compression zstd)""")
    print(f,round(time.time()-t),'s',flush=True)
