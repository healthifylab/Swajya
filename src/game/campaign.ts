/**
 * SWARAJYA — THE CAMPAIGN
 *
 * One ordered chain of missions that carries the player through the whole
 * journey: Shivaji Maharaj's birth at Shivneri and the Rajyabhishek at Raigad,
 * Sambhaji Maharaj's stand against Aurangzeb, Tararani's war of the forts, and
 * the Peshwa centuries that carried the Bhagwa from the Kistna to the Chambal.
 *
 * Every mission is played in the open world of `world.ts` — `x`/`y` are world
 * coordinates where the mission happens; `map` is the node position (0..1) on
 * the journey map that the player opens with the MAP button.
 */

export type EraId = "shivaji" | "sambhaji" | "tararani" | "peshwa";

export type MissionType = "rite" | "ride" | "skirmish" | "duel" | "siege";

export interface EraDef {
  id: EraId;
  /** 1-based era number, printed as "ERA 1". */
  index: number;
  name: string;
  ruler: string;
  years: string;
  blurb: string;
  color: string;
}

export interface MissionDef {
  id: string;
  era: EraId;
  type: MissionType;
  title: string;
  /** One line shown in the HUD — what to do now. */
  brief: string;
  /** The story beat unlocked when the mission ends. */
  chronicle: string;
  x: number;
  y: number;
  /** Arrival radius (world units) for rite/ride missions. */
  radius?: number;
  /** Boss defeated to complete a duel/siege. */
  bossId?: string;
  /** Enemies to fell for a skirmish. */
  quota?: number;
  /** Node position on the journey map, 0..1. */
  map: { x: number; y: number };
}

export const ERAS: EraDef[] = [
  {
    id: "shivaji",
    index: 1,
    name: "Shivaji Maharaj",
    ruler: "Chhatrapati Shivaji Maharaj",
    years: "1630–1680",
    blurb: "Shivneri's birth, Torna's first fort, Afzal Khan in the pass, and the crown at Raigad.",
    color: "#C65A1A",
  },
  {
    id: "sambhaji",
    index: 2,
    name: "Sambhaji Maharaj",
    ruler: "Chhatrapati Sambhaji Maharaj",
    years: "1680–1689",
    blurb: "The crown passes, Burhanpur burns, and the emperor himself comes south.",
    color: "#C0392B",
  },
  {
    id: "tararani",
    index: 3,
    name: "Tararani",
    ruler: "Maharani Tarabai",
    years: "1689–1707",
    blurb: "A regency of steel: the war of the forts, Zulfikar Khan, and the counter-attack.",
    color: "#8E6BB0",
  },
  {
    id: "peshwa",
    index: 4,
    name: "The Peshwas",
    ruler: "Peshwa Balaji Vishwanath to Bajirao I",
    years: "1713–1761",
    blurb: "The Peshwa's seal, Palkhed's lightning march, and Hindavi Swarajya for all time.",
    color: "#4E9A78",
  },
];

/** Type label + map glyph (kept here so HUD and map agree). */
export const MISSION_TYPE_LABEL: Record<MissionType, string> = {
  rite: "RITE",
  ride: "RIDE",
  skirmish: "SKIRMISH",
  duel: "DUEL",
  siege: "SIEGE",
};

export const MISSION_TYPE_GLYPH: Record<MissionType, string> = {
  rite: "✦",
  ride: "➤",
  skirmish: "⚔",
  duel: "☠",
  siege: "⛨",
};

export const MISSIONS: MissionDef[] = [
  /* ── Era 1 — Shivaji Maharaj ─────────────────────────── */
  {
    id: "janm",
    era: "shivaji",
    type: "rite",
    title: "Janm at Shivneri",
    brief: "Ride up to the palace on Rajgad — the birth is remembered there",
    chronicle:
      "1630, Shivneri: Shahaji and Jijabai's son is born in the hill fort. The Sahyadri takes note.",
    x: 300,
    y: 280,
    radius: 150,
    map: { x: 0.18, y: 0.18 },
  },
  {
    id: "torna",
    era: "shivaji",
    type: "skirmish",
    title: "Taking Torna",
    brief: "Break the Adilshahi pickets below the pass",
    chronicle:
      "1646, Torna: the first fort is taken by boys with ropes and knives. Swarajya has its first stone.",
    x: 400,
    y: 1060,
    quota: 4,
    map: { x: 0.25, y: 0.32 },
  },
  {
    id: "afzal",
    era: "shivaji",
    type: "duel",
    title: "Afzal Khan at Pratapgad",
    brief: "Meet the Adilshahi commander in the pass of Pratapgad",
    chronicle:
      "1659, Pratapgad: Afzal Khan comes with an army and leaves it in the pass. The Deccan learns the name.",
    x: 540,
    y: 1380,
    bossId: "afzal",
    map: { x: 0.19, y: 0.47 },
  },
  {
    id: "shaista",
    era: "shivaji",
    type: "duel",
    title: "Night Raid on Lal Mahal",
    brief: "Fall on Shaista Khan's camp at Lal Mahal before dawn",
    chronicle:
      "1663, Lal Mahal: Marathas walk into the Mughal governor's own quarters. He flees barefoot to the Deccan's laughter.",
    x: 1800,
    y: 1560,
    bossId: "shaista",
    map: { x: 0.43, y: 0.55 },
  },
  {
    id: "rajyabhishek",
    era: "shivaji",
    type: "rite",
    title: "Rajyabhishek at Raigad",
    brief: "Return to the palace at Raigad — the throne awaits",
    chronicle:
      "1674, Raigad: Shivaji is crowned Chhatrapati. After Agra and Aurangzeb's prison, Swarajya is proclaimed to the sky.",
    x: 300,
    y: 280,
    radius: 150,
    map: { x: 0.30, y: 0.66 },
  },

  /* ── Era 2 — Sambhaji Maharaj ────────────────────────── */
  {
    id: "simhasan",
    era: "sambhaji",
    type: "rite",
    title: "The Crown Passes",
    brief: "Take the oath in the fort's eastern court — the crown passes",
    chronicle:
      "1681, Raigad: Sambhaji Maharaj is crowned. The Mavalas take their oath again, to a new Chhatrapati.",
    x: 660,
    y: 440,
    radius: 140,
    map: { x: 0.31, y: 0.72 },
  },
  {
    id: "burhanpur",
    era: "sambhaji",
    type: "skirmish",
    title: "Raid on Burhanpur",
    brief: "Strike Aurangzeb's supply column and break its guard",
    chronicle:
      "1683: Sambhaji's horse crosses the Tapi and burns the Mughal grain at Burhanpur. The emperor's war stalls.",
    x: 780,
    y: 1250,
    quota: 5,
    map: { x: 0.62, y: 0.30 },
  },
  {
    id: "aurangzeb",
    era: "sambhaji",
    type: "siege",
    title: "Hold the Mahadarwaza",
    brief: "Aurangzeb's Deccan campaign breaks on your gate — hold the fort",
    chronicle:
      "1684: The Emperor comes south himself with the whole weight of Delhi. The gate holds. The Deccan does not kneel.",
    x: 980,
    y: 980,
    bossId: "aurangzeb",
    map: { x: 0.31, y: 0.78 },
  },
  {
    id: "sangameshwar",
    era: "sambhaji",
    type: "ride",
    title: "The Road to Sangameshwar",
    brief: "Ride south to Sangameshwar — the last road of Sambhaji Maharaj",
    chronicle:
      "1689, Sangameshwar: Sambhaji is taken, and gives his life without one word of surrender. The Sahyadri mourns — and arms.",
    x: 1150,
    y: 1700,
    radius: 120,
    map: { x: 0.22, y: 0.90 },
  },

  /* ── Era 3 — Tararani ────────────────────────────────── */
  {
    id: "regency",
    era: "tararani",
    type: "rite",
    title: "Tararani's Regency",
    brief: "Attend the palace — Tarabai rules for her young son Rajaram",
    chronicle:
      "1689, Panhala: Tarabai crowns Rajaram and takes the reins herself. The war becomes a war of forts.",
    x: 300,
    y: 280,
    radius: 150,
    map: { x: 0.36, y: 0.84 },
  },
  {
    id: "panhala",
    era: "tararani",
    type: "skirmish",
    title: "War of the Forts",
    brief: "Break the Mughal siege lines in the peth",
    chronicle:
      "The Mughals take fort after fort by weight of gold; Tararani's captains take them back by night.",
    x: 1700,
    y: 1140,
    quota: 5,
    map: { x: 0.42, y: 0.90 },
  },
  {
    id: "zulfikar",
    era: "tararani",
    type: "duel",
    title: "Zulfikar Khan's Siege",
    brief: "Duel Zulfikar Khan, Aurangzeb's right hand, east of the peth",
    chronicle:
      "Zulfikar Khan drives on Raigad with the emperor's own guns — and learns what the Deccan charges for ground.",
    x: 2150,
    y: 1050,
    bossId: "zulfikar",
    map: { x: 0.50, y: 0.70 },
  },
  {
    id: "ghad",
    era: "tararani",
    type: "skirmish",
    title: "The Counter-Attack",
    brief: "Drive the Mughal columns out of the hills",
    chronicle:
      "1700: The counter-attack begins. One by one the Sahyadri forts come home, and the Mughal tide starts to ebb.",
    x: 1500,
    y: 700,
    quota: 6,
    map: { x: 0.40, y: 0.62 },
  },

  /* ── Era 4 — The Peshwas ─────────────────────────────── */
  {
    id: "shahu",
    era: "peshwa",
    type: "rite",
    title: "The Peshwa's Seal",
    brief: "Attend the palace — Shahu names his Peshwa",
    chronicle:
      "1713: Shahu appoints Balaji Vishwanath Peshwa. The office becomes a dynasty, and the war becomes a state.",
    x: 300,
    y: 280,
    radius: 150,
    map: { x: 0.37, y: 0.52 },
  },
  {
    id: "palkhed",
    era: "peshwa",
    type: "skirmish",
    title: "Palkhed",
    brief: "March on the Nizam's camp and cut his horsemen down",
    chronicle:
      "1728, Palkhed: Bajirao's lightning march traps the Nizam with no water and no way home. Speed is a weapon.",
    x: 1700,
    y: 1140,
    quota: 6,
    map: { x: 0.55, y: 0.42 },
  },
  {
    id: "nizam",
    era: "peshwa",
    type: "duel",
    title: "Nizam-ul-Mulk",
    brief: "Meet the Nizam's vanguard in the southern pass",
    chronicle:
      "The Deccan is redrawn. The Peshwa's writ now runs from the Kistna to the Chambal, and the treasury with it.",
    x: 760,
    y: 1690,
    bossId: "nizam",
    map: { x: 0.66, y: 0.58 },
  },
  {
    id: "hindavi",
    era: "peshwa",
    type: "rite",
    title: "Hindavi Swarajya",
    brief: "Return to the fort — the standard is raised for all time",
    chronicle:
      "From Attock to the seas the Bhagwa flies. It rose from one hill fort and one boy's oath — Hindavi Swarajya.",
    x: 300,
    y: 280,
    radius: 150,
    map: { x: 0.47, y: 0.45 },
  },
];

export const MISSION_COUNT = MISSIONS.length;

export function eraById(id: EraId): EraDef {
  return ERAS.find((e) => e.id === id) ?? ERAS[0];
}

export function missionAt(index: number): MissionDef | null {
  return MISSIONS[index] ?? null;
}

export function missionIndexById(id: string): number {
  return MISSIONS.findIndex((m) => m.id === id);
}

export function eraOfMission(mission: MissionDef | null): EraDef {
  return eraById((mission?.era ?? "shivaji") as EraId);
}

/** Missions belonging to one era, in campaign order. */
export function missionsOfEra(era: EraId): MissionDef[] {
  return MISSIONS.filter((m) => m.era === era);
}

/** 1-based position of a mission inside its own era. */
export function eraStepOf(index: number): number {
  const mission = missionAt(index);
  if (!mission) return 1;
  const list = missionsOfEra(mission.era);
  return Math.max(1, list.findIndex((m) => m.id === mission.id) + 1);
}

export function eraMissionCount(era: EraId): number {
  return missionsOfEra(era).length;
}

/** Percentage of the whole campaign completed at a given mission index. */
export function campaignPctAt(index: number): number {
  if (MISSION_COUNT <= 0) return 0;
  return Math.round((Math.max(0, Math.min(MISSION_COUNT, index)) / MISSION_COUNT) * 100);
}

/** The index of the last mission in an era (used for era-complete banners). */
export function eraFinalMissionIndex(era: EraId): number {
  return missionIndexById(missionsOfEra(era)[missionsOfEra(era).length - 1]?.id ?? "");
}

/**
 * The world grew to 6800 × 5200 and the forts moved far apart, so every mission
 * is pinned to its own place on the new map: a fort gate, a palace court, a road
 * camp or a temple town. Keeping the table here means the campaign order and the
 * story beats never have to be rewritten when the map changes again.
 */
const MISSION_WORLD_POINTS: Record<string, { x: number; y: number }> = {
  janm: { x: 800, y: 3460 }, // Shivneri palace
  torna: { x: 900, y: 1200 }, // Rajgad ridge
  afzal: { x: 3200, y: 2750 }, // Pratapgad
  shaista: { x: 5300, y: 1400 }, // Lal Mahal, Sinhagad
  rajyabhishek: { x: 2400, y: 4150 }, // Raigad palace
  simhasan: { x: 2900, y: 4200 }, // Raigad east court
  burhanpur: { x: 3900, y: 2400 }, // Deccan road halt
  aurangzeb: { x: 1150, y: 1600 }, // Rajgad Mahadarwaza
  sangameshwar: { x: 4300, y: 4500 }, // southern road
  regency: { x: 4900, y: 3750 }, // Panhala palace
  panhala: { x: 4700, y: 4300 }, // Panhala road
  zulfikar: { x: 2700, y: 4050 }, // siege lines below Raigad
  ghad: { x: 3450, y: 1560 }, // Jejuri road
  shahu: { x: 2400, y: 4150 }, // Raigad court
  palkhed: { x: 3900, y: 3060 }, // Deccan halt
  nizam: { x: 5200, y: 3900 }, // Panhala
  hindavi: { x: 700, y: 700 }, // Rajgad palace
};

for (const mission of MISSIONS) {
  const point = MISSION_WORLD_POINTS[mission.id];
  if (point) {
    mission.x = point.x;
    mission.y = point.y;
  }
}

/** Route polyline of every mission node, for the journey map. */
export function journeyPath(): { x: number; y: number }[] {
  return MISSIONS.map((m) => m.map);
}
