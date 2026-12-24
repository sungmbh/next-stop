# Parks, campuses, stadiums and the like that have a Wikidata entry, with their outlines' boxes.
import duckdb,glob,os
q=duckdb.connect();q.execute("set threads=2;set memory_limit='3GB'")
q.execute("create macro norm(s) as regexp_replace(lower(strip_accents(s)),'[^\\p{L}\\p{N}]+','','g')")
q.execute("""copy (select names.primary as name, norm(names.primary) k, norm(coalesce(names.common['en'],'')) ke, subtype, class, wikidata, bbox.ymin s, bbox.xmin w, bbox.ymax n, bbox.xmax e from read_parquet('w/lu/*.parquet')
 where wikidata is not null and names.primary is not null and subtype in('park','education','recreation','medical','protected','entertainment','horticulture','golf','landuse','managed','developed','religious','cemetery') and class not in('industrial','residential','commercial','retail','military','pitch')) to 'w/ref.parquet' (format parquet)""")
print(q.execute("select count(*),count(distinct k) from 'w/ref.parquet'").fetchall())
