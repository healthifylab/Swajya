/**
 * SWARAJYA — the festivals of Maharashtra.
 *
 * The Mavala does not only fight: the forts and the peths keep the year's
 * festivals. Walk to a temple and it will be decked for whichever festival comes
 * next in the cycle — Gudi Padwa at the gate, Ganpati in the peth, Navratri's
 * lamps, Dasara's shami leaves, Diwali's diyas, Holi's colours, Makar
 * Sankrant's kites and the Warkari's Ashadhi march. Each celebration earns
 * score and mohars, and the cycle then moves on to the next festival.
 */

export type FestivalFx = "flags" | "lamps" | "kites" | "colours" | "sparks";

export interface FestivalDef {
  id: string;
  name: string;
  marathi: string;
  season: string;
  story: string;
  fx: FestivalFx;
  colors: number[];
  score: number;
  mohars: number;
}

export const FESTIVALS: FestivalDef[] = [
  {
    id: "gudi",
    name: "Gudi Padwa",
    marathi: "गुढीपाडवा",
    season: "Chaitra — the Marathi new year",
    story: "A gudi of silk and neem rises over every doorway. The year begins.",
    fx: "flags",
    colors: [0xc65a1a, 0xd8a24a, 0x2f6a3a],
    score: 120,
    mohars: 26,
  },
  {
    id: "ganesh",
    name: "Ganesh Chaturthi",
    marathi: "गणेश चतुर्थी",
    season: "Bhadrapada — the ten days of Bappa",
    story: "Ganpati Bappa Morya! The peth gives itself to modak and drums.",
    fx: "lamps",
    colors: [0xd8a24a, 0xc65a1a, 0xe8dcc0],
    score: 140,
    mohars: 30,
  },
  {
    id: "navratri",
    name: "Navratri",
    marathi: "नवरात्री",
    season: "Ashwin — nine nights of Bhavani",
    story: "Nine nights of lamps before the Devi; the ghata is consecrated.",
    fx: "lamps",
    colors: [0xb83a2a, 0xe8dcc0, 0xd8a24a],
    score: 145,
    mohars: 30,
  },
  {
    id: "dasara",
    name: "Vijayadashami",
    marathi: "विजयादशमी",
    season: "Ashwin — the tenth day of victory",
    story: "Shami leaves are exchanged and steel is worshipped. Dasara.",
    fx: "sparks",
    colors: [0xd8a24a, 0xc65a1a, 0xffe6b8],
    score: 160,
    mohars: 34,
  },
  {
    id: "diwali",
    name: "Diwali",
    marathi: "दिवाळी",
    season: "Kartik — the rows of lamps",
    story: "Diyas line the fort wall and the whole Sahyadri is lit.",
    fx: "sparks",
    colors: [0xffd98a, 0xd8a24a, 0xc65a1a],
    score: 170,
    mohars: 36,
  },
  {
    id: "holi",
    name: "Holi — Shimga",
    marathi: "होळी",
    season: "Phalgun — the burning of Holika",
    story: "Colour and song: the peth forgets the Mughal for one evening.",
    fx: "colours",
    colors: [0xd6452f, 0x4a8f5a, 0xe8dcc0, 0xd8a24a],
    score: 150,
    mohars: 30,
  },
  {
    id: "sankrant",
    name: "Makar Sankranti",
    marathi: "मकर संक्रांत",
    season: "Paush — the harvest and the kites",
    story: "Til-gul sweets and kites over the ramparts — the sun turns north.",
    fx: "kites",
    colors: [0xc65a1a, 0xe8dcc0, 0x8a2f2f],
    score: 155,
    mohars: 32,
  },
  {
    id: "warkari",
    name: "Ashadhi Ekadashi",
    marathi: "आषाढी एकादशी",
    season: "Ashadh — the Wari to Pandharpur",
    story: "The Warkaris walk singing to Vitthal; the mavala walks a step with them.",
    fx: "flags",
    colors: [0xe8dcc0, 0xd8a24a, 0x2f6a3a],
    score: 165,
    mohars: 34,
  },
];

/** Celebration pacing — one festival may be held per cooldown, per temple. */
export const FESTIVAL_TUNING = {
  cooldownMs: 24_000,
  /** How wide the celebratory burst scatters around the shrine. */
  spread: 190,
  /** Shapes thrown per celebration. */
  count: 20,
  /** Seconds the festival line stays on the HUD banner. */
  holdMs: 4200,
} as const;

export function festivalAt(index: number): FestivalDef {
  return FESTIVALS[Math.abs(index) % FESTIVALS.length];
}
