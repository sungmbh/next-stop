# Next Stop

A personal, non-commercial transit web app. It opens on a map, finds a place, and shows how to get there by public transport, including how to walk to the right stop or station exit.

- **Taipei:** live city buses, checked against where each bus really is, and the MRT timetable, planned on the device. Later trips use the city's published bus timetable.
- **San Francisco Bay Area:** live departures and trips for every operator (Muni, BART, Caltrain, AC Transit, SamTrans, VTA, Golden Gate, ferries and more) where the operator sends live data, from [Transitous](https://transitous.org/). Muni, BART and Caltrain timetables are built in for the map and for when that can't load.
- **Las Vegas:** city buses, the Monorail and a CES 2027 guide: open a hall to see what's in it, find companies, booths and events, plan your day with travel times, and see the shuttle for your hotel. The guide's badge is our own drawing, not the show's logo.
- **Los Angeles, Santa Barbara to Orange County:** street map, places, transit and driving routes, with live departures where the operator sends them. Published timetables are built in for West Hollywood Cityline and PickUp, Big Blue Bus, Culver CityBus, LADOT DASH and Commuter Express, Long Beach Transit, Montebello, Pasadena, Norwalk, Commerce, Beach Cities, Cerritos and Santa Barbara MTD. Torrance Transit and Glendale Beeline aren't included yet.
- **Lines near you, anywhere:** tap the blue dot to see every line nearby with its next departures and where it goes.
- **Walking, cycling and driving:** street routes with spoken directions, and live YouBike counts across Taiwan.
- **On board:** the stops tick past as you ride, with an alert one stop before yours. It follows your GPS, or the timetable underground.
- **Languages:** English, Traditional and Simplified Chinese, German and Korean, for the screens, the spoken directions and dictation. It starts in the phone's language; change it in the city menu.
- **Everywhere else:** trips and departures from [Transitous](https://transitous.org/), a free community-run service.

Live at https://next-stop-quick-6g7d.pages.dev

## Privacy

There are no accounts or analytics. The one server part is a small relay (`_worker.js`) that fetches the Bay Area's live predictions from [511.org](https://511.org/open-data) with the operator's key and hands the same answer to everyone; it receives nothing about you. The same relay fetches Taichung's bus predictions from [TDX](https://tdx.transportdata.tw/). Saved places, recent places, calendar events and the trip you're on stay on the device. For trips in the Bay Area, Las Vegas, Los Angeles and worldwide, for driving, cycling, long walks and walks outside the built-in street maps, and when the built-in Taipei timetables have no route, the start and destination are sent to Transitous. So is your position for the list of lines near you and for a stop's departures, except in Taipei. So is the text of a worldwide search, or of an address search in Las Vegas and Los Angeles. Driving times send the start and destination to [TomTom](https://www.tomtom.com/) for live traffic, through the same relay. The **Uber** and **Lyft** buttons send the start and destination to that company only when you tap them. **Open Waymo**, and on Android **Compare prices in Obi**, copy your destination to the clipboard. Outside the five cities, the app downloads place lists for the area you're in or search in from its own site, and searches them on the device. For YouBike counts, the numbers of the stations near the start and destination are sent to YouBike. Google Calendar access is optional and read-only.

## Running it

It's plain static files with no build step. Serve the folder with any web server and open `index.html`.

## Contact

Questions or problems: open an [issue](https://github.com/sungmbh/next-stop/issues).

## License

The code is under the [MIT License](LICENSE). The bundled data files (`*.bin`) are **not** covered by it and keep their own terms:

| Data | Source and terms |
|---|---|
| Bay Area walking paths (`poi-walk-sf-*.bin`) | [Overture Maps Foundation](https://docs.overturemaps.org/attribution/) transportation: © OpenStreetMap contributors, ODbL |
| BART station entrances outside San Francisco (`poi-way-sf.bin`) | [511.org](https://www.511.org/), via the copy kept by [Transitous](https://transitous.org/) |
| Street maps, walking paths, station exits, some places | © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright); [OpenMapTiles](https://www.openmaptiles.org/), [OpenFreeMap](https://openfreemap.org/) |
| Places | [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), with about 280 pins removed that carried the name of an airport, station or landmark in the wrong spot. The worldwide list (`poi-w*.bin`, about 72 million places) had about 2,400 such pins removed and about 140,000 mapped parks, schools, stadiums and similar places added from OpenStreetMap, ODbL |
| More places in Taiwan, the Bay Area, Los Angeles and Las Vegas, by any word in their name (`poi-m-*.bin`) | The same places from [Overture Maps Foundation](https://docs.overturemaps.org/attribution/) |
| Stations and ferry terminals worldwide (`poi-m-st.bin`), street corners in the US and Canada (`poi-c.bin`) | [Overture Maps Foundation](https://docs.overturemaps.org/attribution/): © OpenStreetMap contributors, ODbL; corners also use other road data Overture lists there |
| World-famous places (`poi-far.bin`) | [Wikidata](https://www.wikidata.org/), CC0. Built with `tools/build-famous-places.py` |
| City names | [GeoNames](https://www.geonames.org/), CC BY 4.0 |
| Muni and BART timetables (`sf-muni.bin`, `sf-ba.bin`) and the paths of their lines (`poi-paths-sf.bin`) | [511.org](https://www.511.org/), BART via the copy kept by [Transitous](https://transitous.org/) |
| Caltrain timetable (`sf-ct.bin`) | [Caltrain GTFS](https://data.trilliumtransit.com/gtfs/caltrain-ca-us/caltrain-ca-us.zip), December 24, 2026 |
| Los Angeles area and Santa Barbara bus timetables (`tt-*.bin`) | Each operator's GTFS feed as listed in the [Mobility Database](https://mobilitydatabase.org/), December 24, 2026: City of West Hollywood, Big Blue Bus, Culver CityBus, LADOT, Long Beach Transit, Montebello, City of Commerce, Pasadena Transit, Norwalk Transit, Beach Cities Transit, Cerritos, Santa Barbara MTD. Built with `tools/ingest-timetables.py` |
| San Francisco addresses and streets | [DataSF](https://data.sf.gov/) |
| Taichung door numbers | [臺中市政府資料開放平臺](https://opendata.taichung.gov.tw/) (Open Government Data License) |
| Taichung bus and MRT timetables (`poi-tc-bus.bin`) and live bus predictions | Ministry of Transportation and Communications, Taiwan, [TDX](https://tdx.transportdata.tw/). Built with `tools/ingest-taichung-bus.py` |
| Taipei transit and bus timetable (`poi-tp-times.bin`), backup YouBike counts | [Taipei City open data](https://data.taipei/) |
| YouBike stations (`poi-bikes.bin`) and live counts | [YouBike](https://www.youbike.com.tw/) |
| Taiwan High Speed Rail timetable (`poi-hsr.bin`), Taipei bus and MRT paths (`poi-paths-tp.bin`) | Ministry of Transportation and Communications, Taiwan, [TDX](https://tdx.transportdata.tw/), via [tdx-gtfs-mirror](https://github.com/jcanizalez/tdx-gtfs-mirror) |
| Neighborhoods, districts and small towns (`poi-h*.bin`) | [Overture Maps Foundation](https://docs.overturemaps.org/attribution/) divisions: © OpenStreetMap contributors, ODbL; Esri Community Maps and geoBoundaries, CC BY 4.0. Doubles merged, stations added from the places above |
| Bay Area, Las Vegas and Los Angeles maps (`poi-map-*.bin`, `poi-areas-*.bin`), buildings and places in Las Vegas and Los Angeles (`poi-*-lv*.bin`, `poi-*-la*.bin`) | [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), including © OpenStreetMap contributors, ODbL |
| CES 2027 shuttles, halls and badge pickup (`ces.mjs`, `poi-vegas.bin`) | Facts from the show's own [transportation flyer and pages](https://www.ces.tech/attendee-guides/transportation/), flyers of September 29 and October 22, 2026. Shuttle paths and stop pins are our own estimates. This app isn't affiliated with CES |
| Vegas Loop stations (`vegas.mjs`) | The CES 2027 [transportation flyer](https://www.ces.tech/media/02tnll0c/final-ces-2027-transportation-flyer-10-5.pdf) for the stations, news reports for Fontainebleau, OpenStreetMap for the tunnels. Positions and CES hours are estimates |
| How much slower driving is in cities (`app.js`) | Average speed and congestion from the [TomTom Traffic Index](https://www.tomtom.com/traffic-index/ranking/) 2025 |
| Las Vegas Monorail stations, hours and ride times (`vegas.mjs`, `poi-vegas.bin`) | [Las Vegas Monorail](https://www.lvmonorail.com/) |
| CES 2027 companies, events and help (`cesdata.mjs`) | Hall contents from the show's [hall descriptions and campus maps](https://www.ces.tech/explore-ces/maps-and-locations/), September 29, 2026. Facts collected on December 23, 2026 from company announcements, press guides, the show's [public schedule](https://www.ces.tech/schedule/) and organizers' own event pages. Each entry links to its page or to the [official directory](https://exhibitors.ces.tech/), which isn't copied here. CES® is a registered trademark of the Consumer Technology Association, which isn't affiliated with this app |
| Passenger airports (`airports.json`) | [OurAirports public-domain data](https://ourairports.com/data/), December 24, 2026. Scheduled-service large, medium, small airports and seaplane bases with IATA codes. Fields: IATA, name, latitude, longitude, municipality, country, large-airport flag. Airport reference points are not terminal entrances. |
| Airport MRT express (`airport-mrt.mjs`) | [Taoyuan Metro station timetables](https://www.tymetro.com.tw/tymetro-new/en/_pages/travel-guide/timetable-A1), December 24, 2026; express/extended express only between A1 and A13, no live changes or commuter services. Coordinates for mapped terminal access and stations from OpenStreetMap. |
| Driving times with live traffic | [TomTom Routing API](https://developer.tomtom.com/), asked when you open the Drive tab |
| Worldwide trips, driving and cycling routes | [Transitous and its sources](https://transitous.org/sources/) |
