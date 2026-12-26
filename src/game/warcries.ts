/**
 * SWARAJYA — the warcries.
 *
 * The battle cries of the Mavala, shouted on the field and printed across the
 * screen. Three chant recordings are registered in `sfx.ts`; the scene cycles
 * through them so the same shout never lands twice in a row.
 */

export interface Warcry {
  text: string;
  marathi: string;
  /** Registered sound key in `sfx.ts`. */
  sound: "warcryHarHar" | "warcryShivaji" | "warcryBhavani";
}

export const WARCRIES: Warcry[] = [
  {
    text: "Har Har Mahadev!",
    marathi: "हर हर महादेव",
    sound: "warcryHarHar",
  },
  {
    text: "Chhatrapati Shivaji Maharaj ki Jai!",
    marathi: "छत्रपती शिवाजी महाराज की जय",
    sound: "warcryShivaji",
  },
  {
    text: "Jai Bhavani!",
    marathi: "जय भवानी",
    sound: "warcryBhavani",
  },
  {
    text: "Har Har Mahadev — Swarajya!",
    marathi: "हर हर महादेव — स्वराज्य",
    sound: "warcryHarHar",
  },
  {
    text: "Ganpati Bappa Morya!",
    marathi: "गणपती बाप्पा मोरया",
    sound: "warcryShivaji",
  },
];

export function warcryAt(index: number): Warcry {
  return WARCRIES[Math.abs(index) % WARCRIES.length];
}
