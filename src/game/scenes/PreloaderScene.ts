import { Scene } from "phaser";
import { EventBus } from "../EventBus";

export class PreloaderScene extends Scene {
  constructor() {
    super("PreloaderScene");
  }

  preload() {
    this.load.on("progress", (value: number) => {
      EventBus.emit("loading-progress", value);
    });

    this.load.on("complete", () => {
      EventBus.emitLoadingComplete();
    });

    // ── Game assets ─────────────────────────────────────────
    // Character art for the Mavala hero and the imperial column. Same texture
    // keys GameScene uses, so if a file fails to load the scene falls back to
    // its drawn-shape placeholders automatically.
    this.load.image("mavala", "images/shivaji-hero-source.png");
    // Temple idols shown inside the sanctum during darshan
    this.load.image("deity-mahadev", "images/deity-mahadev.png");
    this.load.image("deity-devi", "images/deity-devi.png");
    this.load.image("deity-ganesh", "images/deity-ganesh.png");
    this.load.image("deity-vitthal", "images/deity-vitthal.png");
    this.load.image("sepoy", "images/generated-1798301455827.png");
    this.load.image("sowar", "images/generated-1798301513335.png");
    this.load.image("havildar", "images/generated-1798301513337.png");
    this.load.image("mounted", "images/generated-1798302029635.png");
    // ─────────────────────────────────────────────────────────

    // Background fill while loading
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0005, 1);
    bg.fillRect(0, 0, this.scale.width, this.scale.height);
  }

  create() {
    EventBus.emit("scene-ready", this);

    // No React handshake — go straight to gameplay.
    this.scene.start("GameScene");
  }
}
