// What you can search for in the CES 2027 guide: companies, events, hotels and venues in Las Vegas.
// Booths come from company announcements and press guides, checked against the show's hall numbering. The full
// directory belongs to the show's organizer, so it's linked instead of copied. Events come from the show's public
// schedule and from organizers' own listings. Everything here was collected on December 23, 2026 and can change.
import {halls,findHalls,vegasMoment,booth} from './ces.mjs?v=31';
export const DIRECTORY='https://exhibitors.ces.tech/';
const C='https://www.ces.tech/',hall=id=>halls.find(h=>h.id===id);
// Name, other names, hall, booth, source.
const BOOTHS=[
 ["Aeva","","west","6841","https://www.financialcontent.com/article/bizwire-2026-12-16-aeva-to-showcase-latest-4d-lidar-solutions-for-automotive-defense-and-robotics-at-ces-2027"],
 ["AEye","Lunar Outpost","west","4877","https://www.businesswire.com/news/home/20261208703031/en/AEye-to-Showcase-Software-Defined-Lidar-Across-Automotive-Defense-Smart-Infrastructure-and-Aerospace-at-CES-2027"],
 ["AGC","AGC Automotive","west","4152","https://www.businesswire.com/news/home/20261208200381/en/AGC-to-Exhibit-at-CES-2027"],
 ["Agility Robotics","Digit","north","10502","https://www.globenewswire.com/news-release/2026/12/15/3421416/0/en/agility-robotics-to-showcase-next-generation-humanoid-robot-digit-5-at-ces-2027.html"],
 ["Arbe","Arbe Robotics","west","6318","https://arberobotics.com/ces2027/"],
 ["Aurzen","ZIP projector","central","20348","https://www.prnewswire.com/news-releases/aurzen-to-unfold-whats-next-at-ces-2027-302973272.html"],
 ["Beyont AI Labs","JAPAN TECH","eureka","61415","https://prtimes.jp/main/html/rd/p/000000230.000035215.html"],
 ["BILIGHT","","central","27524","https://www.prnewswire.com/news-releases/bilight-heads-to-ces-2027-for-the-global-debut-of-two-portable-solar-products-302967534.html"],
 ["BILIGHT, second booth","","south3","40055","https://www.prnewswire.com/news-releases/bilight-heads-to-ces-2027-for-the-global-debut-of-two-portable-solar-products-302967534.html"],
 ["Bosch","","central","22307","https://us.bosch-press.com/pressportal/us/en/press-release-33216.html"],
 ["BruxMed","VibeBrux","expo","54607","https://www.prnewswire.com/news-releases/vibebrux-named-a-ces-innovation-awards-2027-honoree-in-digital-health-302947888.html"],
 ["Canaan","Avalon","north","14726","https://www.prnewswire.com/news-releases/canaan-inc-to-unveil-its-latest-consumer-innovations-at-ces-2027-302966393.html"],
 ["Cerence AI","","west","6829","https://www.globenewswire.com/news-release/2026/12/17/3423443/0/en/cerence-ai-advances-in-vehicle-voice-and-vision-experiences-with-an-ai-box-built-on-nvidia.html"],
 ["CES Innovation Awards showcase","","expo","50243","https://www.ces.tech/explore-ces/maps-and-locations/venetian-campus/"],
 ["DEEPX","","north","13719","https://www.webdisclosure.com/press-release/deepx-etr-three-things-youll-only-find-at-the-deepx-booth-at-ces-2027-7sExhnKvK7u"],
 ["DYU","SWFT","north","15916","https://www.einnews.com/pr_news/964356256/dyu-to-showcase-four-new-products-at-ces-2027"],
 ["EcoFlow","","central","21529","https://www.prnewswire.com/news-releases/ecoflow-leads-smart-home-energy-storage-market-with-consecutive-no-1-frost--sullivan-ranking-and-2027-ces-innovation-award-302972445.html"],
 ["ELEGOO","","expo","55754","https://finance.yahoo.com/technology/articles/elegoo-ces-2027-debut-showcasing-140700556.html"],
 ["ESR","","south","30220","https://www.prnewswire.com/news-releases/esr-to-unveil-latest-innovations-at-ces-2027-that-empower-everyday-tech-302970771.html"],
 ["Etherdyne","EtherPower","expo","52344","https://www.prnewswire.com/news-releases/beyond-wireless-charging-etherdyne-showcases-a-cord-free-future-at-ces-2027-302969687.html"],
 ["FF EAI Robotics","Faraday Future|FFR","north","12110","https://www.prnewswire.com/news-releases/ff-eai-robotics-ffr-to-attend-at-ces-2027-with-major-launches-including-education-brain-physical-ai-protoken-shared-cloud-and-robot-world-3-0--302972462.html"],
 ["FORT Robotics","","north","14920","https://www.globenewswire.com/news-release/2026/12/18/3424435/0/en/fort-robotics-to-showcase-its-trust-layer-for-physical-ai-at-ces-2027.html"],
 ["Foxconn","Hon Hai|鴻海","north","10715","https://www.prnewswire.com/news-releases/hon-hai-technology-group-foxconn-to-converge-on-ces-2027-with-automotive-ai-robotics-digital-health-302972472.html"],
 ["Foxconn, electric vehicles","Hon Hai|Foxtron|鴻海","west","5761","https://www.prnewswire.com/news-releases/hon-hai-technology-group-foxconn-to-converge-on-ces-2027-with-automotive-ai-robotics-digital-health-302972472.html"],
 ["GameSir","","central","20558","https://www.prnewswire.com/news-releases/gamesir-brings-the-age-of-ultra-to-ces-2027-302967466.html"],
 ["German Pavilion","Germany|Deutschland|Deutscher Pavillon","expo","50123","https://www.gtai.de/en/meta/events/ces-2027-2052218"],
 ["GIGABYTE","AORUS|Giga Computing|技嘉","north","11502","https://www.gigabyte.com/sg/Events/CES"],
 ["GON FUTURE","","south3","41015","https://www.globenewswire.com/news-release/2026/12/22/3425924/0/en/engineered-to-be-trusted-gon-future-brings-full-chain-embodied-ai-ecosystem-to-ces-2027.html"],
 ["Goochain","","south","35933","https://www.cngoochain.com/new/meet-goochain-at-ces-2027-las-vegas-booth-35933.html"],
 ["HAVIT","","south","30841","https://www.globenewswire.com/news-release/2026/11/11/3400514/0/en/havit-to-showcase-smart-audio-innovation-at-ces-2027.html"],
 ["Hisense","","central","27300","https://www.prnewswire.com/il/news-releases/hisense-to-unveil-worlds-first-multi-primary-rgb-miniled-tv-at-ces-2027-302970529.html"],
 ["Hitachi","日立","north","11116","https://www.hitachi.com/ja-jp/products/digital/events/2026/ev260008/"],
 ["HKC","KOORUI|ANTGAMER","south","30424","https://www.globenewswire.com/news-release/2026/12/23/3426550/0/en/hkc-koorui-and-antgamer-bring-see-what-s-next-to-ces-2027.html"],
 ["Hong Kong Tech Pavilion","HKTDC|HKSTP|香港","eureka","63101","https://mediaroom.hktdc.com/en/press/CiFCbG"],
 ["Husqvarna","Husqvarna Group","expo","51916","https://www.prnewswire.com/news-releases/husqvarna-group-to-showcase-the-future-of-garden-care-at-ces-2027-302955316.html"],
 ["IADIY","IntelliGienic","expo","52171","https://www.iadiy.com/blog/ces-2027-iadiy-intelligienic-edge-ai-sensing"],
 ["Idemitsu","Idemitsu Kosan","north","14722","https://www.businesswire.com/news/home/20261214990458/en/Idemitsu-to-Exhibit-at-CES-One-of-the-Worlds-Largest-Technology-Trade-Shows"],
 ["Impactive AI","Deepflow","eureka","62401","https://www.einnews.com/pr_news/964544194/impactive-ai-brings-forecasting-ai-and-new-deepflow-markettwin-to-ces-2027"],
 ["iPowerUp","","south","35108","https://www.ipowerup.com/ipowerup-solar-charging-cases-ces-2027/"],
 ["Italdesign and UST","","west","4019","https://www.prnewswire.com/news-releases/italdesign-and-ust-to-showcase-an-integrated-approach-to-software-defined-vehicles-at-ces-2027-302970951.html"],
 ["Jackery","","north","13707","https://www.globenewswire.com/news-release/2026/12/21/3425467/0/en/what-s-next-for-solar-power-the-world-s-no-1-solar-generator-brand-will-reveal-it-at-ces-2027.html"],
 ["Japan Pavilion","JETRO|J-Startup|日本","eureka","60215","https://signalnewsbinghamton.com/press-releases/178380/jetro-unveils-ces-2027-japan-pavilion-design-visitors-guide-and-event-lineup/"],
 ["Karofi","","expo","52747","https://www.prnewswire.com/news-releases/karofi-showcases-premium-water-expertise-and-breakthrough-solutions-at-ces-2027-302967878.html"],
 ["Kia","","west","5319","https://theweeklydriver.com/ces-2027-automotive-guide/"],
 ["KOITO","Koito Manufacturing","west","6641","https://www.prnewswire.com/news-releases/koito-to-exhibit-at-ces-2027-302973221.html"],
 ["Korea Pavilion, K-Startup","KISED|Korea|한국","eureka","62817","https://www.prnewswire.com/news-releases/when-intelligence-takes-physical-form-kised-showcases-koreas-robotics-and-advanced-manufacturing-innovations-at-ces-2027-302973444.html"],
 ["KTC","","central","22149","https://www.globenewswire.com/news-release/2026/12/18/3424215/0/en/ktc-unveils-christmas-gaming-monitor-lineup-m27p6s-firmware-plan-and-2027-ces-ai-display-showcase.html"],
 ["Kyocera","","west","6401","https://global.kyocera.com/newsroom/news/2026/001210.html"],
 ["Leopard Imaging","","north","12906","https://www.prnewswire.com/news-releases/leopard-imaging-to-showcase-advanced-intelligent-perception-and-spatial-intelligence-solutions-at-ces-2027-302947928.html"],
 ["LG","LG Electronics","central","21108","https://www.lg.com/us/newsroom/corporate/lg-electronics-to-showcase-lifes-good-where-physical-ai-moves-life-forward-at-ces-2027"],
 ["Lovense","","expo","54832","https://www.prnewswire.com/news-releases/embodied-ai-gets-a-next-generation-interaction-upgrade-at-ces-2027-302954810.html"],
 ["Maxell","マクセル","north","14718","https://www.zaikei.co.jp/releases/3769666/"],
 ["Melt Interface Technologies","Melt Mouse|ContactGlove","south3","41132","https://melt-interface-technologies.com/en/news/538/"],
 ["Monogoto","","north","15138","https://monogoto.io/2026/11/19/monogoto-at-ces-2027-software-defined-connectivity-live/"],
 ["Murata","","west","4300","https://www.prnewswire.com/news-releases/connecting-everything-intelligent-murata-to-showcase-intelligent-system-technologies-for-people-machines-and-environments-at-ces-2027-302956941.html"],
 ["Oshkosh","JLG|Oshkosh Corporation","west","4641","https://www.morningstar.com/news/business-wire/20261215564997/oshkosh-corporation-to-showcase-how-advanced-robotics-intelligent-vehicles-autonomous-equipment-and-connected-ecosystems-are-transforming-essential-industries-at-ces-2027"],
 ["PanGao Leader","Y&G","south","35561","https://www.issuewire.com/yg-pangao-leader-to-debut-flagship-ai-autonomous-wire-free-robotic-lawn-mowers-at-ces-2027-1882096920224460"],
 ["Play For Dream","","central","20145","https://www.prnewswire.com/news-releases/play-for-dream-to-unveil-play-for-dream-4-at-ces-2027-reshaping-immersive-pcvr-experience-302973567.html"],
 ["Polar","Polar 360","expo","53735","https://www.prnewswire.com/news-releases/celebrating-50-years-polar-returns-to-ces-2027-to-showcase-wearable-enterprise-health-solutions-tease-opening-day-consumer-products-302971211.html"],
 ["Primax and Tymphany","Audio Foundry","west","7324","https://www.prnewswire.com/news-releases/primax-tymphany-group-to-showcase-edge-aisf-from-robotics-to-automotive-at-ces-2027-302973367.html"],
 ["Pudu Robotics","","north","13306","https://www.prnewswire.com/news-releases/pudu-robotics-to-return-to-ces-2027-with-north-american-debuts-of-humanoid-and-semi-humanoid-robots-showcasing-expanded-robotics-portfolio-302970633.html"],
 ["Qualcomm","Snapdragon","west","4901","https://www.qualcomm.com/company/events/ces"],
 ["Realbotix","","north","12734","https://www.nasdaq.com/press-release/realbotix-exhibit-ces-2027-2026-10-20"],
 ["Reolink","","expo","52739","https://www.prnewswire.com/news-releases/reolink-brings-a-new-era-of-smart-security-to-ces-2027-evolving-around-you-302961682.html"],
 ["Ruko","","central","28527","https://www.prnewswire.com/news-releases/ruko-to-make-its-ces-2027-debut-with-f11pro-2-plus-rc4-drone-and-new-pocket-gimbal-camera-302968864.html"],
 ["SECO","Clea","north","10433","https://www.seco.com/en/news/seco-to-showcase-clea-2-0-and-edge-ai-computing-platforms-at-ces-2027"],
 ["Seyond","Dane Technologies","west","6540","https://www.globenewswire.com/news-release/2026/12/17/3423377/0/en/seyond-and-dane-technologies-unveil-lidar-collaboration-for-autonomous-inventory-robots-ahead-of-ces-2027.html"],
 ["Siemens","","north","11512 and 11914","https://www.siemens.com/en-us/events/siemens-at-ces/"],
 ["SIJUNG","","south","35915","https://sijung.com/ja/ces/"],
 ["Swiss Pavilion","Switzerland|Schweiz","eureka","62901","https://www.prnewswire.com/news-releases/switzerland-puts-robotics-in-action--swiss-precision-on-show-at-ces-2027-with-24-deep-tech-companies-302969376.html"],
 ["Sylvox","","expo","51923","https://en.prnasia.com/releases/global/sylvox-expands-the-role-of-television-at-ces-2027-from-backyard-entertainment-to-emergency-preparedness-561558.shtml"],
 ["Synopsys","Ansys","west","6601","https://www.prnewswire.com/news-releases/synopsys-to-showcase-ai-powered-engineering-advancements-at-ces-2027-302968232.html"],
 ["Taiwan Intelligent Mobility Pavilion","Taiwan|台灣","west","4577","https://luma.com/58gjya0a"],
 ["Taiwan Tech Arena","TTA|Taiwan|台灣","eureka","62501","https://www.taiwanarena.tech/program-detail/TTACES_2027/"],
 ["TCL","TCL CSOT","central","25008","https://www.prnewswire.com/il/news-releases/tcl-to-showcase-ai-for-real-at-ces-2027-expanding-the-frontiers-of-ai-through-display-innovation-and-an-evolving-intelligent-ecosystem-302967271.html"],
 ["TDK","","central","21907","https://www.tdk.com/en/news_center/press/20261208_01.html"],
 ["Think","","north","13738","https://www.einpresswire.com/article/961421586/think-to-showcase-its-innovative-approach-to-ai-compute-efficiency-at-ces-2027"],
 ["THIRDREALITY","Third Reality","expo","52359","https://www.prweb.com/releases/thirdreality-brings-the-local-first-smart-home-to-life-at-ces-2027-302973546.html"],
 ["TIER IV","Tier Four|Autoware","west","5953","https://www.prnewswire.com/news-releases/tier-iv-to-showcase-scalable-autonomous-driving-solutions-across-chips-and-vehicles-at-ces-2027-302971332.html"],
 ["TITAN Haptics","","central","20758","https://www.prnewswire.com/news-releases/titan-haptics-to-showcase-windows-11-haptics-g-force-emulation-and-next-generation-consumer-products-at-ces-2027-302973171.html"],
 ["U.S. Department of Energy","DOE|Argonne","north","14706","https://www.anl.gov/cels/article/argonne-at-ces-2027"],
 ["Vitalist and MicroEJ","Reebok|VitalOS","expo","51239","https://www.globenewswire.com/news-release/2026/12/16/3422569/0/en/vitalist-to-showcase-vitalos-and-the-reebok-kinetic-smartwatch-at-ces-2027.html"],
 ["VMYTH","Genesis laser","south","36636","https://vmyth.com/blog/ces-2027-preview-meet-vmyth-in-las-vegas/"],
 ["wan AIChef","AIChef ultra","expo","51929","https://www.prnewswire.com/news-releases/wan-aichef-unveils-ultra-at-ces-2027-putting-a-private-chef-on-the-kitchen-countertop-302971181.html"],
 ["Waymo","robotaxi","west","3741","https://www.ces.tech/press-releases/waymo-co-ceo-tekedra-mawakana-to-keynote-at-ces-2027"],
 ["Xcanbot","Mate mobility robot","expo","55129","https://www.globenewswire.com/news-release/2026/11/16/3403617/0/en/fresh-off-its-ifa-2026-accessibility-win-xcanbot-brings-its-full-mate-family-of-smart-mobility-robots-to-ces-2027.html"],
 ["XREAL","Nreal","central","20160","https://x.com/XREAL_Global/status/2135374820875395254"],
 ["Zensys","","eureka","63748","https://www.prnewswire.com/news-releases/zensys-unveils-patented-infrastructure-for-a-home-that-grows-with-you-and-keeps-an-eye-on-home-health-at-ces-2027-302958829.html"],
 ["Zoox","robotaxi|Amazon","west","3519","https://theweeklydriver.com/ces-2027-automotive-guide/"]
];
// No public booth number: name, other names, place, where, access, source.
const ROOMS=[
 ["Samsung","The First Look","wynn","Its own exhibition at Wynn Las Vegas, January 5 to 7","Check with Samsung","https://www.ces.tech/schedule/samsung-the-first-look-2027/"],
 ["NVIDIA","","foundry","Showcase at Fontainebleau","","https://www.nvidia.com/en-us/events/ces/"],
 ["Valeo","","plaza","LVCC Central Plaza, booth CP247","","https://response.jp/release/prtimes/20261217/329652.html"],
 ["BMW","","plaza","LVCC Central Plaza, Silver 3","","https://theweeklydriver.com/ces-2027-automotive-guide/"],
 ["Hyundai Mobis","","west","LVCC West Hall, level 3 meeting rooms","By appointment","https://stockhouse.com/news/press-releases/2026/12/03/hyundai-mobis-to-showcase-robotics-convergence-technologies-beyond-mobility-at"],
 ["FORVIA","Hella|Faurecia","west","LVCC West Hall. Booth number not announced","","https://www.globenewswire.com/news-release/2026/12/02/3414213/0/en/ces-2027-forvia-showcases-how-ai-is-transforming-automotive-technology.html"],
 ["Infineon","","venetian","The Venetian, suite 29-139","","https://www.infineon.com/event/2027/ces-2027"],
 ["LG Display","","foundry","Fontainebleau","By appointment","https://www.prnewswire.com/news-releases/lg-display-to-unveil-worlds-largest-97-inch-oled-tv-panel-with-enhanced-brightness-at-ces-2027-302972723.html"],
 ["ASUS ROG","ASUS|Republic of Gamers|華碩","linq","The LINQ Hotel, level 3, Social A, January 6 to 8","","https://rog.asus.com/event/ces/"],
 ["GIGABYTE showroom","AORUS|技嘉","venetian","The Venetian, level 1, Galileo 903–905","","https://www.prnewswire.com/news-releases/gigabyte-brings-agentic-in-action-to-ces-2027-302964374.html"],
 ["Himax","奇景","venetian","The Venetian, level 2, Titian 2201A","By appointment","https://www.globenewswire.com/news-release/2026/12/21/3424885/8267/en/himax-to-showcase-ultralow-power-always-on-wiseeye-ai-smart-glasses-innovations-and-automotive-display-leadership-at-ces-2027.html"],
 ["xMEMS","","venetian","The Venetian, suite 34-208","By appointment","https://www.businesswire.com/news/home/20261103048460/en/xMEMS-Advances-Edge-AI-with-Solid-State-Cooling-and-Audio-at-CES-2027"],
 ["InnoPhase IoT","","venetian","The Venetian, suite 29-130","By appointment","https://www.prnewswire.com/news-releases/innophase-iot-unveils-the-worlds-smallest-tri-band-wi-fi-7-connected-mcu-with-bluetooth-and-gnss-302967049.html"],
 ["BrainChip","Akida","venetian","The Venetian, suite 29-122, January 5 to 8","By appointment","https://brainchip.com/upcoming-events/ces-2027/"],
 ["USound","","venetian","The Venetian, suite 29-325","By appointment","https://usound.neetocal.com/ces-2027"],
 ["Semtech","","venetian","The Venetian, level 3, Lido 3002","","https://www.businesswire.com/news/home/20261216518838/en/Semtech-Connects-the-Physical-World-to-AI-at-CES-2027"],
 ["Marvell","","expo","Venetian Expo, private suite","By appointment","https://www.marvell.com/company/events/ces-2027.html"]
];
const SPOT={caesars:[36.1172,-115.1750],parkmgm:[36.1040,-115.1750],countryclub:[36.1342,-115.1475],sphere:[36.1212,-115.1621],wynn:[36.1266,-115.1656],venetian:[36.1217,-115.1694],linq:[36.1183,-115.1711],mandalay:[36.08906,-115.17590],cosmo:[36.1097,-115.1746],bellagio:[36.1131,-115.1769],ti:[36.1243,-115.1710],harrahs:[36.1193,-115.1710],renaissance:[36.1276,-115.1543],westgate:[36.1356,-115.1516]};
const at=id=>hall(id)?.xy||SPOT[id],plain=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const list=[...BOOTHS.map(([name,other,h,no,url])=>({name,other,no,hall:h,where:hall(h).name+(no.includes(' and ')?', booths ':', booth ')+no,xy:at(h),access:'',url})),...ROOMS.map(([name,other,h,where,access,url])=>({name,other,no:'',hall:h,where,xy:at(h),access,url}))].map(c=>({...c,key:plain(c.name+' '+c.other)})).sort((a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'}));
// Every typed word has to start a word of the name. Names that begin with what you typed come first.
const fits=(key,q)=>{const w=key.split(' ');return q.split(' ').every(x=>w.some(y=>y.startsWith(x)))||q.length>3&&key.replace(/ /g,'').includes(q.replace(/ /g,''))||/[^\x00-\x7f]/.test(q)&&key.includes(q);};
const rank=(key,q)=>key===q?0:key.startsWith(q+' ')?1:key.startsWith(q)?2:3;
export const all=()=>list;
export const companies=t=>{const q=plain(t);return q?list.filter(c=>fits(c.key,q)).sort((a,b)=>rank(plain(a.name),q)-rank(plain(b.name),q)):[];};
export const atBooth=no=>list.filter(c=>c.no.split(/ and /).some(n=>n.split('-')[0]===String(no)));

const BADGE='CES badge',MEDIA='Media only',RSVP='Sign up first',INVITE='Invitation only';
// Day in January 2027, start, end, name, place, where, access, page, extra words for the search, something to know.
const EVENTS=[
 [4,'13:00','15:00','ShowStoppers LaunchIt','mandalay','Mandalay Bay, level 2, Oceanside F',MEDIA,C+'media-guides/media-days/','startups pitch'],
 [4,'15:00','15:45','CTA Tech Trends to Watch','mandalay','Mandalay Bay, Oceanside C',MEDIA,C+'media-guides/media-days/',''],
 [4,'16:00','19:00','CES Unveiled Las Vegas','mandalay','Mandalay Bay, level 2, Shoreline Exhibit Hall',MEDIA,C+'schedule/ces-unveiled/','preview'],
 [4,'19:00','20:00','Samsung The First Look 2027','wynn','Wynn Las Vegas, Latour Ballroom',RSVP,C+'schedule/samsung-the-first-look-2027/','press conference'],
 [5,'08:00','08:45','LG press conference','mandalay','Mandalay Bay, South Seas ABE',MEDIA,C+'media-guides/media-days/','lg electronics world premiere'],
 [5,'08:00','08:45','Volkswagen press conference','mandalay','Mandalay Bay IJ',MEDIA,C+'media-guides/media-days/','vw'],
 [5,'09:00','09:45','Bosch press conference','mandalay','Mandalay Bay, Banyan ABCD',MEDIA,C+'media-guides/media-days/',''],
 [5,'09:00','09:45','ADT press conference','mandalay','Mandalay Bay, South Seas CD',MEDIA,C+'media-guides/media-days/',''],
 [5,'10:00','10:45','AMD press conference','mandalay','Mandalay Bay, South Seas FIJ',MEDIA,C+'media-guides/media-days/',''],
 [5,'10:00','10:45','Chamberlain Group press conference','mandalay','Mandalay Bay, Reef CF',MEDIA,C+'media-guides/media-days/',''],
 [5,'11:00','11:45','Siemens press conference','mandalay','Mandalay Bay KL',MEDIA,C+'media-guides/media-days/',''],
 [5,'13:00','13:45','Kia press conference','mandalay','Mandalay Bay EF',MEDIA,C+'media-guides/media-days/',''],
 [5,'14:00','14:45','Brunswick press conference','west','LVCC West Hall',MEDIA,C+'media-guides/media-days/','boats'],
 [5,'15:00','15:45','Hisense press conference','central','LVCC Central Hall, booth 27300',MEDIA,C+'media-guides/media-days/',''],
 [5,'15:00','17:30','Intel flagship event','venetian','The Venetian, level 4, Delfino Ballroom',INVITE,'https://www.intel.com/content/www/us/en/newsroom/news/corporate/ces-2027-media-alert.html',''],
 [5,'16:00','18:00','MEMA OE briefing for automotive suppliers','cosmo','The Cosmopolitan',RSVP,C+'explore-ces/affiliated-events/','cars mobility'],
 [5,'17:00','19:00','Accessibility & AgeTech Reception','expo','Venetian Expo, level 1, Casanova 504','Check the page',C+'schedule/','networking party mixer'],
 [5,'18:00','20:00','K-Startup Night','harrahs','Harrah’s Las Vegas',RSVP,'https://luma.com/prmq3916','korea networking party meetup'],
 [5,'18:30','19:45','Waymo keynote','venetian','The Venetian, level 5, Palazzo Ballroom',BADGE,C+'attend/keynotes/','robotaxi tekedra mawakana'],
 [6,'08:30','10:00','State of the Industry and Warner Music Group keynote','venetian','The Venetian, level 5, Palazzo Ballroom',BADGE,C+'attend/keynotes/','cta robert kyncl music opening'],
 [6,'10:40','11:20','CES Foundry keynote with Qualcomm','foundry','Fontainebleau, Breakthrough Stage',BADGE,C+'attend/keynotes/','cristiano amon ai'],
 [6,'11:00','11:40','C Space keynote: WPP','cspace','ARIA, level 2, Mariposa 5',BADGE,C+'attend/keynotes/','cindy rose advertising marketing'],
 [6,'17:00','18:30','Lenovo Tech World keynote','sphere','Sphere, bridge from The Venetian','Separate ticket',C+'attendee-guides/lenovo-keynote/','yuanqing yang','Get the free ticket in person with your badge: LVCC West Hall on Wednesday 10:30 AM–1:30 PM, or The Venetian (Palazzo Ballroom or level 1 near Casanova) 10:30 AM–noon. The line opens at 2:30 PM and nobody gets in after 5:30 PM. No backpacks, laptops or tablets. Check bags in the Venetian Ballroom first.'],
 [6,'18:00','21:00','ShowStoppers','bellagio','Bellagio, Grand Ballroom',MEDIA,'https://www.showstoppers.com/','showcase'],
 [6,'19:00','20:30','CES International Reception','expo','Venetian Expo','Badge, international visitors',C+'attendee-guides/international/','networking party mixer drinks'],
 [7,'10:00','10:40','C Space keynote: Take-Two','cspace','ARIA, level 2, Mariposa 5',BADGE,C+'attend/keynotes/','strauss zelnick gaming games geoff keighley'],
 [7,'11:30','12:40','CTA Foundation Pitch Competition','expo','Venetian Expo, Accessibility Stage',BADGE,C+'articles/accessibility-at-ces-2027-a-sample-itinerary/','startups open path awards'],
 [7,'15:00','17:30','M-Lab Unplugged: AI Mobility Lounge','country','Las Vegas Country Club',RSVP,'https://www.eventbrite.com/e/m-lab-unplugged-2027-the-ai-mobility-lounge-tickets-2003944230137','cars networking meetup'],
 [7,'16:30','18:00','CES First-Timer Meetup','plaza','LVCC Central Plaza, The Garden',BADGE,C+'articles/unlocking-ai-at-ces-2027-a-sample-itinerary/','networking newcomer'],
 [7,'17:00','18:30','CES Foundry Networking Reception','foundry','Fontainebleau, CES Foundry',BADGE,C+'articles/unlocking-ai-at-ces-2027-a-sample-itinerary/','ai quantum party mixer napster'],
 [7,'17:00','19:00','Smart Home Mixer','expo','Venetian Expo, level 1, Casanova 504',BADGE,C+'articles/smarter-living-at-ces-2027-a-smart-home-sample-itinerary/','networking party vivint'],
 [7,'17:00','19:00','Wireless Mixer','expo','Venetian Expo, level 1, Marco Polo 805',BADGE,C+'articles/cta-members-at-ces-2027-a-sample-itinerary/','networking party fairphone'],
 [7,'18:30','19:30','CES Meetup at Close Company','venetian','The Venetian, Close Company bar',BADGE,C+'articles/unlocking-ai-at-ces-2027-a-sample-itinerary/','networking drinks hotel party'],
 [7,'18:30','19:30','CES Meetup at Harvest','bellagio','Bellagio, Harvest',BADGE,C+'articles/unlocking-ai-at-ces-2027-a-sample-itinerary/','networking drinks hotel party'],
 [7,'18:30','19:30','CES Meetup at Breeze Bar','ti','Treasure Island, Breeze Bar',BADGE,C+'articles/unlocking-ai-at-ces-2027-a-sample-itinerary/','networking drinks hotel party'],
 [8,'09:00','11:00','Shark Tank open casting call','expo','Venetian Expo. Wristbands are handed out 9–11 AM',BADGE,C+'schedule/shark-tank-open-casting-call-1/','pitch startups tv'],
 [8,'14:00','16:00','K-Startup Demo Day','expo','Venetian Expo, booth 50765',BADGE,'https://luma.com/pf8ijr9t','korea pitch'],
 [8,'17:00','19:00','Digital Health Mixer','expo','Venetian Expo, level 1, Casanova 504',BADGE,C+'articles/health-innovators-at-ces-2027-a-sample-itinerary/','networking party omron'],
 [8,'17:45','21:30','CES Asia Night','renaissance','Renaissance Las Vegas','Paid ticket','https://www.eventbrite.com/e/ces-asia-night-2027-business-forum-buffet-dinner-tickets-2004110922719','networking dinner party china taiwan'],
 [8,'18:00','21:00','CES & Agentics Foundation Mixer','westgate','Westgate, Sportsbook',RSVP,'https://luma.com/agentics-rqjw','ai agents networking party'],
];
SPOT.country=[36.13431,-115.14745];
const T=(d,t)=>{const [h,m]=t.split(':').map(Number);return vegasMoment('2027-01-0'+d,h*60+m);};
const events_=EVENTS.map(([d,a,b,name,p,where,access,url,more,tip])=>({name,where,access,url,tip:tip||'',hall:p,xy:at(p),at:T(d,a),end:T(d,b),key:plain(name+' '+where+' '+access+' '+more)})).sort((a,b)=>a.at-b.at);
export const events=(t,now)=>{const q=plain(t).replace(/\bparties\b/,'party').replace(/\b(event|keynote|mixer|meetup)s\b/g,'$1'),open=events_.filter(e=>e.end>now);return !q||q==='event'?open:open.filter(e=>fits(e.key,q)).sort((a,b)=>rank(plain(a.name),q)-rank(plain(b.name),q)||a.at-b.at);};

// Where the listed shuttle hotels are, for directions from the hotel itself.
export const HOTELS={'ARIA':[36.1068,-115.1760],'Bellagio':SPOT.bellagio,'Cosmopolitan':SPOT.cosmo,'Encore at Wynn':[36.1295,-115.1647],'Excalibur':[36.0989,-115.1755],'Golden Nugget':[36.1698,-115.1454],'Luxor':[36.0955,-115.1758],'Mandalay Bay':[36.0920,-115.1748],'MGM Grand':[36.1027,-115.1698],'New York-New York':[36.1022,-115.1746],'Park MGM':[36.1047,-115.1752],'Treasure Island':[36.1246,-115.1715],'Vdara':[36.1094,-115.1780],'W Las Vegas':[36.0919,-115.1752],'Wynn':SPOT.wynn};
export const ALSO={'ARIA':['aria resort','aria sky suites'],'Bellagio':['bellagio las vegas'],'Cosmopolitan':['cosmo','cosmopolitan','the cosmopolitan of'],'Encore at Wynn':['encore'],'Golden Nugget':['golden nugget las vegas'],'W Las Vegas':['w','delano','delano at mandalay bay'],'Signature at MGM':['signature at mgm grand','the signature'],'Treasure Island':['ti','treasure island ti'],'The Plaza':['plaza hotel'],'Circa':['circa las vegas'],'Fremont Hotel':['fremont'],'Wynn':['wynn']};
const LODGING=new Set(['Hotel','Lodging','Resort','Casino','Motel','Hostel','Lodge','Service apartment']),NAMED=/^(caesars palace|flamingo|the linq hotel|paris las vegas|harrahs|horseshoe|planet hollywood|the venetian|the palazzo|fontainebleau|resorts world|westgate|sahara las vegas|the strat|circus circus|virgin hotels|rio|four seasons|aria|bellagio|the cosmopolitan|encore at wynn|wynn las vegas|excalibur|golden nugget|luxor|mandalay bay|mgm grand|new york new york|park mgm|treasure island|vdara)$/;
// Hotels among search results. A resort's own name stands for the bars, garages and counters inside it.
export function lodgings(found){
 const big=found.filter(p=>NAMED.test(plain(p.label))),near=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*89800);
 const core=t=>plain(t).replace(/\b(the|hotel|and|casino|las|vegas|nevada|resort|motor|lodge)\b/g,'').replace(/\s+/g,'');return [...big,...found.filter(p=>LODGING.has(p.type)&&!(big.length&&p.type==='Casino')&&!big.some(b=>core(b.label)===core(p.label))&&!/\b(valet|parking|table|poker|slots?|spa|box office|front desk|bar|floor|gaming|pick ?up|lounge|pool)\b/i.test(p.label)&&!big.some(b=>near(b.xy,p.xy)<330))].filter((p,i,a)=>a.findIndex(q=>plain(q.label)===plain(p.label)&&near(q.xy,p.xy)<250)===i);
}
// The place a calendar entry means: a booth, a hall, a company's stand or a well-known venue.
const VENUES=[[/\bsphere\b/i,'sphere'],[/palazzo ballroom|venetian (tower|suite)|\bvenetian\b(?! expo)/i,'venetian'],[/\b(wynn|encore)\b/i,'wynn'],[/mandalay/i,'mandalay'],[/cosmopolitan/i,'cosmo'],[/bellagio/i,'bellagio'],[/\baria\b/i,'cspace'],[/fontainebleau/i,'foundry'],[/westgate/i,'westgate'],[/caesars palace|\bomnia\b/i,'caesars'],[/park mgm|dolby live/i,'parkmgm'],[/las vegas country club/i,'countryclub'],[/renaissance/i,'renaissance'],[/\blinq\b/i,'linq'],[/treasure island/i,'ti'],[/venetian expo|sands expo/i,'expo'],[/(las vegas convention center|\blvcc\b)/i,'central']];
export function placeIn(text){
 const t=String(text),n=t.match(/(?:booth|stand|#)\s*#?\s*(\d{4,5})/i),b=n&&booth(n[1]);if(b){const h=b.halls.find(h=>new RegExp(h.id,'i').test(t))||b.halls[0];return {xy:h.xy};}
 const h=t.match(/\b(west|north|central|south) hall\b|eureka park|c space/i),f=h&&findHalls(h[0])[0];if(f)return {xy:f.xy};
 const v=VENUES.find(([r])=>r.test(t));return v?{xy:at(v[1])}:null;
}

// What's inside each hall, from the show's hall descriptions and its campus maps of September 29, 2026.
const LVCC=C+'media/1kqatmqa/lvcc-map-ces-2027.pdf',VENETIAN=C+'media/nc4b3iqn/venetian-map-ces2027.pdf';
export const HALLS={
 west:{map:LVCC,about:'Everything that moves: self-driving cars, and vehicles for farming, construction and even space.',see:['Vehicle tech','Advanced mobility'],inside:[['Getting here','CES hotel shuttles and the Vegas Loop stop at this hall.'],['Talks','Level 2, W216–W232'],['Meeting rooms','Level 1 W101–W110, level 2 W201–W238, level 3 W301–W327'],['Customer service','Level 1, W102'],['First aid','West Hall lobby'],['Bag check','Outside the hall, for a fee']]},
 north:{map:LVCC,about:'The city and workplace of the future: AI for companies, energy and connected cities.',see:['Enterprise and AI','Energy','IoT infrastructure','Micromobility'],inside:[['Getting here','Through the Grand Lobby from Central Hall.'],['Talks','Level 2, N255–N262'],['Meeting rooms','Lower level N101–N120, upper level N201–N265'],['First aid','North Hall lobby'],['Accessibility desk','North Hall lobby'],['Lost and found','Room N252']]},
 central:{map:LVCC,about:'The biggest names in tech, with TVs, screens, sound and games.',see:['Audio and video','Gaming and XR'],inside:[['Food','In the Grand Lobby, between Central and North Hall. The CTA Stage is there too.'],['First aid','Central Hall 3 lobby'],['Bag check','Outside the hall, for a fee'],['Nursing room','Central C3 lobby']]},
 plaza:{map:LVCC,about:'Outdoors, with demos and The Garden, a lounge with food, drinks and live music.',see:['Outdoor exhibits and demos'],inside:[['Getting here','The Tech Express to Venetian Expo leaves from here. The Monorail and the Vegas Loop are close by.']]},
 south:{map:LVCC,about:'Product design and sourcing from around the world, plus accessories.',see:['Accessories','Design and source','Global pavilions'],inside:[['Getting here','CES hotel shuttles and the Vegas Loop stop at this hall.'],['Meeting rooms','South Connector, upper level, S219–S233'],['International business center','South Connector, S222'],['First aid','South Hall lower lobby'],['Nursing room','South Connector, near S228']]},
 south3:{map:LVCC,about:'Robots, and the parts that make them work.',see:['Robotics','Components'],inside:[['First aid','South Hall lower lobby']]},
 expo:{map:VENETIAN,about:'Tech for better living and health. The CES Innovation Awards winners are in Hall A, booth 50243.',see:['Smart home','Digital health','Lifestyle','Food tech','Global pavilions'],inside:[['Getting here','The Tech Express from the LVCC Central Plaza stops here.'],['Customer service','Level 1, room 305, and level 2, Venetian Ballroom'],['First aid','Level 1, room 310'],['Accessibility desk','Level 1 lobby'],['Bag check','Level 1 near Hall G, and the Venetian Ballroom, for a fee'],['Lost and found','Level 3, Murano 3205']]},
 eureka:{map:VENETIAN,about:'Early-stage startups from around the world, many of them in country pavilions. The Startup Stage is here too.',see:['Startups'],inside:[['Getting here','Level 1, down the escalators from Halls A–D.'],['First aid','Level 1, room 310'],['Bag check','Level 1 near Hall G, for a fee']]},
 cspace:{map:C+'media/brxhbspe/c-space-map-ces2027.pdf',about:'Where advertising, media and entertainment people meet. Talks and meetings instead of booths.',see:['Advertising','Media','Entertainment'],inside:[['Getting here','The CES 7 shuttle runs here from the LVCC and Venetian Expo, Wednesday to Friday.'],['Talks','East level 1, Joshua 9'],['Badge pickup','East level 2, Mariposa Foyer'],['Customer service','East level 1, Joshua 8'],['Nursing room','West level 2']]},
 foundry:{map:LVCC,about:'A show within the show for AI and quantum: talks, demos and networking. Level 4.',see:['AI','Quantum'],inside:[['Getting here','A short walk from West Hall.']]}
};
export const inHall=id=>list.filter(c=>c.hall===id).sort((a,b)=>(parseInt(a.no)||1e6)-(parseInt(b.no)||1e6)||a.name.localeCompare(b.name));
export const eventsIn=(id,now)=>events_.filter(e=>e.hall===id&&e.end>now);

// From the show's own visitor pages.
export const HELP=[
 ['Bags','Two small bags each, under 12 × 17 × 6 inches. No rolling bags of any size. Every entrance has a bag search, and clear bags are faster.'],
 ['Bag check, for a fee','LVCC outside Central Hall and West Hall, Venetian Expo level 1 near Hall G, and the Venetian Ballroom.'],
 ['First aid','LVCC: Central Hall 3 lobby, North Hall lobby, South Hall lower lobby and West Hall lobby. Venetian Expo: level 1, room 310.'],
 ['Nursing rooms','LVCC: Central C3 lobby, South Connector near S228, North Hall near N253, and across from West Hall entrance W3. Venetian Expo: level 2, Venetian Ballroom foyer. ARIA: West level 2.'],
 ['Lost and found','LVCC North Hall room N252, and Venetian Expo level 3, Murano 3205.'],
 ['Wi-Fi','Free in the exhibit halls and lobbies at the LVCC and the Venetian campus, at CES Foundry, and on level 2 at ARIA.'],
 ['Accessibility desks','LVCC North Hall lobby and Venetian Expo level 1 lobby.'],
];
// Name, what to know, page, link text.
export const RIDES=[
 ['Downtown','CES 5 runs between the LVCC and the Downtown hotels. The city’s free Downtown Loop then covers Fremont Street, the Arts District and Symphony Park. The city lists Sunday–Thursday 11 AM–6 PM, Friday and Saturday 3–10 PM.','https://www.lasvegasnevada.gov/Residents/Parking-Transportation/Downtown-Loop','Downtown Loop'],
 ['ARIA Express tram','Free between Park MGM, ARIA and Bellagio. Usually 8 AM until at least midnight.','https://www.vegasmeansbusiness.com/listing/aria-express-tram/32064/','ARIA Express'],
 ['City buses','The Deuce runs along the Strip and Downtown. $4 a ride, $6 for 2 hours, $8 for 24 hours, $20 for 3 days. Contactless cards work for single rides.','https://www.rtcsnv.com/ways-to-travel/fares-passes/','Fares and passes'],
 ['Zoox robotaxi','Driverless rides on the Strip and Downtown, to the LVCC, Sphere and the airport. Book in the Zoox app.','https://zoox.com/journal/las-vegas','Zoox in Las Vegas'],
 ['From the airport','Taxis: Terminal 1 outside baggage claim, doors 1–4, or Terminal 3 near door 52. Uber and Lyft: Terminal 1 garage level 2, or Terminal 3 garage valet level.','https://www.harryreidairport.com/taxi-and-ride-share/ride-share','Airport pickup'],
];
// Which section of the guide answers a word like "bags" or "airport".
export const TOPICS=[[/^(bags?|luggage|backpack|suitcase|coat|wi-?fi|first aid|doctor|medic|nursing|lactation|lost|accessib|wheelchair|security|emergency)/,'Bags, first aid and other help'],[/^(downtown|fremont|loop|tram|deuce|bus|rtc|zoox|robotaxi|fare|pass|free)/,'Free rides, fares and robotaxis'],[/^(uber|lyft|taxi|cab|ride ?share|airport|parking)/,'Taxi, rideshare and airport'],[/^(badge|registration|pick ?up)/,'Pick up your badge'],[/^(monorail|tech express|vegas loop|between)/,'Between the halls'],[/^(hours|open|traffic|crowd|days)/,'Days and busy times'],[/^(companies|exhibitors?|directory)/,'Companies'],[/^(schedule|agenda|program)/,'Events']];
export const topic=t=>{const q=plain(t);return TOPICS.filter(([r])=>r.test(q)).map(x=>x[1]);};
