import { playSound, registerSound } from "./audio";

/**
 * Every sound in Swarajya, registered once through the template's plain
 * browser-Audio helper (never Phaser audio — it is unreliable inside an iframe).
 */
let ready = false;

export function initSfx() {
  if (ready) return;
  ready = true;

  registerSound("slash", "music-original/talwar-slash.mp3", { volume: 0.5 });
  registerSound("boulder", "music-original/boulder-roll.mp3", { volume: 0.55 });
  registerSound("breach", "music-original/gate-breach.mp3", { volume: 0.6 });
  registerSound("horn", "music-original/tutari-horn.mp3", { volume: 0.6 });
  registerSound("flare", "music-original/bhagwa-flare.mp3", { volume: 0.55 });
  registerSound("strike", "music-original/mavala-strike.mp3", { volume: 0.45 });
  registerSound("bell", "music-original/temple-bell.mp3", { volume: 0.5 });
  registerSound("coin", "music-original/coin-purchase.mp3", { volume: 0.55 });
  registerSound("hooves", "music-original/hoofbeats.mp3", { volume: 0.5 });
  registerSound("music", "music-original/sahyadri-siege-loop.wav", {
    loop: true,
    volume: 0.3,
  });

  // ── Warcries: the shouts of the Mavala ──
  registerSound("warcryHarHar", "music-original/warcry-har-har-mahadev.mp3", { volume: 0.62 });
  registerSound("warcryShivaji", "music-original/warcry-chhatrapati-shivaji-maharaaj.mp3", {
    volume: 0.62,
  });
  registerSound("warcryBhavani", "music-original/warcry-jai-bhawani-jai-shivaaji.mp3", {
    volume: 0.6,
  });
}

export const sfx = {
  slash: () => playSound("slash"),
  boulder: () => playSound("boulder"),
  breach: () => playSound("breach"),
  horn: () => playSound("horn"),
  flare: () => playSound("flare"),
  strike: () => playSound("strike"),
  bell: () => playSound("bell"),
  coin: () => playSound("coin"),
  hooves: () => playSound("hooves"),
  music: () => playSound("music"),
  warcryHarHar: () => playSound("warcryHarHar"),
  warcryShivaji: () => playSound("warcryShivaji"),
  warcryBhavani: () => playSound("warcryBhavani"),
};

// Register at module load so the helper can prime every clip (including the
// looping music) on the very first user gesture.
initSfx();
