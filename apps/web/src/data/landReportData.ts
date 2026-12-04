export type LandReportArticleKind = 'Land Report' | 'Town Guides';

export interface LandReportArticleSection {
  heading: string;
  paragraphs: string[];
}

export interface LandReportArticle {
  id: string;
  kind: LandReportArticleKind;
  categoryLabel: string;
  townGuideNumber?: string;
  areaName?: string;
  region?: string;
  dateLabel: string;
  monthGroup: string;
  sortOrderLatest: number;
  topScore: number;
  readTime: string;
  title: string;
  subtitle: string;
  coverImage: string;
  keyTakeaways: string[];
  sections: LandReportArticleSection[];
}

export interface LandReportNote {
  id: string;
  author: string;
  date: string;
  body: string;
  attachedArticleId: string;
}

export const LAND_REPORT_ARTICLES: LandReportArticle[] = [
  {
    id: 'lr-2026-11-ridge',
    kind: 'Land Report',
    categoryLabel: 'SITE FEASIBILITY',
    region: 'Catskills & Hudson Valley',
    dateLabel: 'NOV 18, 2026',
    monthGroup: 'NOVEMBER 2026',
    sortOrderLatest: 12,
    topScore: 98,
    readTime: '5 MIN READ',
    title: 'Evaluating Ridge Lots With Ready Three-Phase Power',
    subtitle:
      'Why utility pole setbacks and moderate ridgeline grades shave up to 28% off rural site-prep budgets before excavation starts.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ef7e94681ee9de81a3a06b626b543c2926eb76b4-2859x1608.jpg',
    keyTakeaways: [
      'Parcels within 220 ft of overhead distribution lines typically avoid secondary pole sets and $25K–$45K underground trenching.',
      'South-facing ridgeline shelves between 6% and 12% slope drain naturally while supporting simple pier or frost-wall foundations.',
      'Pre-screened narrow footprints reduce tree clearing width and preserve privacy screens from town roads.',
    ],
    sections: [
      {
        heading: '1. Overview & Topography Context',
        paragraphs: [
          'Across upland rural corridors in the Catskills and Hudson Valley, buyers often gravitate toward dramatic hilltop panoramas without pricing in the civil engineering required to reach them. Steep switchback driveways quickly become the single largest hidden cost on raw acreage.',
          'Our November land screening focuses on secondary benches situated roughly one-third below the crest. These natural shelves deliver broad valley sightlines and winter solar gain while keeping driveway grades comfortably under 10%.',
        ],
      },
      {
        heading: '2. Zoning, Access & Utility Infrastructure',
        paragraphs: [
          'Verifying town highway curb-cut rules and existing overhead power capacity before signing a purchase contract prevents costly redesign cycles. Where roadside lines already exist, shallow trenching along a shared driveway corridor simplifies both power and fiber drops.',
          'Combined with early soil percolation probes along the lower contour, upland benches consistently clear county septic setbacks with compact absorption fields.',
        ],
      },
      {
        heading: '3. Recommended TIE Architecture Pairing',
        paragraphs: [
          'Linear modular bar plans such as Small Bar and Medium Bar align parallel to contour lines, minimizing cut-and-fill volume. Stepped entry decks accommodate gentle cross-slopes naturally without pouring tall retaining walls.',
        ],
      },
    ],
  },
  {
    id: 'tg-06-callicoon',
    kind: 'Town Guides',
    categoryLabel: 'TOWN GUIDE #06',
    townGuideNumber: 'TOWN GUIDE #06',
    areaName: 'Callicoon, NY',
    region: 'Western Catskills',
    dateLabel: 'NOV 09, 2026',
    monthGroup: 'NOVEMBER 2026',
    sortOrderLatest: 11,
    topScore: 94,
    readTime: '6 MIN READ',
    title: 'Callicoon, NY: River Ridges, Mixed Forest & Small-Lot Potential',
    subtitle:
      'Delaware River corridor zoning notes, seasonal drainage patterns, and walkable village proximity for weekend retreats.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/2cf4ed2e0519d420750b4361167185248c16a209-1920x1079.jpg',
    keyTakeaways: [
      'Town zoning accommodates single-family and thoughtful low-footprint guesthouses outside mapped FEMA floodplains.',
      'Well depths along upper Callicoon ridges average 260–380 ft with reliable bedrock yields.',
      'Strong weekend occupancy driven by the walkable hamlet, farmers market, and Upper Delaware recreation.',
    ],
    sections: [
      {
        heading: '1. Regional Character & Land Inventory',
        paragraphs: [
          'Just over two hours northwest of New York City, Callicoon balances working agricultural valleys with elevated hemlock-and-maple ridgelines overlooking the Delaware River.',
          'Unlike denser Hudson Valley pockets, 3-to-8 acre parcels here frequently include existing stone walls, mature hardwood canopy, and quiet gravel town roads with lighter traffic.',
        ],
      },
      {
        heading: '2. Zoning, Slope & Septic Feasibility',
        paragraphs: [
          'While lowland riverfront lots require careful flood-elevation verification, upland parcels above 1,100 ft contour sit well clear of floodplain overlays. Glacial till soils typically perk cleanly outside shallow shale ledges.',
          'Driveway sight-distance approvals from Sullivan County or Town of Delaware highway superintendents are straightforward when curb cuts sit on straight road segments.',
        ],
      },
      {
        heading: '3. Optimal TIE Standards for Callicoon',
        paragraphs: [
          'Small L and Medium Bar schemes respond especially well to Callicoon ridge clearings—framing sheltered courtyard decks away from northwest winter winds while capturing morning light.',
        ],
      },
    ],
  },
  {
    id: 'lr-2026-10-waterfront',
    kind: 'Land Report',
    categoryLabel: 'WATER & SETBACKS',
    region: 'Delaware & Sullivan Counties',
    dateLabel: 'OCT 24, 2026',
    monthGroup: 'OCTOBER 2026',
    sortOrderLatest: 10,
    topScore: 91,
    readTime: '5 MIN READ',
    title: 'Building Responsibly Near Streams & Spring-Fed Acreage',
    subtitle:
      'Mapping 100-foot vegetative buffers, wetland delineations, and pier-foundation strategies on water-rich parcels.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/f94c4aa7e6be63695fa7d3f0f3794cda6098ebd3-968x645.jpg',
    keyTakeaways: [
      'True spring-fed parcels need early wetland flagging before staking driveway centerlines.',
      'Keeping septic absorption fields upslope at least 100 ft from intermittent streams satisfies state watershed rules.',
      'Elevated helical-pile or pier footprints minimize root disturbance around riparian corridors.',
    ],
    sections: [
      {
        heading: '1. Why Water Parcels Require Earlier Engineering',
        paragraphs: [
          'Buyers are consistently drawn to land with seasonal brooks, ponds, or natural springs. Yet unmapped hydric soils can shrink a seemingly generous 10-acre parcel into a narrow buildable envelope.',
          'Ordering a preliminary spatial hydrology check and walking the perimeter immediately after autumn rain reveals exactly where runoff concentrates.',
        ],
      },
      {
        heading: '2. Infrastructure Buffers & Siting Strategy',
        paragraphs: [
          'Separating the house pad and septic reserve onto well-drained upland soil preserves the stream corridor as a natural foreground view rather than an engineering obstacle.',
          'Culvert sizing at driveway crossings should account for peak spring snowmelt rather than dry-season flow.',
        ],
      },
      {
        heading: '3. Recommended TIE Architecture Pairing',
        paragraphs: [
          'Elevated ADUs and Dogtrot pavilions connect seamlessly via timber boardwalks, creating open breezeways oriented directly toward the sound of moving water.',
        ],
      },
    ],
  },
  {
    id: 'tg-05-saugerties',
    kind: 'Town Guides',
    categoryLabel: 'TOWN GUIDE #05',
    townGuideNumber: 'TOWN GUIDE #05',
    areaName: 'Saugerties, NY',
    region: 'Hudson Valley',
    dateLabel: 'OCT 12, 2026',
    monthGroup: 'OCTOBER 2026',
    sortOrderLatest: 9,
    topScore: 96,
    readTime: '6 MIN READ',
    title: 'Saugerties, NY: Thruway Access & Year-Round Hybrid Homes',
    subtitle:
      'How proximity to Woodstock, Kingston, and ski hills shapes lot values, permitting timelines, and rental yields.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/1159fe243b18c5b35cd5a42aaef8496424784adf-2091x1394.jpg',
    keyTakeaways: [
      'Direct Exit 20 access compresses Friday evening transit times under 2 hours from Manhattan.',
      'Active local short-term rental registration framework rewards compliant, owner-occupied hybrid properties.',
      'Bluestone bedrock pockets require quick depth-to-rock probing before finalizing basement vs. slab.',
    ],
    sections: [
      {
        heading: '1. Market Dynamics & Buyer Demand',
        paragraphs: [
          'Sitting between the Hudson River and the Catskill Escarpment, Saugerties combines immediate highway access with quiet mountain meadows toward Blue Mountain and Quarryville.',
          'That dual pull supports both full-time remote households and hybrid owners offsetting carrying costs during peak summer and foliage weeks.',
        ],
      },
      {
        heading: '2. Geology, Clearing & Municipal Process',
        paragraphs: [
          'Ulster County soils vary sharply from deep sandy loam near Esopus Creek to shallow bluestone ledges along upland ridges. Slab-on-grade or frost-protected pier foundations dramatically limit rock hammering costs.',
          'Building department reviews move predictably when full mechanical and energy-code sheets are submitted cleanly as a unified set.',
        ],
      },
      {
        heading: '3. Optimal TIE Standards for Saugerties',
        paragraphs: [
          'Hybrid owners favor Village or Big Bar layouts paired with an integrated owner-lock closet and guest mudroom entry tailored to four-season Hudson Valley living.',
        ],
      },
    ],
  },
  {
    id: 'lr-2026-09-perc',
    kind: 'Land Report',
    categoryLabel: 'DUE DILIGENCE',
    region: 'Multi-Region',
    dateLabel: 'SEP 21, 2026',
    monthGroup: 'SEPTEMBER 2026',
    sortOrderLatest: 8,
    topScore: 95,
    readTime: '4 MIN READ',
    title: 'Why Soil Perc Tests Should Come Before Your Land Offer',
    subtitle:
      'A practical field dispatch on contingencies, conventional vs. engineered septic sizing, and realistic feasibility timelines.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/cb20f6045bd543fcfb6ddd1dab9ca1c5dfdda84d-2500x1406.jpg',
    keyTakeaways: [
      'A 14-to-21 day soil-testing contingency protects buyers from $35K+ raised-mound surprises.',
      'Deep test pits paired with percolation rates confirm both wastewater capacity and footing bearing soil.',
      'Scheduling your site engineer before attorney review closes keeps closing momentum intact.',
    ],
    sections: [
      {
        heading: '1. The Hidden Gap Between Cheap Acreage & Buildable Land',
        paragraphs: [
          'Discounted rural parcels often linger on public portals for one core technical reason: restrictive clay hardpan or shallow seasonal water tables.',
          'While engineered mound systems solve many tight sites, budgeting blindly for a conventional gravity trench can turn an attractive purchase price upside down.',
        ],
      },
      {
        heading: '2. Sequencing Feasibility in Three Clean Steps',
        paragraphs: [
          'First, overlay parcel boundaries against LiDAR slope, wetlands, and tax-map frontage. Second, walk the high-ground envelope with a local excavator to dig two 6-foot test pits. Third, map the house pad relative to both sun path and septic reserve.',
        ],
      },
      {
        heading: '3. Recommended TIE Architecture Pairing',
        paragraphs: [
          'Because TIE Standards lock bedroom count and daily fixture load upfront, septic engineers can size absorption trenches accurately before bespoke architectural detailing begins.',
        ],
      },
    ],
  },
  {
    id: 'tg-04-livingston-manor',
    kind: 'Town Guides',
    categoryLabel: 'TOWN GUIDE #04',
    townGuideNumber: 'TOWN GUIDE #04',
    areaName: 'Livingston Manor, NY',
    region: 'Sullivan Catskills',
    dateLabel: 'SEP 10, 2026',
    monthGroup: 'SEPTEMBER 2026',
    sortOrderLatest: 7,
    topScore: 92,
    readTime: '5 MIN READ',
    title: 'Livingston Manor, NY: Fly-Fishing Creeks & Woodland Compounds',
    subtitle:
      'Understanding multi-acre rural zoning, scenic clearing budgets, and micro-hospitality appeal along Willowemoc Creek.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/04ab563b1dfe835fb05cc7ff78340793bd0f649c-1428x952.jpg',
    keyTakeaways: [
      'Multi-acre wooded parcels give compounds genuine acoustic privacy even near town amenities.',
      'Selective tree thinning preserves old-growth canopy while opening southern winter sunlight.',
      'Strong year-round hospitality demand anchors 2- and 3-bedroom cabin economics.',
    ],
    sections: [
      {
        heading: '1. Place & Micro-Market Profile',
        paragraphs: [
          'Known for its trout streams, craft breweries, and independent inns, Livingston Manor continues to attract buyers seeking quieter wooded land with lively weekend town culture nearby.',
        ],
      },
      {
        heading: '2. Site Prep & Selective Clearing',
        paragraphs: [
          'Most raw tracts here are densely forested in beech, birch, and maple. Rather than clear-cutting a wide field, selective clearing along a winding 12-foot driveway creates immediate arrival drama while keeping clearing costs predictable.',
        ],
      },
      {
        heading: '3. Optimal TIE Standards for Livingston Manor',
        paragraphs: [
          'Dogtrot and Small Bar pairings sit effortlessly inside tight woodland clearings with blackened cedar or matte pine cladding.',
        ],
      },
    ],
  },
  {
    id: 'lr-2026-08-adu-corridors',
    kind: 'Land Report',
    categoryLabel: 'ZONING & ADUS',
    region: 'Northeast & Berkshires',
    dateLabel: 'AUG 22, 2026',
    monthGroup: 'AUGUST 2026',
    sortOrderLatest: 6,
    topScore: 89,
    readTime: '4 MIN READ',
    title: 'ADU-Friendly Zoning Corridors Expanding Across Rural Towns',
    subtitle:
      'How updated municipal accessory-unit ordinances let landowners phase builds without subdividing acreage.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/6291807c0e984876fd3354a0b0d0766dad65e3a4-3000x1688.jpg',
    keyTakeaways: [
      'Accessory units under 900 sq ft increasingly bypass prolonged planning-board subdivision hearings.',
      'Stubbing extra septic capacity during Phase 1 saves $12K–$18K when adding a guest studio later.',
      'Compact studios give multi-generational families independent acoustic separation.',
    ],
    sections: [
      {
        heading: '1. Phased Development Without Subdivision',
        paragraphs: [
          'Subdividing rural parcels can easily add 9 to 15 months of surveying, road-frontage reviews, and legal expenses. By contrast, building a primary house plus a detached accessory unit keeps title simple.',
        ],
      },
      {
        heading: '2. Infrastructure Planning for Phase 1 & Phase 2',
        paragraphs: [
          'Running conduit for future solar battery tie-ins and sizing your well pump for two dwellings up front ensures Phase 2 feels like a weekend plugin rather than a second dig.',
        ],
      },
      {
        heading: '3. Recommended TIE Architecture Pairing',
        paragraphs: [
          'TIE ADU models share clean gable proportions and cladding palettes with Small Bar and Big L residences for a cohesive compound aesthetic.',
        ],
      },
    ],
  },
  {
    id: 'tg-03-bovina-center',
    kind: 'Town Guides',
    categoryLabel: 'TOWN GUIDE #03',
    townGuideNumber: 'TOWN GUIDE #03',
    areaName: 'Bovina Center, NY',
    region: 'Delaware County',
    dateLabel: 'AUG 07, 2026',
    monthGroup: 'AUGUST 2026',
    sortOrderLatest: 5,
    topScore: 87,
    readTime: '5 MIN READ',
    title: 'Bovina Center, NY: Open Meadow Valleys & Dark-Sky Acreage',
    subtitle:
      'Evaluating solar orientation, wind exposure on open pastureland, and farm-road setbacks in Delaware County.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/0f5263dfe5a28414c0af35a27e244a75b3bdae26-1920x1439.jpg',
    keyTakeaways: [
      'Former pasture hills require zero tree clearing for house pads, speeding early civil schedules.',
      'High-wind ridge orientations benefit from deep covered porches and triple-pane glazing specs.',
      'Minimal light pollution makes Bovina ideal for expansive stargazing terraces.',
    ],
    sections: [
      {
        heading: '1. Open Pastoral Topography',
        paragraphs: [
          'Bovina Center trades dense canopy for sweeping dairy-farm hillsides and long agricultural stone walls. Because earthwork access is wide open, crane or panelized deliveries encounter far fewer pinch points.',
        ],
      },
      {
        heading: '2. Microclimate & Solar Envelope Strategy',
        paragraphs: [
          'Positioning living wings along south-southeast contours shelters outdoor decks from prevailing winter gusts while capturing unobstructed passive solar warmth.',
        ],
      },
      {
        heading: '3. Optimal TIE Standards for Bovina Center',
        paragraphs: [
          'Big L and Big Bar layouts anchor open hillsides decisively with crisp gabled silhouettes.',
        ],
      },
    ],
  },
  {
    id: 'lr-2026-07-driveways',
    kind: 'Land Report',
    categoryLabel: 'INFRASTRUCTURE',
    region: 'Rural Construction',
    dateLabel: 'JUL 19, 2026',
    monthGroup: 'JULY 2026',
    sortOrderLatest: 4,
    topScore: 90,
    readTime: '5 MIN READ',
    title: 'The True Cost per Linear Foot of Rural Driveways & Trenching',
    subtitle:
      'Benchmarking gravel base depth, geotextile fabric, drainage swales, and electric conduit runs before closing.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/21c3d5937fc6be2849f260fedf6ddf04ce335583-1920x1080.jpg',
    keyTakeaways: [
      'A proper 12-foot compacted gravel access road with ditching averages $42–$68 per linear foot.',
      'Setting house sites within 350 ft of public road frontage balances quiet privacy with predictable hardscape budgets.',
      'Laying spare communication conduit inside the primary electric trench adds minimal cost during excavation.',
    ],
    sections: [
      {
        heading: '1. Why Long Drives Quietly Reshape Budgets',
        paragraphs: [
          'A quarter-mile driveway across undulating forest sounds romantic on paper, yet 1,300 feet of clearing, sub-base aggregate, culverts, and utility poles routinely consumes $80K–$130K before a single footing is poured.',
        ],
      },
      {
        heading: '2. Smart Siting Without Sacrificing Privacy',
        paragraphs: [
          'A gentle 180-to-300-foot curve through natural tree cover completely screens the home from road view while keeping civil work lean and winter snowplowing effortless.',
        ],
      },
      {
        heading: '3. Recommended TIE Architecture Pairing',
        paragraphs: [
          'Compact Small Bar and Medium Bar floorplans maximize usable site budget so capital goes into tactile timber, glazing, and outdoor living rather than excessive asphalt.',
        ],
      },
    ],
  },
  {
    id: 'tg-02-berkshires',
    kind: 'Town Guides',
    categoryLabel: 'TOWN GUIDE #02',
    townGuideNumber: 'TOWN GUIDE #02',
    areaName: 'Great Barrington, MA',
    region: 'Southern Berkshires',
    dateLabel: 'JUL 06, 2026',
    monthGroup: 'JULY 2026',
    sortOrderLatest: 3,
    topScore: 88,
    readTime: '6 MIN READ',
    title: 'Great Barrington, MA: Stretch Energy Code & Scenic Bylaws',
    subtitle:
      'Navigating Massachusetts clean-energy building rules, hillside overlays, and four-season cultural demand.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/ded91fd7dff1c8e196b45fb49c6c6b2759d09593-1920x1610.jpg',
    keyTakeaways: [
      'High-performance airtight envelopes and heat-pump systems satisfy Massachusetts Stretch Code seamlessly.',
      'Scenic Mountain Act reviews apply primarily above mapped elevation lines—verify parcel elevation early.',
      'Strong multi-generational demand anchored by Tanglewood, ski slopes, and farm-to-table hubs.',
    ],
    sections: [
      {
        heading: '1. Land Market & Regulatory Baseline',
        paragraphs: [
          'The Southern Berkshires command premium finish expectations alongside progressive energy efficiency mandates. Pre-engineered mechanical and insulation assemblies eliminate costly field redesigns under Stretch Code.',
        ],
      },
      {
        heading: '2. Topography & Conservation Commissions',
        paragraphs: [
          'Working harmoniously with local Conservation Commissions around vernal pools and upland meadows starts with clear boundary staking and low-impact drainage swales.',
        ],
      },
      {
        heading: '3. Optimal TIE Standards for the Berkshires',
        paragraphs: [
          'Village and Big L estates fit naturally into mixed meadow-and-woods lots designed for multi-decade family gatherings.',
        ],
      },
    ],
  },
  {
    id: 'lr-2026-06-solar-siting',
    kind: 'Land Report',
    categoryLabel: 'PASSIVE DESIGN',
    region: 'All Regions',
    dateLabel: 'JUN 18, 2026',
    monthGroup: 'JUNE 2026',
    sortOrderLatest: 2,
    topScore: 85,
    readTime: '4 MIN READ',
    title: 'Solar Orientation & Microclimate: Getting Free Comfort on Your Lot',
    subtitle:
      'Rotating roof ridges and deck overhangs by 15 degrees cuts winter heating loads while shading summer glass.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/587b6922dcc49971227c705f20ce91d8019a438b-940x788.png',
    keyTakeaways: [
      'Aligning main window walls within 20 degrees of true south optimizes passive winter heat gain.',
      'West-facing decks benefit from vertical cedar screens or deciduous tree shade during August afternoons.',
      'Simple 24-inch roof overhangs block high summer sun automatically without mechanical louvers.',
    ],
    sections: [
      {
        heading: '1. Passive Performance Begins With Site Staking',
        paragraphs: [
          'Long before insulation R-values are calculated, turning the primary living pavilion toward low winter sun delivers effortless thermal comfort and brighter interiors throughout gray winter months.',
        ],
      },
      {
        heading: '2. Microclimate Windbreaks & Outdoor Rooms',
        paragraphs: [
          'Pairing north-side utility rooms and closets with generous southern glazing keeps indoor temperatures stable and lowers annual carrying expenses.',
        ],
      },
    ],
  },
  {
    id: 'tg-01-andes',
    kind: 'Town Guides',
    categoryLabel: 'TOWN GUIDE #01',
    townGuideNumber: 'TOWN GUIDE #01',
    areaName: 'Andes, NY',
    region: 'Catskills Highlands',
    dateLabel: 'JUN 04, 2026',
    monthGroup: 'JUNE 2026',
    sortOrderLatest: 1,
    topScore: 86,
    readTime: '5 MIN READ',
    title: 'Andes, NY: High-Elevation Ridges & Pepacton Views',
    subtitle:
      'High-altitude snow loads, reservoir watershed setbacks, and quiet 5-to-20 acre retreat tracts.',
    coverImage:
      'https://cdn.sanity.io/images/xi1ruvdt/production/e522d51b399487352f30a5d2adbcebc56c511764-1920x1080.jpg',
    keyTakeaways: [
      'Elevations above 1,800 ft require proper roof snow-load engineering and gravel frost drainage.',
      'NYC DEP watershed proximity offers cleaner septic grant pathways when coordinated early.',
      'Quiet town character appeals to long-stay writers, families, and design-focused retreats.',
    ],
    sections: [
      {
        heading: '1. High-Elevation Character & Reservoir Setting',
        paragraphs: [
          'Perched between Margaretville and Delhi, Andes combines crisp mountain air with protected watershed views around the Pepacton Reservoir.',
        ],
      },
      {
        heading: '2. Engineering for Snow Loads & Watershed Purity',
        paragraphs: [
          'Higher elevations experience heavier winter snowpack, making standing-seam metal gable roofs and clean driveway turnaround aprons practical long-term investments.',
        ],
      },
      {
        heading: '3. Optimal TIE Standards for Andes',
        paragraphs: [
          'Small Bar and Medium Bar silhouettes handle steep mountain snow loads effortlessly while spotlighting serene hemlock views.',
        ],
      },
    ],
  },
];

export const LAND_REPORT_NOTES: LandReportNote[] = [
  {
    id: 'note-2026-11-utility',
    author: 'TIE Land Research',
    date: 'NOV 19, 2026',
    body: 'Utility pole distance remains the fastest first-pass filter during rural land screening. Keeping your primary structure within 220 feet of an existing distribution line frequently saves $25K–$45K in secondary pole sets and underground trenching.',
    attachedArticleId: 'lr-2026-11-ridge',
  },
  {
    id: 'note-2026-11-rain',
    author: 'TIE Land Research',
    date: 'NOV 11, 2026',
    body: 'Walking parcels 24 hours after heavy autumn rain reveals more than any topo map alone: seasonal rivulets, shallow hardpan pockets, and where bedrock sits inches below the leaf litter along natural building benches.',
    attachedArticleId: 'lr-2026-10-waterfront',
  },
  {
    id: 'note-2026-10-adu',
    author: 'TIE Land Research',
    date: 'OCT 28, 2026',
    body: 'Several towns across Ulster, Sullivan, and Berkshire corridors have streamlined accessory dwelling permits under 900 sq ft—letting owners phase a studio cottage first or add guest space later without going through multi-year subdivision.',
    attachedArticleId: 'lr-2026-08-adu-corridors',
  },
  {
    id: 'note-2026-10-perc',
    author: 'TIE Land Research',
    date: 'OCT 14, 2026',
    body: 'Never waive soil testing blindly on discounted rural acreage. Two 6-foot excavator test pits during a 14-day due diligence window verify conventional gravity septic suitability and bearing depth before your capital locks in.',
    attachedArticleId: 'lr-2026-09-perc',
  },
];
