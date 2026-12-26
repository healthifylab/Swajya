/**
 * Fort registry — the historical campaign spine of SWARAJYA.
 *
 * Each fort changes the approach road (the terrain weapon), the palette and the
 * weather. Paths are hand-authored switchback climbs from the valley floor to
 * the Mahadarwaza; the final point IS the gate.
 */

export type Weather = "dawn" | "noon" | "monsoon" | "night";

export interface FortPalette {
  ground: number;
  groundAlt: number;
  road: number;
  roadEdge: number;
  wall: number;
  wallDark: number;
}

export interface FortDef {
  id: string;
  name: string;
  year: string;
  epithet: string;
  weather: Weather;
  weatherAggroMultiplier: number;
  tint: number;
  tintAlpha: number;
  palette: FortPalette;
  path: { x: number; y: number }[];
}

export const FORTS: FortDef[] = [
  {
    id: "torna",
    name: "Torna",
    year: "1646",
    epithet: "First Banner",
    weather: "dawn",
    weatherAggroMultiplier: 1,
    tint: 0xffb066,
    tintAlpha: 0.07,
    palette: {
      ground: 0x2b2f28,
      groundAlt: 0x3b5232,
      road: 0x6f5c3c,
      roadEdge: 0x453a26,
      wall: 0x343538,
      wallDark: 0x22242a,
    },
    path: [
      { x: 110, y: 1250 },
      { x: 110, y: 1080 },
      { x: 250, y: 1040 },
      { x: 300, y: 880 },
      { x: 300, y: 700 },
      { x: 180, y: 640 },
      { x: 180, y: 470 },
      { x: 330, y: 430 },
      { x: 360, y: 300 },
      { x: 360, y: 200 },
    ],
  },
  {
    id: "rajgad",
    name: "Rajgad",
    year: "1648",
    epithet: "Crown of Murumbdev",
    weather: "noon",
    weatherAggroMultiplier: 1.1,
    tint: 0xffd9a0,
    tintAlpha: 0.06,
    palette: {
      ground: 0x35322b,
      groundAlt: 0x4a4033,
      road: 0x8a7350,
      roadEdge: 0x574631,
      wall: 0x3c3a38,
      wallDark: 0x272523,
    },
    path: [
      { x: 612, y: 1250 },
      { x: 612, y: 1080 },
      { x: 470, y: 1030 },
      { x: 420, y: 870 },
      { x: 420, y: 700 },
      { x: 560, y: 640 },
      { x: 560, y: 470 },
      { x: 400, y: 430 },
      { x: 360, y: 320 },
      { x: 360, y: 200 },
    ],
  },
  {
    id: "pratapgad",
    name: "Pratapgad",
    year: "1659",
    epithet: "Canopy of Jawali",
    weather: "monsoon",
    weatherAggroMultiplier: 0.82,
    tint: 0x5f8fa8,
    tintAlpha: 0.13,
    palette: {
      ground: 0x242b26,
      groundAlt: 0x2f4433,
      road: 0x5b4f3a,
      roadEdge: 0x35301f,
      wall: 0x2f3134,
      wallDark: 0x1c1e21,
    },
    path: [
      { x: 360, y: 1250 },
      { x: 360, y: 1120 },
      { x: 200, y: 1070 },
      { x: 200, y: 900 },
      { x: 420, y: 860 },
      { x: 470, y: 700 },
      { x: 470, y: 540 },
      { x: 260, y: 500 },
      { x: 220, y: 360 },
      { x: 330, y: 300 },
      { x: 360, y: 200 },
    ],
  },
  {
    id: "sinhagad",
    name: "Sinhagad",
    year: "1670",
    epithet: "Lion of the Rock",
    weather: "night",
    weatherAggroMultiplier: 0.68,
    tint: 0x1b2740,
    tintAlpha: 0.3,
    palette: {
      ground: 0x1c1f24,
      groundAlt: 0x262c30,
      road: 0x4c4536,
      roadEdge: 0x2b271e,
      wall: 0x26282c,
      wallDark: 0x141619,
    },
    path: [
      { x: 150, y: 1250 },
      { x: 150, y: 1100 },
      { x: 300, y: 1060 },
      { x: 340, y: 900 },
      { x: 340, y: 760 },
      { x: 200, y: 700 },
      { x: 200, y: 540 },
      { x: 340, y: 490 },
      { x: 380, y: 340 },
      { x: 360, y: 200 },
    ],
  },
  {
    id: "raigad",
    name: "Raigad",
    year: "1674",
    epithet: "Rajyabhishek",
    weather: "dawn",
    weatherAggroMultiplier: 1,
    tint: 0xffc07a,
    tintAlpha: 0.1,
    palette: {
      ground: 0x2f2f2a,
      groundAlt: 0x43412f,
      road: 0x7d6744,
      roadEdge: 0x4c3f2a,
      wall: 0x3a3a3c,
      wallDark: 0x222225,
    },
    path: [
      { x: 560, y: 1250 },
      { x: 560, y: 1120 },
      { x: 420, y: 1080 },
      { x: 380, y: 920 },
      { x: 560, y: 860 },
      { x: 600, y: 700 },
      { x: 430, y: 650 },
      { x: 300, y: 560 },
      { x: 300, y: 400 },
      { x: 360, y: 300 },
      { x: 360, y: 200 },
    ],
  },
];
