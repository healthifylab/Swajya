import * as Phaser from "phaser";
import { BootScene, PreloaderScene, GameScene } from "./scenes";
import { GameInputPlugin } from "./GameInputPlugin";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  plugins: {
    // Auto-attaches `this.gameInput` (live keyboard + touch input from
    // TouchOverlay) to EVERY scene. Do NOT remove — player input relies on it.
    scene: [
      { key: "GameInputPlugin", plugin: GameInputPlugin, mapping: "gameInput" },
    ],
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // Landscape 16:9 — the campaign map, HUD and journey map are all built for it.
    width: 1280,
    height: 720,
  },
  physics: {
    default: "arcade",
    arcade: {
      // IMPORTANT: World gravity is OFF by default.
      // Enable for games where falling is a core mechanic: { x: 0, y: 600 }
      // Needs gravity: platformers, side-scrollers, physics puzzles, pinball, Flappy Bird-style games.
      // No gravity needed: top-down games, dungeon crawlers, overhead racers, twin-stick shooters, bullet-hell games.
      // When gravity is enabled, any body that must not fall needs body.setAllowGravity(false).
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, PreloaderScene, GameScene],
  transparent: true, // Allow React UI to show through
};

export function StartGame(parent: string | HTMLElement): Phaser.Game {
  return new Phaser.Game({ ...config, parent });
}
