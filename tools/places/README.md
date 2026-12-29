# Worldwide place files

These scripts turn a release of Overture Maps into the `/poi-w-<number>.bin` files that `area.mjs` reads. They aren't
part of the site, so leave `tools/` out of a publish. They need Python with `duckdb`, `numpy` and `pyarrow`, about 60 GB
of disk and 8 GB of memory. Run them from the same working folder, in this order:

1. `sh 1-download.sh <release>`
2. `2-filter.py 0` to `2-filter.py 3` (can run side by side): keeps open, named places above a confidence limit.
3. `3-landmarks.py`: parks, schools, stadiums and so on that have an outline and a Wikidata entry.
4. `4-check-pins.py air` (set `AIRPORTS` to the path of `airports.json` in this repo), `4-check-pins.py map`, and `4-check-pins.py most 0 6` to `most 5 6`: finds pins with the name
   of an airport or a mapped place in the wrong spot. Read a sample of `w/log_*.json` before going on.
5. `5-split.py 12`: cuts the world into 2 x 4,096 areas.
6. `6-write.py 0 4 w/tiles` to `6-write.py 3 4 w/tiles` (side by side): one file per area. The first time, write
   `{"up":[],"down":[],"new":{}}` to `w/extra.json`.
7. `7-add-landmarks.py`: confirms pins inside a mapped outline, marks pins with the same
   name outside it as doubtful, and adds mapped places that are missing. Then run step 6 again.
8. `8-index.py`: writes `w/poi-w.bin`, the list of areas. It goes in the root of this repo.
   Raise the number after `/poi-w.bin?v=` in `area.mjs` so phones fetch the new one.

In each file, `weak` is 0 for a confirmed place, 2 for one with a single source and 1 for a doubtful one.

# Neighborhood files

`hoods.mjs` reads `/poi-h-<number>.bin` to know that "Ichiran Shibuya" means Ichiran in Shibuya. After steps 1 to 6:

9. Download the one file of `theme=divisions/type=division` for the same release to `w/div.parquet`, then run
   `9-outlines.py <release>` (sizes, read straight from the release) and `9-neighborhoods.py`: names, positions and sizes.
10. `node 10-neighborhood-files.mjs`: merges doubles and writes `w/hoods/<number>.bin`, plus `poi-h.bin` (where each
    file is) and `poi-h-top.bin` (well-known ones anywhere) in the root of this repo. Areas the release lacks are at
    the top of the script. Raise both numbers after `?v=` in `hoods.mjs`.

# Files by any word in a name

`more.mjs` and `stations.mjs` read these. After steps 1 to 7:

12. `12-region-rows.py <tw|sf|la|lv> <repo> <region>.jsonl`: the places of a region. The US ones skip what the city's own list has.
13. `node 13-region-files.mjs <region> <region>.jsonl <repo> <folder>`: cuts them into files for the live site and
    writes the index `poi-m-<region>.bin` into the repo. US places can also be found by their street address.
14. `14-stations.py <folder> stations.jsonl <repo>`, then step 13 with `st`: stations and ferry terminals, from the
    named rows of `theme=base/type=infrastructure`.

15. `15-clean.py`: repairs broken text ("CafÃ©", "S &amp K") and takes out closed and nameless places, with the rules of
    `tools/clean-places.py`. Run `rows` on each `<region>.jsonl` before step 13, `world` after step 8 and `names` on the
    `poi-n` files. It rewrites only the files that need it and updates the index in the repo. How to call it is at the top.

`tools/build-corners.py` makes the street corners of the US and Canada from the named rows of `theme=transportation/type=segment`.
After a rebuild, raise the number after `?v=` where the index is loaded, and publish the index and its files together.
