/**
 * SWARAJYA — the Deccan, spread out.
 *
 * A 6800 × 5200 world where the forts of Maharashtra stand far apart: Rajgad on
 * its ridge, Shivneri to the north-west, Pratapgad in the pass, Sinhagad in the
 * east, Raigad and Panhala in the south, Vijaydurg on the Konkan coast. Every
 * fort has its own rampart style, palette and gate side; the temples sit where
 * they actually belong — Jejuri east of Rajgad, Pandharpur far east, Kolhapur
 * south, Trimbakeshwar north on the Godavari, the Konkan shrines on the coast.
 *
 * Moving between them is the game: run, ride, or take the palkhi.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ══════════════════════════════════════════════════════════
   FORTS
   ══════════════════════════════════════════════════════════ */

export type FortStyle = "hill" | "rock" | "pass" | "step" | "palace" | "sea";
export type GateSide = "north" | "south" | "east" | "west";

export interface FortDef {
  id: string;
  name: string;
  epithet: string;
  /** Centre of the fort courtyard. */
  x: number;
  y: number;
  w: number;
  h: number;
  gate: GateSide;
  style: FortStyle;
  ground: number;
  groundAlt: number;
  wall: number;
  wallDark: number;
  tower: number;
  flag: number;
}

export const FORTS: FortDef[] = [
  {
    id: "rajgad",
    name: "Rajgad",
    epithet: "The first capital — on its own ridge",
    x: 1150,
    y: 950,
    w: 1360,
    h: 760,
    gate: "south",
    style: "hill",
    ground: 0x4a463f,
    groundAlt: 0x56503f,
    wall: 0x4a4238,
    wallDark: 0x36302a,
    tower: 0x584f42,
    flag: 0xc65a1a,
  },
  {
    id: "shivneri",
    name: "Shivneri",
    epithet: "The birth fort — rock above the pass road",
    x: 1150,
    y: 3700,
    w: 1180,
    h: 720,
    gate: "south",
    style: "rock",
    ground: 0x484338,
    groundAlt: 0x544f3f,
    wall: 0x585042,
    wallDark: 0x3c362c,
    tower: 0x6a6052,
    flag: 0xd8a24a,
  },
  {
    id: "pratapgad",
    name: "Pratapgad",
    epithet: "The pass fort — where Afzal Khan came",
    x: 3200,
    y: 2750,
    w: 1280,
    h: 780,
    gate: "south",
    style: "pass",
    ground: 0x3d4432,
    groundAlt: 0x48503a,
    wall: 0x45483a,
    wallDark: 0x2e3128,
    tower: 0x565a48,
    flag: 0xc65a1a,
  },
  {
    id: "sinhagad",
    name: "Sinhagad",
    epithet: "The lion fort — stepped ramparts in the east",
    x: 5300,
    y: 1400,
    w: 1240,
    h: 760,
    gate: "west",
    style: "step",
    ground: 0x4e4636,
    groundAlt: 0x5a5240,
    wall: 0x5a4e38,
    wallDark: 0x3e3524,
    tower: 0x6a5c42,
    flag: 0xd8a24a,
  },
  {
    id: "raigad",
    name: "Raigad",
    epithet: "The throne — capital of Hindavi Swarajya",
    x: 2700,
    y: 4350,
    w: 1400,
    h: 860,
    gate: "south",
    style: "palace",
    ground: 0x453f46,
    groundAlt: 0x514a53,
    wall: 0x4a4450,
    wallDark: 0x332e3a,
    tower: 0x5a5364,
    flag: 0x8e6bb0,
  },
  {
    id: "vijaydurg",
    name: "Vijaydurg",
    epithet: "The sea gate on the Konkan coast",
    x: 560,
    y: 2400,
    w: 960,
    h: 680,
    gate: "east",
    style: "sea",
    ground: 0x2f4a4a,
    groundAlt: 0x39565a,
    wall: 0x3f4a46,
    wallDark: 0x2a3230,
    tower: 0x55635e,
    flag: 0x6ab0b8,
  },
  {
    id: "panhala",
    name: "Panhala",
    epithet: "Tararani's court in the southern hills",
    x: 5200,
    y: 3900,
    w: 1240,
    h: 800,
    gate: "north",
    style: "hill",
    ground: 0x3f4436,
    groundAlt: 0x4b5140,
    wall: 0x484c3c,
    wallDark: 0x30342a,
    tower: 0x5a6048,
    flag: 0xc65a1a,
  },
];

export const WORLD_W = 6800;
export const WORLD_H = 5200;

/** The fort whose gate the siege of Aurangzeb breaks against. */
export const HOME_FORT = FORTS[0];

/** Safe player spawn just outside the home fort's gate. */
export const PLAYER_START = {
  x: HOME_FORT.x,
  y: HOME_FORT.y + HOME_FORT.h / 2 + 100,
};

/** Return the centre point of a fort's gate on the correct rampart. */
export function fortGate(fort: FortDef): { x: number; y: number } {
  switch (fort.gate) {
    case "north":
      return { x: fort.x, y: fort.y - fort.h / 2 };
    case "south":
      return { x: fort.x, y: fort.y + fort.h / 2 };
    case "east":
      return { x: fort.x + fort.w / 2, y: fort.y };
    case "west":
      return { x: fort.x - fort.w / 2, y: fort.y };
  }
}

export interface DistrictDef {
  id: string;
  name: string;
  rect: Rect;
  ground: number;
  groundAlt: number;
  accent: number;
}

export interface BuildingDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "house" | "stall" | "palace" | "well" | "mansion" | "tower" | "tent";
  color: number;
}

export type ZoneKind = "stable" | "vendor";

export interface ZoneDef {
  id: string;
  kind: ZoneKind;
  label: string;
  x: number;
  y: number;
  r: number;
  fort?: string;
}

export interface CampDef {
  id: string;
  x: number;
  y: number;
  r: number;
  tier: number;
  count: number;
  fort?: string;
}

export type BossKind = "duel" | "raid" | "siege";

export interface BossDef {
  id: string;
  name: string;
  title: string;
  kind: BossKind;
  x: number;
  y: number;
  arena: number;
  hp: number;
  posture: number;
  damage: number;
  speed: number;
  engageSpeed: number;
  height: number;
  color: number;
  guards: number;
  fort?: string;
}

export interface ObjectiveDef {
  id: string;
  text: string;
  x: number;
  y: number;
}

/* ══════════════════════════════════════════════════════════
   TEMPLES — each one different, each one where it belongs
   ══════════════════════════════════════════════════════════ */

export type TempleStyle =
  | "hemadpanthi"
  | "marble"
  | "gopuram"
  | "open"
  | "cave"
  | "painted";

/** Which idol the darshan view shows inside the sanctum. */
export type DeityArt = "mahadev" | "devi" | "ganesh" | "vitthal";

export type Blessing = "vitality" | "posture" | "might";

export interface TempleDef {
  id: string;
  name: string;
  /** Devanagari name of the shrine, shown in the darshan. */
  marathi: string;
  deity: string;
  x: number;
  y: number;
  r: number;
  style: TempleStyle;
  deityArt: DeityArt;
  blessing: Blessing;
  blessingText: string;
  /** One line of darshan — what the pilgrim sees inside. */
  darshan: string;
  /** Nearest fort, for travel hints. */
  fort: string;
}

export const TEMPLES: TempleDef[] = [
  {
    id: "jagdamba",
    name: "Jagdamba Mandir",
    marathi: "जगदंबा मंदिर",
    deity: "Kuladevi of the Bhosales",
    x: 820,
    y: 780,
    r: 120,
    style: "hemadpanthi",
    deityArt: "devi",
    blessing: "posture",
    blessingText: "Jagdamba steadies your arm — posture grows.",
    darshan: "Black basalt pillars, a garlanded Devi, and the fort's own lamp burning.",
    fort: "rajgad",
  },
  {
    id: "mahadev",
    name: "Mahadev Mandir",
    marathi: "महादेव मंदिर",
    deity: "The fort's Shiva shrine",
    x: 1480,
    y: 700,
    r: 108,
    style: "cave",
    deityArt: "mahadev",
    blessing: "vitality",
    blessingText: "The fort's Mahadev cools your wounds — life grows.",
    darshan: "A rock-cut sanctum; water drips on the lingam from the hill itself.",
    fort: "rajgad",
  },
  {
    id: "bhairavnath",
    name: "Bhairavnath Mandir",
    marathi: "भैरवनाथ मंदिर",
    deity: "Guardian of the peth",
    x: 1480,
    y: 1580,
    r: 110,
    style: "painted",
    deityArt: "devi",
    blessing: "might",
    blessingText: "Bhairavnath sharpens your talwar — strikes bite deeper.",
    darshan: "Terracotta walls and a red flag; the guardian's trident at the door.",
    fort: "rajgad",
  },
  {
    id: "khandoba",
    name: "Khandoba Mandir, Jejuri",
    marathi: "खंडोबा मंदिर, जेजुरी",
    deity: "Khandoba of Jejuri — god of the Mavala",
    x: 2600,
    y: 1500,
    r: 122,
    style: "painted",
    deityArt: "devi",
    blessing: "might",
    blessingText: "Khandoba's turmeric and steel — your talwar bites deeper.",
    darshan: "Turmeric flung on white stone; the horse of Khandoba faces the pass.",
    fort: "rajgad",
  },
  {
    id: "shivaidevi",
    name: "Shivai Devi Mandir",
    marathi: "शिवाई देवी मंदिर",
    deity: "Guardian of Shivneri's gates",
    x: 1150,
    y: 3600,
    r: 110,
    style: "hemadpanthi",
    deityArt: "devi",
    blessing: "posture",
    blessingText: "Shivai Devi sets your feet — posture and guard grow.",
    darshan: "The Devi of Shivneri sits in deep stone shadow, sword in hand.",
    fort: "shivneri",
  },
  {
    id: "trimbakeshwar",
    name: "Trimbakeshwar Mandir",
    marathi: "त्र्यंबकेश्वर मंदिर",
    deity: "The Jyotirlinga at the Godavari's source",
    x: 2500,
    y: 520,
    r: 120,
    style: "hemadpanthi",
    deityArt: "mahadev",
    blessing: "posture",
    blessingText: "The Godavari's source blesses the march — posture grows.",
    darshan: "Three faces of the lingam, and the Godavari rising at the shrine's back.",
    fort: "rajgad",
  },
  {
    id: "siddhivinayak",
    name: "Siddhivinayak Mandir",
    marathi: "सिद्धिविनायक मंदिर",
    deity: "Vighnaharta of the coast",
    x: 700,
    y: 1880,
    r: 108,
    style: "marble",
    deityArt: "ganesh",
    blessing: "posture",
    blessingText: "Siddhivinayak clears the road — posture and guard grow.",
    darshan: "White marble, silver doors, and Ganpati's trunk turned to the sea.",
    fort: "vijaydurg",
  },
  {
    id: "vitthal",
    name: "Vitthal-Rukmini Mandir, Pandharpur",
    marathi: "विठ्ठल-रुक्मिणी मंदिर, पंढरपूर",
    deity: "Vitthal of the Warkaris",
    x: 6350,
    y: 3000,
    r: 130,
    style: "gopuram",
    deityArt: "vitthal",
    blessing: "vitality",
    blessingText: "Vitthal's kirtan steadies the heart — life grows.",
    darshan: "The dark Vitthal stands hands on hips; the Warkaris sing at his feet.",
    fort: "sinhagad",
  },
  {
    id: "shani",
    name: "Shani Shingnapur",
    marathi: "शनी शिंगणापूर",
    deity: "Shani Maharaj of the open shrine",
    x: 3600,
    y: 1150,
    r: 108,
    style: "open",
    deityArt: "mahadev",
    blessing: "posture",
    blessingText: "Shani's plain stone — no gate, no fear; posture grows.",
    darshan: "No walls and no doors: a black stone platform under the open sky.",
    fort: "rajgad",
  },
  {
    id: "grishneshwar",
    name: "Grishneshwar Jyotirlinga",
    marathi: "घृष्णेश्वर ज्योतिर्लिंग",
    deity: "The Jyotirlinga of Verul",
    x: 5800,
    y: 2600,
    r: 110,
    style: "hemadpanthi",
    deityArt: "mahadev",
    blessing: "vitality",
    blessingText: "Grishneshwar's lingam glows — life grows.",
    darshan: "A red-stone Jyotirlinga below the Ellora cliffs, lamps in rows.",
    fort: "panhala",
  },
  {
    id: "ambabai",
    name: "Ambabai Mandir, Kolhapur",
    marathi: "अंबाबाई मंदिर, कोल्हापूर",
    deity: "Mahalakshmi of the south",
    x: 3400,
    y: 4880,
    r: 122,
    style: "gopuram",
    deityArt: "devi",
    blessing: "might",
    blessingText: "Ambabai's lion-standard — your strike carries the goddess.",
    darshan: "A tall gateway tower and the Devi crowned with a lion's standard.",
    fort: "raigad",
  },
  {
    id: "ekvira",
    name: "Ekvira Devi, Karla",
    marathi: "एकवीरा देवी, कार्ला",
    deity: "Koli goddess of the Sahyadri caves",
    x: 1800,
    y: 2200,
    r: 108,
    style: "cave",
    deityArt: "devi",
    blessing: "might",
    blessingText: "Ekvira of the caves hardens the arm — strikes bite deeper.",
    darshan: "A cave mouth in the hill; the goddess lit by a single brass lamp.",
    fort: "rajgad",
  },
];

/* ══════════════════════════════════════════════════════════
   REGIONS
   ══════════════════════════════════════════════════════════ */

export const DISTRICTS: DistrictDef[] = [
  { id: "rajgad", name: "Rajgad", rect: { x: 300, y: 400, w: 1700, h: 1250 }, ground: 0x4a463f, groundAlt: 0x56503f, accent: 0xc65a1a },
  { id: "shivneri", name: "Shivneri", rect: { x: 480, y: 3260, w: 1500, h: 1050 }, ground: 0x484338, groundAlt: 0x54503f, accent: 0xd8a24a },
  { id: "pratapgad", name: "Pratapgad Pass", rect: { x: 2450, y: 2250, w: 1750, h: 1150 }, ground: 0x35402c, groundAlt: 0x3f4b33, accent: 0x8a2f2f },
  { id: "sinhagad", name: "Sinhagad", rect: { x: 4550, y: 850, w: 1650, h: 1150 }, ground: 0x4e4636, groundAlt: 0x5a5240, accent: 0xd8a24a },
  { id: "raigad", name: "Raigad", rect: { x: 1850, y: 3850, w: 1750, h: 1250 }, ground: 0x453f46, groundAlt: 0x514a53, accent: 0x6a4a8a },
  { id: "vijaydurg", name: "Vijaydurg Coast", rect: { x: 40, y: 1850, w: 1250, h: 1050 }, ground: 0x2f4a4a, groundAlt: 0x39565a, accent: 0x6ab0b8 },
  { id: "panhala", name: "Panhala", rect: { x: 4450, y: 3350, w: 1600, h: 1150 }, ground: 0x3f4436, groundAlt: 0x4b5140, accent: 0x8a8f4a },
  { id: "deccan", name: "Deccan Plateau", rect: { x: 2000, y: 1250, w: 2350, h: 2300 }, ground: 0x5a4a34, groundAlt: 0x65523a, accent: 0xd8a24a },
  { id: "godavari", name: "Godavari Country", rect: { x: 1750, y: 150, w: 2500, h: 1000 }, ground: 0x565042, groundAlt: 0x625a49, accent: 0x8fb0a0 },
];

/** Find the named region containing a world-space position. */
export function districtAt(x: number, y: number): DistrictDef | undefined {
  return DISTRICTS.find(({ rect }) =>
    x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
  );
}

/* ══════════════════════════════════════════════════════════
   ROADS — the long marches between the forts
   ══════════════════════════════════════════════════════════ */

export const ROADS: { x: number; y: number }[][] = [
  // Rajgad → Jejuri → Sinhagad
  [
    { x: 1150, y: 1330 },
    { x: 1750, y: 1420 },
    { x: 2600, y: 1500 },
    { x: 3450, y: 1560 },
    { x: 4100, y: 1450 },
    { x: 4680, y: 1400 },
  ],
  // Rajgad → Karla → Pratapgad
  [
    { x: 1150, y: 1330 },
    { x: 1420, y: 1800 },
    { x: 1800, y: 2200 },
    { x: 2400, y: 2600 },
    { x: 3200, y: 3140 },
  ],
  // Rajgad → Konkan coast
  [
    { x: 1150, y: 1330 },
    { x: 950, y: 1820 },
    { x: 700, y: 2150 },
    { x: 1040, y: 2400 },
  ],
  // Pratapgad → Raigad
  [
    { x: 3200, y: 3140 },
    { x: 3180, y: 3600 },
    { x: 2950, y: 4100 },
    { x: 2700, y: 4780 },
  ],
  // Raigad → Kolhapur → Panhala
  [
    { x: 2700, y: 4780 },
    { x: 3400, y: 4880 },
    { x: 4300, y: 4500 },
    { x: 5200, y: 4300 },
  ],
  // Shivneri → Raigad
  [
    { x: 1150, y: 4060 },
    { x: 1750, y: 3900 },
    { x: 2250, y: 3860 },
    { x: 2400, y: 4150 },
  ],
  // Godavari road north of Rajgad
  [
    { x: 1150, y: 570 },
    { x: 1700, y: 540 },
    { x: 2500, y: 620 },
  ],
  // Sinhagad → Tulja → Pandharpur
  [
    { x: 4680, y: 1400 },
    { x: 5300, y: 1000 },
    { x: 5900, y: 900 },
    { x: 6300, y: 1900 },
    { x: 6350, y: 3000 },
  ],
];

/* ══════════════════════════════════════════════════════════
   BUILDINGS
   ══════════════════════════════════════════════════════════ */

export const BUILDINGS: BuildingDef[] = [
  // Rajgad — palace, houses, well
  { x: 700, y: 700, w: 300, h: 190, kind: "palace", color: 0x6b5a44 },
  { x: 1250, y: 720, w: 140, h: 110, kind: "house", color: 0x5d5344 },
  { x: 1500, y: 900, w: 120, h: 100, kind: "house", color: 0x5d5344 },
  { x: 1050, y: 1080, w: 64, h: 64, kind: "well", color: 0x4a4640 },
  // Rajgad gate bazaar
  { x: 980, y: 1450, w: 96, h: 62, kind: "stall", color: 0xb1552a },
  { x: 1620, y: 1450, w: 96, h: 62, kind: "stall", color: 0xa8642a },
  // Shivneri
  { x: 800, y: 3460, w: 280, h: 180, kind: "palace", color: 0x66543c },
  { x: 1350, y: 3520, w: 130, h: 104, kind: "house", color: 0x5a5040 },
  { x: 1000, y: 3980, w: 96, h: 62, kind: "stall", color: 0xb1552a },
  // Pratapgad camp
  { x: 2800, y: 2620, w: 84, h: 64, kind: "tent", color: 0x6a3a34 },
  { x: 2950, y: 2560, w: 84, h: 64, kind: "tent", color: 0x6a3a34 },
  { x: 3550, y: 2680, w: 84, h: 64, kind: "tent", color: 0x5c342f },
  { x: 3350, y: 2900, w: 120, h: 120, kind: "tower", color: 0x4a4238 },
  // Sinhagad / Lal Mahal
  { x: 5100, y: 1200, w: 290, h: 170, kind: "mansion", color: 0x5a4a60 },
  { x: 5600, y: 1550, w: 96, h: 62, kind: "stall", color: 0xa8642a },
  // Raigad
  { x: 2400, y: 4150, w: 320, h: 200, kind: "palace", color: 0x6a5a70 },
  { x: 2900, y: 4200, w: 130, h: 104, kind: "house", color: 0x62564a },
  { x: 2550, y: 4650, w: 64, h: 64, kind: "well", color: 0x4a4640 },
  // Vijaydurg coast
  { x: 300, y: 2000, w: 120, h: 120, kind: "tower", color: 0x3f4a44 },
  { x: 800, y: 2700, w: 96, h: 62, kind: "stall", color: 0x8a6a3a },
  // Panhala
  { x: 4900, y: 3750, w: 280, h: 180, kind: "palace", color: 0x5f5a44 },
  { x: 5450, y: 3800, w: 84, h: 64, kind: "tent", color: 0x5c342f },
  // Deccan road halt
  { x: 3950, y: 2400, w: 84, h: 64, kind: "tent", color: 0x6a3a34 },
  { x: 3900, y: 3060, w: 96, h: 62, kind: "stall", color: 0xb1552a },
];

/* ══════════════════════════════════════════════════════════
   STABLES & VENDORS — one stable at every fort
   ══════════════════════════════════════════════════════════ */

export const ZONES: ZoneDef[] = [
  { id: "stable-rajgad", kind: "stable", label: "Rajgad stable — claim a horse", x: 1250, y: 1380, r: 96, fort: "rajgad" },
  { id: "stable-shivneri", kind: "stable", label: "Shivneri stable — claim a horse", x: 1250, y: 3980, r: 96, fort: "shivneri" },
  { id: "stable-pratapgad", kind: "stable", label: "Pratapgad stable — claim a horse", x: 3200, y: 3060, r: 96, fort: "pratapgad" },
  { id: "stable-sinhagad", kind: "stable", label: "Sinhagad stable — claim a horse", x: 4780, y: 1500, r: 96, fort: "sinhagad" },
  { id: "stable-raigad", kind: "stable", label: "Raigad stable — claim a horse", x: 2700, y: 4690, r: 96, fort: "raigad" },
  { id: "stable-vijaydurg", kind: "stable", label: "Vijaydurg stable — claim a horse", x: 1120, y: 2500, r: 96, fort: "vijaydurg" },
  { id: "stable-panhala", kind: "stable", label: "Panhala stable — claim a horse", x: 5200, y: 3420, r: 96, fort: "panhala" },
  { id: "vendor-rajgad", kind: "vendor", label: "Rajgad peth vendor", x: 1700, y: 1450, r: 92, fort: "rajgad" },
  { id: "vendor-panhala", kind: "vendor", label: "Panhala peth vendor", x: 3900, y: 3060, r: 92, fort: "panhala" },
];

/* ══════════════════════════════════════════════════════════
   CAMPS — Mughal pickets along every road
   ══════════════════════════════════════════════════════════ */

export const CAMPS: CampDef[] = [
  { id: "rajgad-road", x: 1750, y: 1420, r: 130, tier: 0, count: 2, fort: "rajgad" },
  { id: "rajgad-ridge", x: 900, y: 1200, r: 130, tier: 0, count: 2 },
  { id: "jejuri-road", x: 3450, y: 1560, r: 140, tier: 1, count: 2, fort: "rajgad" },
  { id: "karla-road", x: 1420, y: 1800, r: 130, tier: 0, count: 2 },
  { id: "pratapgad-pass", x: 2400, y: 2600, r: 160, tier: 1, count: 3, fort: "pratapgad" },
  { id: "pratapgad-camp", x: 3550, y: 2900, r: 150, tier: 2, count: 2, fort: "pratapgad" },
  { id: "coast-road", x: 950, y: 1820, r: 130, tier: 0, count: 2, fort: "vijaydurg" },
  { id: "sinhagad-road", x: 4100, y: 1450, r: 140, tier: 2, count: 2, fort: "sinhagad" },
  { id: "lal-mahal", x: 5600, y: 1550, r: 130, tier: 2, count: 2, fort: "sinhagad" },
  { id: "raigad-road", x: 3180, y: 3600, r: 150, tier: 1, count: 3, fort: "raigad" },
  { id: "raigad-bazar", x: 2250, y: 3860, r: 130, tier: 1, count: 2, fort: "raigad" },
  { id: "panhala-road", x: 4300, y: 4500, r: 140, tier: 2, count: 2, fort: "panhala" },
  { id: "deccan-halt", x: 3900, y: 2400, r: 140, tier: 1, count: 2 },
];

/* ══════════════════════════════════════════════════════════
   BOSSES — each at his own fort, far from the last one
   ══════════════════════════════════════════════════════════ */

export const BOSSES: BossDef[] = [
  {
    id: "afzal",
    name: "Afzal Khan",
    title: "Adilshahi commander of the Bijapur army",
    kind: "duel",
    x: 3200,
    y: 2750,
    arena: 360,
    hp: 520,
    posture: 160,
    damage: 20,
    speed: 60,
    engageSpeed: 84,
    height: 96,
    color: 0x8a2f2f,
    guards: 0,
    fort: "pratapgad",
  },
  {
    id: "shaista",
    name: "Shaista Khan",
    title: "Mughal governor of the Deccan, at Lal Mahal",
    kind: "raid",
    x: 5300,
    y: 1400,
    arena: 320,
    hp: 640,
    posture: 170,
    damage: 18,
    speed: 66,
    engageSpeed: 92,
    height: 92,
    color: 0x4a2f6a,
    guards: 4,
    fort: "sinhagad",
  },
  {
    id: "aurangzeb",
    name: "Aurangzeb",
    title: "Emperor of Delhi — his column is at the Mahadarwaza",
    kind: "siege",
    x: 1150,
    y: 1600,
    arena: 520,
    hp: 780,
    posture: 190,
    damage: 22,
    speed: 56,
    engageSpeed: 78,
    height: 100,
    color: 0x2f4a7a,
    guards: 0,
    fort: "rajgad",
  },
  {
      id: "zulfikar",
      name: "Zulfikar Khan",
      title: "Aurangzeb's right hand — his siege lines ring Raigad",
      kind: "duel",
      x: 2700,
      y: 4050,
      arena: 340,
      hp: 700,
      posture: 180,
      damage: 20,
      speed: 64,
      engageSpeed: 88,
      height: 96,
      color: 0x3b4d5e,
      guards: 0,
      fort: "raigad",
    },
  ];
