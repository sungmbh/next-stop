# Rules for AI assistants working on Next Stop

Two assistants work on this repo: Claude Code and Instinct AI. The owner may
give a change request to either one. These rules apply equally to both.

## When the owner asks for a change

- The assistant that was asked makes the change. The other assistant's
  agreement is not needed.
- A change request is also the owner's approval to merge and publish that
  change. Carry it through to the live site: edit, test, push a branch, open a
  pull request, merge it, publish, then check the live result. Do not ask for a
  separate go-ahead.
- Stop and ask only if the request is unclear, a test fails and cannot be fixed,
  or the change would break a rule below.
- Say plainly what changed, what was tested and what was not.
- Never call a change live until the published version has been checked.

## Before starting

- Fetch the latest `main` and start a new branch from it.
- Check open pull requests and recent branches. If the other assistant has
  unmerged work on the same part of the app, tell the owner before editing.
- Never overwrite, revert, force-push or delete the other assistant's work
  unless the owner asks for that.

## Branches

- Claude Code uses `claude/<topic>`. Instinct AI uses `instinct/<topic>`.
- Never commit or push directly to `main`.
- Merge only your own pull request, and only for a change the owner asked for.

## Limits

- Never change deployment configuration, including `_headers`.
- Never add credentials, API keys or tokens.
- Never add fixed personal coordinates, including in tests, comments, commit
  messages or pull requests. Home and Office presets stay on-device only.
- Leave the `.bin` data files alone unless the request is about them.
- Wrong pins are left out while searching, never deleted from the data, so a new data build needs nothing extra.
  `borrowed()` in `marks.mjs` drops a "sight" that carries a famous place's name but sits elsewhere in the same region.
  It leaves out churches of a congregation, businesses of that name, copies in other countries, and addressed branches of
  museums. `withoutFalseStations()` in `stations.mjs` does the same for stations, and `rankWaypoints()` for sights that
  OpenStreetMap has once in town. Lower limits were tried and hid real libraries and hotels. In worldwide search a place
  with `star` (fame 25 or more) leads and shows once. Run `node test-waypoints.mjs` after touching any of this.
- After any build of place data, run `python3 tools/clean-places.py` on the city lists and
  `tools/places/15-clean.py` on the worldwide files, so broken text and closed places don't come back.
- CES 2027 facts live in `ces.mjs` and hide themselves after January 9, 2027. Change
  them only from the official pages on ces.tech.
- Companies and events for CES are in `cesdata.mjs`. Add a booth only from the company's
  own announcement, and don't bulk-copy the official directory: its terms don't allow it.
- Don't use the CES logo. The organizer requires written permission, which this app doesn't
  have. Write "CES®" and keep the trademark note in the guide. The guide uses our own
  badge, `mark()` in `cesguide.mjs`: keep it free of the show's logo, lettering and colors.

## Publishing

The live site is the Cloudflare Pages project `next-stop-quick-6g7d`, production
branch `main`. It uses direct upload, so merging alone does not publish.

Whoever makes a change publishes it: Claude Code publishes its own updates and
Instinct AI publishes its own. The owner does not have to ask for it separately.
A publish always contains the whole of `main`, so fetch `main` again right before
publishing. That way it never drops the other assistant's latest work.

1. Before merging, check that the live files match `main`. If they differ,
   someone published work that is not in the repo. Bring it into the repo or ask
   the owner; do not overwrite it.
2. After merging, fetch `main` again and export a clean copy of it. Never
   publish from a working folder or an unmerged branch.
3. Remove `AGENTS.md`, `CLAUDE.md`, `README.md`, `LICENSE` and `tools/` from the copy. Keep `_headers`.
4. Publish the whole copy to production and record the commit hash with it.
5. Check that the live files match `main`. If the site is broken, roll back to
   the previous deployment and tell the owner.

**Keep the worldwide place files.** The live site also has thousands of files named
`/poi-w-<number>.bin` (places, about 1.1 GB) and `/poi-h-<number>.bin` (neighborhoods,
about 27 MB). The nationwide US names are in `/poi-n-<number>.bin`, and the files `/poi-w-m-<region>-<number>.bin`
and `/poi-w-c-<number>.bin` hold more places by any word in their name, stations and street corners (about 200 MB).
They're too big for this repo, so `main` only has their indexes: `poi-w.bin`, `poi-h.bin`, `poi-n.bin`,
`poi-m-<region>.bin` and `poi-c.bin`. A publish that leaves them out breaks place search around the
world. Start every publish from the live deployment's `files` map, keep every
`/poi-w-*.bin`, `/poi-h-*.bin` and `/poi-n-*.bin` entry exactly as it is, and only replace what comes from `main`. If your
publishing tool can't do that, stop and tell the owner. After publishing, check that
`/poi-w-0.bin`, `/poi-h-0.bin`, `/poi-n-0.bin`, `/poi-w-m-tw-0.bin` and `/poi-w-c-0.bin` still load. If those files are gone, roll back.

Publish only to that project. Do not change its settings or touch any other
project in the account. Every published change must be in `main` first, or the
other assistant's next publish will erase it.

### How Claude Code publishes

Run the session in the `next-stop` cloud environment. The Default one has a saved
Cloudflare token that replaces the upload token, so uploads there are refused.

1. With the Cloudflare connector's `execute` tool, read the live deployment's
   `files` map and get the project's `upload-token` (valid for about 30 minutes).
2. Build a clean copy of `main`. A file's key is the first 32 hex characters of
   `blake3(base64(content) + extension without the dot)`.
3. With `curl`, send the token as the `Authorization` bearer to
   `/pages/assets/check-missing`, `/upload` and `/upsert-hashes`. This works for
   large `.bin` files too. Never commit or keep the token.
4. With the connector, run `check-missing` again and stop if anything is missing.
   Then create the deployment with `manifest`, `branch=main`, `commit_hash` and
   the `_headers` file from `main`. Leaving `_headers` out removes the site's
   security rules.
5. Download every live file and compare it with `main`. If the site is broken,
   roll back to the previous deployment.

### The worldwide place files

`area.mjs` reads them, `poi-w.bin` says where each one is. They hold open places from
Overture Maps, cut into areas with about the same number of places each. The first half
has places people travel to, the second half shops, services and offices. The scripts that
make them are in `tools/places/` and aren't published. Each file's key is the first 32 hex
characters of `sha256("poi-w|" + build + "|" + number)`, where `build` is `v` in the index,
so a new build never mixes with an old one. Replace all files and the index together.
The neighborhood files work the same way: `hoods.mjs` reads them, `poi-h.bin` is their index,
and the key is made from `"poi-h|" + build + "|" + number`. `poi-h-top.bin` is a normal file.

### Finding a place by any word in its name

`more.mjs` reads `/poi-w-m-<region>-<number>.bin`: `tw` is all of Taiwan, `sf`, `la` and `lv` hold what the city's own
list leaves out, and `st` is every train station, metro station and ferry terminal in the world. Each file is a slice of
the names sorted by every word they can be searched from, so a search opens one or two files. The index `poi-m-<region>.bin`
has the first key of each file, and `v` names the build: replace an index and its files together. On the live site, a file's
key is the first 32 hex characters of `sha256("/" + file name + "|" + build)`. `stations.mjs` uses `st`
only when the text has a word like "station", "ferry" or 車站 in it, and splits off a city typed after the name. `corners.mjs` reads `/poi-w-c-<number>.bin`, the
street corners of the US and Canada by area. If one of these files can't load, search goes on without it.
The scripts are `tools/places/12` to `14`, `tools/places/15-clean.py` for cleaning, and `tools/build-corners.py`. `starts()` in `more.mjs` is used by the build too,
so rebuild the files if you change it.

### Why the search is home-made

Checked in December 2026 on the same data and the same searches. Don't repeat it unless something has changed:

- MiniSearch put 170 of 210 business names in the top three, the app 166. Its index took 9 to 19 seconds to build
  and 330 to 575 MB of memory for one US region on a desktop computer, which is too much for a phone.
- uFuzzy is light but only level with the app (252 against 253 of 298). FlexSearch and Orama found less, and Fuse.js needs
  1.6 seconds for one search.
- On 197 landmarks, street corners and stations, the app put 187 first and Transitous's open-source geocoder 99. The geocoder is
  already used for places outside the app's own lists.

### What a search understands besides a name

- "Caltrain station", "捷運站", "U-Bahnhof", "bart": a kind of station and no name. `stationKind` in `nearest.mjs` recognizes
  it in English, Chinese, German, Korean, French, Spanish and Italian, and `nearestStations` lists the closest six. It uses
  the built-in timetables for Caltrain, BART, Muni Metro, the MRT, high-speed rail, the Las Vegas Monorail and the Vegas Loop.
  Everything else comes from Transitous's `map/stops`, at most three requests, kept for 30 minutes. A box wider than about
  0.3 degrees in a big city answers "too many stops". "Subway", "metro", "muni" and "train" alone still search names.
- "coffee near Union Square", "台北101附近的咖啡廳": `askedNear` in `area.mjs` splits it, `nearSpot` in `app.js` finds the place
  (`nearWorld` outside the five cities) and lists what's closest to it. "near me" is dropped, because results are around you already.
- "Trader Joe's Castro": `inHoods` lists the ones in that part of town, or the closest ones with their distance from it.
  In the five cities `borders.mjs` has the real outlines (`poi-borders-*.bin`, made by `tools/borders/`), so "in Nantun" means
  inside its border and distances count from the border. Elsewhere the files only have centers and sizes, so `nextDoor` in
  `hoods.mjs` decides which neighborhood a store is really in, and `middle` corrects a big one from its parts. Transit stops are in the files too: `isStop` keeps their names off
  the rows. A nearby town counts as well ("Costco Henderson"). Warehouses, offices, pharmacies and gas pumps come after the store.
- "Din Tai Fung" and "鼎泰豐": `brands.mjs` pairs the names of Taiwan's chains, because many branches are on file in one language only.
- "USPS Rincon Center": `besideSpot` tries the last words as a building or landmark. It only runs when nothing carries the whole text.
- Two streets that pass each other without a mapped crossing get a corner marked "approximate position" (`passing` in `corners.mjs`).
- Short names for hospitals and schools in Taiwan are in `shortNames` in `venues.mjs`. Each full name must be in the landmark list.

## Open source and worldwide trips

This repository is meant to be public: write every commit, pull request and
comment for anyone to read. No personal details, keys or places.

`globe.mjs` plans trips through Transitous. Its rules (https://transitous.org/api/)
require that the app stays open source and non-commercial, shows its sources link
and a contact link, and makes few requests. Keep those links, don't add automatic
refreshes, and don't search it while someone is still typing outside Worldwide mode.

Street maps: `poi-map-<area>.bin` holds the main roads and rails, and `poi-map-<area>-x-y.bin`
the small streets in squares of 0.1 degrees, loaded when you zoom in. The Bay Area map covers more
than the San Francisco screen, so Worldwide borrows it, and the other areas' maps, for trips
there (`regions` in `map.mjs`).

Line paths: `poi-paths-sf.bin` and `poi-paths-tp.bin` hold one encoded piece of track or street per
pair of stops. `traced(leg)` in `sf.mjs` and `tp.mjs` joins them. Rebuild the San Francisco file with
its timetables, because the stop numbers must match.

Walking maps: `poi-walk-<city>-<cell>.bin` holds sidewalks, paths and streets, and `poi-way-<city>.bin`
lists the cells and station entrances. San Francisco's covers the city and about 3 km around every BART
station. `walkLine()` in `app.js` tries the phone's own map first. Where there is none it asks Transitous
once, only for a trip someone opens or a plain walk, never for every option in the list.

Tapping a line in a trip opens its next departures. Each engine has a `later(leg, after)`
for that, which returns this line's `times` and the `others` that make the same ride.
Transitous is asked once per tap (at most three pages at a busy stop), never on a timer.

`street.mjs` gets walking, cycling and driving routes from Transitous too. Ask for
one only when the owner opens that tab or leaves the route, never in a timer.
`mix.mjs` plans YouBike plus MRT trips in and around Taipei. A ride is a normal leg
with `kind:'bike'`, and the trip has `bike:true`. It does a rough pass first, then
asks for live counts only where they matter, and looks up at most three trips'
street routes online (kept per pair of racks), so keep it light.

`bikes.mjs` asks YouBike's own service for live counts, at most 20 stations per
request and only when they're on screen. The service isn't documented, so it can
change; Taipei City's feed is the backup. `poi-bikes.bin` is the station list,
made from https://apis.youbike.com.tw/json/station-min-yb2.json on Dec 24, 2026.
Rebuild it now and then so new stations show up. `voice.mjs` decides what the spoken directions say and when.

Two things to keep when changing Taiwan trips. Taichung's high-speed hall, MRT station and Xinwuri train station share an
indoor passage that neither the trip service nor the street tiles know. It's in `passages` in both `walk.mjs` (the drawn walk) and
`globe.mjs` (the minutes), and the two lengths must match. The minutes come from the 412 m in a straight line, not from a timed
walk. And when two parts of a trip are joined, the walk between them counts once.

`street()` can fail because the service is busy (429). `findWay()` then asks again a few times and says so, and only says that
street details are missing when the service answered without a route. A drive that ends 100 m or more from the pin says how far.

`poi-hsr.bin` holds two high-speed rail timetables, each by weekday. `trains` is
a normal week (`from`/`to`: Dec 7-13, 2026) used for any date. `exact` is an official
timetable for its own dates only (`exact.from` to `exact.to`), such as a holiday
week. Put newly downloaded dates in `exact`, at most seven days, and replace
`trains` only with a week that has no holidays. Then raise the `v=` on that file in
`globe.mjs`. Never put the TDX key or a token in this repository or the app.

`poi-paths-tp.bin` holds the road or track between each pair of stops. It is
lined up with the order of the lists in `taipei.bin`, so if the paths or stops in
`taipei.bin` change, rebuild it or routes will be drawn wrongly.

## Opening the app

People open this app at a bus stop on a weak signal. On a slow 4G connection the first departures should show within 4 seconds.

- `index.html` lists every startup module, so they load at once. After raising any `?v=`, run `node tools/preload.mjs`
  (`--check` tells you if you forgot). It also stops you if a module would load under two versions.
- A new visitor starts in their own city (`firstCity()` in `app.js`), never in Taipei by default.
- `nearbyLines(xy,null,early)` calls `early` with the first answer. It goes on screen right away, and the ways back and the
  walking times follow. Don't make the first departures wait for anything else.
- Big files wait until the first departures are in (`firstRows`): stops for the map, parks and water, and in Taipei the
  street map. New large downloads at startup belong behind it too.
- `tt-where.mjs` says where each `tt-*.bin` timetable has stops, so only those that serve you are loaded. After building one,
  run `node tools/timetable-cells.mjs`.

## Without a signal

`sw.js` keeps the app on the phone, so it opens underground too, with timetables, saved stops, search and trips from what's stored.

- After raising any `?v=` or changing any code file or `index.html`, run `node tools/preload.mjs`, then `node tools/offline.mjs`.
  The second one lists every code file with its fingerprint in `offline.json`. `sw.js` keeps a file only if it matches, and the page
  only when every file is there, so what opens offline is always one complete release.
- Never change a code file without raising its `?v=`. Phones that kept the old one would show it for up to an hour of use.
- The page itself comes from the network whenever that answers within 2.5 seconds, so a new release shows at once.
- A city's place lists are kept after the first search there, and on Wi-Fi without one. Worldwide has no timetables, so only the
  map, search and saved places work there.
- `/api/` and other sites are never kept. A minute after the signal is gone, `liveTag()` says "Not live" on every screen, and the
  five cities switch to the timetable.
- Every `import` needs a `?v=`. A file without one isn't kept, and then nothing opens offline. `tools/preload.mjs` stops you.
- To switch all this off on every phone, publish `{"off":true}` as `offline.json`.
- `node tools/test-offline.mjs` opens, searches and plans without a signal, and tries a half-finished release and the switch.

## Timetables that run out

Agencies publish a few weeks at a time. After a file's last day, `usual()` in `sf-schedule.mjs` goes on with that agency's most
recent normal week and the trip list says so (`past()` in `sf.mjs`). That's a safety net: still load the new timetable when it's out,
and raise the `?v=` where the file is fetched. Taiwan's public holidays, when buses and the MRT run like on a Sunday, are in
`twdays.mjs`. Add each new year from the government's office calendar, which usually comes out around May.

`node tools/test-basics.mjs` checks all of this, and `node test-waypoints.mjs` checks search. Run both before publishing.

## Favorites

A saved line is found again by its line, direction and stop. Only Muni, BART and Caltrain get the two-way card from the
built-in timetable (`paired()` in `app.js`), and only at stops they really serve: AC Transit has a 22 too.
Every other line in the Bay Area, and everything in Worldwide, is asked about once per stop (`askStop`), shared by all
favorites there and kept for 90 seconds. Don't add more questions than that. If the service lists a run at the next stop
only, that stop stands in under its own name. `plainWays()` in `globe.mjs` drops a direction mark that means nothing.

## Which trips are listed

Every city's trips go through `sensible()` in `trips.mjs` before they're shown. It drops trips that change onto a line you could have stayed on, that use the same bus twice, or that add a change without saving time or walking, and trips with a ride of less than 200 m. Put rules like these there, not in one city's planner.

## Languages

Write all screen text in English in the code. `i18n.mjs` swaps in the translation as text appears. When you add or change a sentence, add the same English text, with `{0}` for the parts that change, to `lang-zh-tw.mjs`, `lang-zh-cn.mjs`, `lang-de.mjs` and `lang-ko.mjs`. Text without a translation stays in English. Bump the `?v=` numbers of the language files in `i18n.mjs`, and of `i18n.mjs` in every file that imports it.

For a later trip, or when the live feed is down, `planned()` in `tp.mjs` works out Taipei bus times from `poi-tp-times.bin`, the city's
published timetable. It holds when a bus leaves its first stop, or how often one does, and the usual pace gives the time at your stop, so the
screen says "Timetable" and never "Live". The file is lined up with the order of `bus.paths` in `taipei.bin`: rebuild it when that changes, and
every few months, with `tools/build-taipei-bus-times.py`. `tools/taipei-bus-return.py` compares it with recordings of the live feed and writes
the shifts for the way back (kept in `tools/taipei-bus-return.json`). On Dec 29, 2026 the times were within 10 minutes of the live feed for 85% of stops on the
way out and 77% on the way back.

`node tools/test-trips.mjs <sf|tp|tc> <trips> <seed> <out.json>` plans random trips and checks every option for things that can't be right. Run it
after changing a planner or `trips.mjs`.

Taipei bus times come from two city files, read together in `readLive()` in `tp.mjs`: the countdown per stop, and the stop each bus last reached. The countdown jumps to the next bus the moment one pulls in, so `withClosest()` puts the bus that's really there back in front. Never drop a coming bus because of the walk to the stop. Mark it with `soon` instead, and the screen shows it in grey. After changing this, compare with a recording of both files, because a wrong guess here makes people miss their bus.

Opening the app again goes straight back to a trip that's under way (`underWay()` in `app.js`): walking to a stop, riding, or a chosen trip that's about to leave. Everything else starts at the home screen, with a card to go back. Phones close apps they put aside, so `keepTrip()` stores the trip on the device when the app is hidden and `bringBack()` restores it at the next start. If you change what a trip, guide or ride holds, check that it survives this, and raise the `f` number when old copies can't be read any more.

## Live predictions (Bay Area)

`_worker.js` answers `/api/rt` with 511.org's regional trip updates, and `_routes.json` keeps every other path static. It needs the
Pages secret `KEY_511`; never put the key in the repository. A direct upload has to send `_worker.js` and `_routes.json` as the
deployment's worker parts, not as static files. Without the relay the app still works on the trip service and timetables.

`live.mjs` turns the feed into times. A stop missing from a trip's list has been passed, so never fill it in from the timetable.
The trip service (Transitous) can squash the stops ahead of an early vehicle onto one time; `squashed()` in `globe.mjs` drops
those rides.
