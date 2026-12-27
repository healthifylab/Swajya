import * as Phaser from "phaser";
import { EventBus } from "../EventBus";
import { reportPoints } from "../leaderboard";
import { addTimer, getBody, onShutdown } from "../helpers";
import { GAME_CONFIG } from "../config";
import {
  BUILDINGS,
  BOSSES,
  CAMPS,
  DISTRICTS,
  FORTS,
  HOME_FORT,
  PLAYER_START,
  ROADS,
  TEMPLES,
  WORLD_H,
  WORLD_W,
  ZONES,
  districtAt,
  fortGate,
  type BossDef,
  type FortDef,
  type TempleDef,
} from "../world";
import {
  MISSION_COUNT,
  campaignPctAt,
  eraFinalMissionIndex,
  eraMissionCount,
  eraOfMission,
  eraStepOf,
  missionAt,
  type MissionDef,
} from "../campaign";
import { initSfx, sfx } from "../sfx";
import { stopSound } from "../audio";
import { CAMERA_ANGLES, PINCH, cameraAngleAt } from "../camera";
import { FESTIVAL_TUNING, festivalAt } from "../festivals";
import { warcryAt } from "../warcries";

const CFG = GAME_CONFIG;

/** Posture a hit costs when no per-unit value is supplied. */
const FALLBACK_POSTURE_DRAIN: number = CFG.enemy.attackPostureDrain ?? 14;
/** Damage kept by an armoured boss that has not had his guard broken. */
const ARMORED_CHIP: number = CFG.player.armoredChipFactor ?? 0.5;

/** Per-boss tint, so every commander reads differently on the field. */
const BOSS_TINT: Record<string, number> = {
  afzal: 0xff9a8a,
  shaista: 0xc8a8ff,
  aurangzeb: 0x9fc0ff,
  zulfikar: 0xf0c08a,
  nizam: 0x8fd6b0,
};

interface EnemyUnit {
  sprite: Phaser.Physics.Arcade.Sprite;
  tier: number;
  bossId?: string;
  campId?: string;
  guard?: boolean;
  gateRunner?: boolean;
  hp: number;
  maxHp: number;
  posture: number;
  maxPosture: number;
  damage: number;
  speed: number;
  engageSpeed: number;
  bodyRadius: number;
  aggroRadius: number;
  engaged: boolean;
  nextAttackAt: number;
  staggerUntil: number;
  windupEndsAt: number;
  windupAngle: number;
  winding: boolean;
  homeX: number;
  homeY: number;
  windupMs: number;
  cooldownMs: number;
  postureDrain: number;
  retreatMs: number;
  retreatUntil: number;
  armored: boolean;
}

interface BoulderUnit {
  sprite: Phaser.Physics.Arcade.Sprite;
  expiresAt: number;
  hits: Set<EnemyUnit>;
}

interface AllyUnit {
  sprite: Phaser.Physics.Arcade.Sprite;
  nextAttackAt: number;
}

type PromptKind = "stable" | "vendor" | "temple" | "";

type TestSeam = {
  ready: boolean;
  sceneKey: () => string;
  state: () => Record<string, unknown>;
  commands: Record<string, (...args: unknown[]) => void>;
};

export class GameScene extends Phaser.Scene {
  // ── Entities ─────────────────────────────────────────────
  private player!: Phaser.Physics.Arcade.Sprite;
  private enemies!: Phaser.Physics.Arcade.Group;
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private boulders!: Phaser.Physics.Arcade.Group;
  private units = new Map<Phaser.GameObjects.GameObject, EnemyUnit>();
  private boulderList: BoulderUnit[] = [];
  private trampleAt = new Map<EnemyUnit, number>();
  private ally: AllyUnit | null = null;

  // ── Layers ───────────────────────────────────────────────
  private worldLayer!: Phaser.GameObjects.Container;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private shadowGfx!: Phaser.GameObjects.Graphics;
  private nightGfx!: Phaser.GameObjects.Rectangle;

  // ── Run state ────────────────────────────────────────────
  private running = false;
  private score = 0;
  private mohars = 0;
  private combo = 0;
  private comboExpiresAt = 0;
  private integrity: number = CFG.fort.maxIntegrity;
  /** Index into MISSIONS — the campaign step the player is on. */
  private objectiveIndex = 0;
  /** Enemies felled towards the current skirmish mission's quota. */
  private questProgress = 0;
  private campaignComplete = false;
  private districtName = "Rajgad";

  // ── Player ───────────────────────────────────────────────
  private vitality: number = CFG.player.maxVitality;
  private posture: number = CFG.player.maxPosture;
  private maxVitalityBonus = 0;
  private maxPostureBonus = 0;
  private postureRegenBonus = 0;
  private damageBonus = 0;
  private facing = -Math.PI / 2;
  private attackNextAt = 0;
  private pendingSlash: { at: number; angle: number; mounted: boolean } | null = null;
  private slashFxUntil = 0;
  private slashFxAngle = 0;
  private invulnUntil = 0;
  private lastHurtAt = -99999;
  private prevActionA = false;
  private prevActionB = false;

  // ── Horse ────────────────────────────────────────────────
  private hasHorse = false;
  private mounted = false;
  private horseHits = 0;

  // ── Abilities ────────────────────────────────────────────
  private boulderReadyAt = 0;
  private flareReadyAt = 0;
  private ambushReadyAt = 0;
  private flare: { x: number; y: number; until: number } | null = null;

  // ── World progress ───────────────────────────────────────
  private blessings = new Set<string>();
  private posturePurchases = 0;
  private bossTriggered = new Set<string>();
  private bossesDown = new Set<string>();
  private activeBoss: EnemyUnit | null = null;
  private activeBossDef: BossDef | null = null;
  private siegeSpawnAt = 0;
  private campNextAt = new Map<string, number>();

  // ── Interaction ──────────────────────────────────────────
  private promptText = "";
  private promptKind: PromptKind = "";
  private nearZoneId = "";
  private nearVendor = false;
  private dwellMs = 0;
  private zoneUsed = "";

  // ── Camera / pinch zoom ─────────────���────────────────────
  private zoomPointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private pinchStartAngle = 0;
  private pinchStartRotation = 0;
  private cameraAngleIndex = 0;

  // ── Warcries ─────────────────────────────────────────────
  private warcryIndex = 0;
  private lastWarcryAt = -99999;

  // ── Festivals ────────────────────────────────────────────
  private festivalIndex = 0;
  private festivalReadyAt = 0;
  private festivalsHeld = 0;

  // ── Travel between the forts ─────────────────────────────
  private travelMode: "run" | "ride" | "palkhi" = "run";
  private waypoint: { x: number; y: number; label: string } | null = null;
  private waypointIndex = 0;
  private palkhiBearers = 0;
  private darshanOpen = false;
  private siegeGate = { x: 0, y: 0 };

  private lastStatsAt = 0;

  constructor() {
    super("GameScene");
  }

  /* ══════════════════════════════════════════════════════════
     CREATE
     ══════════════════════════════════════════════════════════ */

  create() {
    this.physics.world.resume();
    this.resetRun();
    this.ensureTextures();
    initSfx();
    sfx.music();

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.buildWorld();
    this.createPlayer();

    this.enemies = this.physics.add.group();
    this.boulders = this.physics.add.group();
    this.physics.add.collider(this.enemies, this.enemies);
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.enemies, this.obstacles);

    this.fxGfx = this.add.graphics().setDepth(20);
    this.shadowGfx = this.add.graphics().setDepth(3);
    const lalMahal = BOSSES.find((b) => b.id === "shaista");
    this.nightGfx = this.add
      .rectangle(
        (lalMahal?.x ?? WORLD_W / 2) - 620,
        (lalMahal?.y ?? WORLD_H / 2) - 460,
        1240,
        920,
        0x060a18,
        1
      )
      .setOrigin(0, 0)
      .setDepth(40)
      .setAlpha(0);

    this.setupCamera();
    this.running = true;
    this.respawnCamps();

    addTimer(this, {
      delay: 3000,
      loop: true,
      callback: () => this.respawnCamps(),
    });

    EventBus.on("pause-game", this.handlePause, this);
    EventBus.on("resume-game", this.handleResume, this);
    EventBus.on("map-open", this.handleMapOpen, this);
    EventBus.on("map-close", this.handleMapClose, this);
    EventBus.on("restart-game", this.handleRestart, this);
    EventBus.on("ability-flare", this.handleFlare, this);
    EventBus.on("ability-ambush", this.handleAmbush, this);
    EventBus.on("interact", this.handleInteract, this);
    EventBus.on("toggle-mount", this.handleToggleMount, this);
    EventBus.on("buy-heal", this.handleBuyHeal, this);
    EventBus.on("buy-posture", this.handleBuyPosture, this);
    EventBus.on("buy-mavala", this.handleBuyMavala, this);
    EventBus.on("cycle-camera", this.handleCycleCamera, this);
    EventBus.on("shout-warcry", this.handleShoutWarcry, this);
    EventBus.on("travel-mode", this.handleTravelMode, this);
    EventBus.on("travel-waypoint", this.handleTravelWaypoint, this);
    EventBus.on("darshan-close", this.handleDarshanClose, this);

    onShutdown(this, () => {
      EventBus.off("pause-game", this.handlePause, this);
      EventBus.off("resume-game", this.handleResume, this);
      EventBus.off("map-open", this.handleMapOpen, this);
      EventBus.off("map-close", this.handleMapClose, this);
      EventBus.off("restart-game", this.handleRestart, this);
      EventBus.off("ability-flare", this.handleFlare, this);
      EventBus.off("ability-ambush", this.handleAmbush, this);
      EventBus.off("interact", this.handleInteract, this);
      EventBus.off("toggle-mount", this.handleToggleMount, this);
      EventBus.off("buy-heal", this.handleBuyHeal, this);
      EventBus.off("buy-posture", this.handleBuyPosture, this);
      EventBus.off("buy-mavala", this.handleBuyMavala, this);
      EventBus.off("cycle-camera", this.handleCycleCamera, this);
      EventBus.off("shout-warcry", this.handleShoutWarcry, this);
      EventBus.off("travel-mode", this.handleTravelMode, this);
      EventBus.off("travel-waypoint", this.handleTravelWaypoint, this);
      EventBus.off("darshan-close", this.handleDarshanClose, this);
      this.teardownCamera();
      stopSound("music");
      delete (window as unknown as { __TEST__?: TestSeam }).__TEST__;
    });

    // ── Playability state surface ───────────────────────────
    const seam: TestSeam = {
      ready: true,
      sceneKey: () => this.scene.key,
      state: () => ({
        score: this.score,
        mohars: this.mohars,
        district: this.districtName,
        objective: missionAt(this.objectiveIndex)?.id,
        objectiveStep: this.objectiveIndex,
        missionIndex: this.objectiveIndex,
        missionCount: MISSION_COUNT,
        era: eraOfMission(missionAt(this.objectiveIndex)).id,
        questProgress: this.questProgress,
        campaignComplete: this.campaignComplete,
        hasHorse: this.hasHorse,
        mounted: this.mounted,
        vitality: this.vitality,
        posture: this.posture,
        gate: this.integrity,
        running: this.running,
        enemiesAlive: this.units.size,
        boss: this.activeBossDef?.id ?? null,
        bossHp: this.activeBoss?.hp ?? 0,
        prompt: this.promptText,
        zoom: this.cameras.main.zoom,
        ally: this.ally ? true : false,
        player: {
          x: this.player?.x,
          y: this.player?.y,
          vx: getBody(this.player)?.velocity.x ?? 0,
          vy: getBody(this.player)?.velocity.y ?? 0,
          alive: this.player?.active ?? false,
        },
      }),
      commands: {
        reset: () => this.scene.restart(),
        pause: () => this.scene.pause(),
        resume: () => this.scene.resume(),
        mount: () => this.handleToggleMount(),
        teleport: (x: unknown, y: unknown) => {
          this.player.setPosition(Number(x) || 0, Number(y) || 0);
        },
        giveHorse: () => {
          this.hasHorse = true;
          this.pushStats(true);
        },
        hurt: (amount: unknown) => this.damagePlayer(Number(amount) || 10, this.time.now),
        spawnCamp: (id: unknown) => {
          const camp = CAMPS.find((c) => c.id === String(id));
          if (camp) {
            for (let i = 0; i < camp.count; i++) this.spawnCampUnit(camp.id, camp.tier, camp.x, camp.y);
          }
        },
      },
    };
    (window as unknown as { __TEST__?: TestSeam }).__TEST__ = seam;

    this.setScore(0);
    this.pushStats(true);

    const firstMission = missionAt(0);
    if (firstMission) {
      this.toast(`${firstMission.title} — ${firstMission.brief}`, 3600);
    }
    EventBus.emit("scene-ready", this);
  }

  private resetRun() {
    this.units = new Map();
    this.boulderList = [];
    this.trampleAt = new Map();
    this.ally = null;
    this.score = 0;
    this.mohars = 0;
    this.combo = 0;
    this.comboExpiresAt = 0;
    this.integrity = CFG.fort.maxIntegrity;
    this.objectiveIndex = 0;
    this.questProgress = 0;
    this.campaignComplete = false;
    this.districtName = "Rajgad";
    this.vitality = CFG.player.maxVitality;
    this.posture = CFG.player.maxPosture;
    this.maxVitalityBonus = 0;
    this.maxPostureBonus = 0;
    this.postureRegenBonus = 0;
    this.damageBonus = 0;
    this.facing = -Math.PI / 2;
    this.attackNextAt = 0;
    this.pendingSlash = null;
    this.slashFxUntil = 0;
    this.invulnUntil = 0;
    this.lastHurtAt = -99999;
    this.prevActionA = false;
    this.prevActionB = false;
    this.hasHorse = false;
    this.mounted = false;
    this.horseHits = 0;
    this.boulderReadyAt = 0;
    this.flareReadyAt = 0;
    this.ambushReadyAt = 0;
    this.flare = null;
    this.blessings = new Set();
    this.posturePurchases = 0;
    this.bossTriggered = new Set();
    this.bossesDown = new Set();
    this.activeBoss = null;
    this.activeBossDef = null;
    this.siegeSpawnAt = 0;
    this.campNextAt = new Map();
    this.promptText = "";
    this.promptKind = "";
    this.nearZoneId = "";
    this.nearVendor = false;
    this.dwellMs = 0;
    this.zoneUsed = "";
    this.zoomPointers.clear();
    this.pinchStartDist = 0;
    this.pinchStartZoom = CFG.camera.defaultZoom;
    this.pinchStartAngle = 0;
    this.pinchStartRotation = 0;
    this.cameraAngleIndex = 0;
    this.warcryIndex = 0;
    this.lastWarcryAt = -99999;
    this.festivalIndex = 0;
    this.festivalReadyAt = 0;
    this.festivalsHeld = 0;
    this.travelMode = "run";
    this.waypoint = null;
    this.waypointIndex = 0;
    this.palkhiBearers = 0;
    this.darshanOpen = false;
    this.siegeGate = fortGate(HOME_FORT);
    this.lastStatsAt = 0;
    this.running = false;
  }

  private maxVitality() {
    return CFG.player.maxVitality + this.maxVitalityBonus;
  }

  private maxPosture() {
    return CFG.player.maxPosture + this.maxPostureBonus;
  }

  /* ══════════════���═══════════════════════════════════════════
     CAMERA
     ════════════════���═════════════════════════════════════════ */

  private setupCamera() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.setZoom(CFG.camera.defaultZoom);
    cam.setRoundPixels(false);
    cam.startFollow(this.player, false, CFG.camera.followLerp, CFG.camera.followLerp);
    this.cameraAngleIndex = 0;
    this.applyCameraAngle(0, false);

    // Pinch zoom needs a second touch pointer; the base game ships with one.
    const inputManager = this.game?.input;
    if (
      inputManager &&
      Array.isArray(inputManager.pointers) &&
      inputManager.pointers.length < 2
    ) {
      inputManager.addPointer(1);
    }
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onZoomPointerDown);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.onZoomPointerMove);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.onZoomPointerUp);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onZoomPointerUp);
    this.input.on("wheel", this.onWheel);
  }

  private teardownCamera() {
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.onZoomPointerDown);
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.onZoomPointerMove);
    this.input.off(Phaser.Input.Events.POINTER_UP, this.onZoomPointerUp);
    this.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onZoomPointerUp);
    this.input.off("wheel", this.onWheel);
    this.zoomPointers.clear();
  }

  private onZoomPointerDown = (pointer: Phaser.Input.Pointer) => {
    this.zoomPointers.set(pointer.id, { x: pointer.x, y: pointer.y });
    if (this.zoomPointers.size >= 2) this.beginPinch();
  };

  private onZoomPointerMove = (pointer: Phaser.Input.Pointer) => {
    if (!this.zoomPointers.has(pointer.id)) return;
    this.zoomPointers.set(pointer.id, { x: pointer.x, y: pointer.y });
    if (this.zoomPointers.size >= 2) this.updatePinch();
  };

  private onZoomPointerUp = (pointer: Phaser.Input.Pointer) => {
    this.zoomPointers.delete(pointer.id);
    if (this.zoomPointers.size < 2) this.pinchStartDist = 0;
  };

  private onWheel = (
    pointer: Phaser.Input.Pointer,
    _over: unknown,
    _dx: number,
    deltaY: number
  ) => {
    const step = CFG.camera.wheelStep;
    const next = Phaser.Math.Clamp(
      this.cameras.main.zoom * (deltaY > 0 ? 1 / step : step),
      CFG.camera.minZoom,
      CFG.camera.maxZoom
    );
    this.applyZoom(next);
  };

  private pinchPair(): [{ x: number; y: number }, { x: number; y: number }] | null {
    const points = Array.from(this.zoomPointers.values());
    if (points.length < 2) return null;
    return [points[0], points[1]];
  }

  private beginPinch() {
    const pair = this.pinchPair();
    if (!pair) return;
    this.pinchStartDist = Math.max(
      1,
      Phaser.Math.Distance.Between(pair[0].x, pair[0].y, pair[1].x, pair[1].y)
    );
    this.pinchStartZoom = this.cameras.main.zoom;
    this.pinchStartAngle = Math.atan2(pair[1].y - pair[0].y, pair[1].x - pair[0].x);
    this.pinchStartRotation = this.cameras.main.rotation;
  }

  /** Two fingers: spread to zoom in and out, twist to lean the camera over the field. */
  private updatePinch() {
    if (this.pinchStartDist <= 0) return;
    const pair = this.pinchPair();
    if (!pair) return;
    const dist = Phaser.Math.Distance.Between(
      pair[0].x,
      pair[0].y,
      pair[1].x,
      pair[1].y
    );
    if (dist <= 0) return;

    if (Math.abs(dist / this.pinchStartDist - 1) > PINCH.deadZone) {
      this.applyZoom(this.pinchStartZoom * (dist / this.pinchStartDist));
    }

    const angle = Math.atan2(pair[1].y - pair[0].y, pair[1].x - pair[0].x);
    const delta = Phaser.Math.Angle.Wrap(angle - this.pinchStartAngle);
    if (Math.abs(delta) > 0.05) {
      const limit = Phaser.Math.DegToRad(PINCH.maxRotationDeg);
      this.cameras.main.setRotation(
        Phaser.Math.Clamp(this.pinchStartRotation + delta, -limit, limit)
      );
    }
  }

  private applyZoom(nextZoom: number) {
    this.cameras.main.setZoom(
      Phaser.Math.Clamp(nextZoom, PINCH.minZoom, PINCH.maxZoom)
    );
  }

  /* ══════════════════════════════════════════════════════════
     TEXTURES
     ══════════════════════════════════════════════════════════ */

  private ensureTextures() {
    this.makeUnitTexture("mavala", 0x30343a, 0xc65a1a);
    this.makeUnitTexture("sepoy", 0x4a3230, 0x8c6a3b);
    this.makeUnitTexture("sowar", 0x2e3448, 0x9b8358);
    this.makeUnitTexture("havildar", 0x3c2a2a, 0xd4c9b4);
    this.makeUnitTexture("afzal", 0x5a2320, 0xd8b25a);
    this.makeUnitTexture("shaista", 0x3a2450, 0xc0a0e0);
    this.makeUnitTexture("aurangzeb", 0x1f3355, 0xa8c4e8);
    this.makeUnitTexture("zulfikar", 0x5a3a1e, 0xd8b25a);
    this.makeUnitTexture("nizam", 0x24463a, 0xa8d0c0);

    if (!this.textures.exists("boulder")) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0x000000, 0.3);
      g.fillEllipse(18, 30, 26, 8);
      g.fillStyle(0x6b6b6b, 1);
      g.fillCircle(18, 18, 14);
      g.fillStyle(0x4d4d4d, 1);
      g.fillCircle(13, 14, 5);
      g.fillStyle(0x8a8a8a, 1);
      g.fillCircle(23, 20, 4);
      g.generateTexture("boulder", 36, 36);
      g.destroy();
    }
  }

  private makeUnitTexture(key: string, bodyColor: number, headColor: number) {
    if (this.textures.exists(key)) return;
    const g = this.make.graphics({}, false);
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(18, 30, 24, 8);
    g.fillStyle(bodyColor, 1);
    g.fillCircle(18, 21, 11);
    g.fillStyle(headColor, 1);
    g.fillCircle(18, 9, 7);
    g.generateTexture(key, 36, 36);
    g.destroy();
  }

  private fitSprite(sprite: Phaser.Physics.Arcade.Sprite, height: number) {
    const ratio = sprite.width / sprite.height || 1;
    sprite.setDisplaySize(height * ratio, height);
  }

  private applyCircleBody(sprite: Phaser.Physics.Arcade.Sprite) {
    const body = getBody(sprite);
    if (!body) return;
    const size = Math.min(sprite.width, sprite.height);
    const radius = Math.max(6, size * 0.3);
    body.setCircle(radius, sprite.width / 2 - radius, sprite.height / 2 - radius);
  }

  /* ══════════════════════════════════════════════════════════
     WORLD
     ══════════════════════════════════════════════════════════ */

  private buildWorld() {
    this.worldLayer?.destroy(true);
    this.worldLayer = this.add.container(0, 0).setDepth(-10);
    this.obstacles = this.physics.add.staticGroup();

    const rng = new Phaser.Math.RandomDataGenerator(["sahyadri"]);

    // Wilderness base
    const base = this.add.graphics();
    base.fillStyle(0x2a2b26, 1);
    base.fillRect(0, 0, WORLD_W, WORLD_H);
    this.worldLayer.add(base);

    // Districts
    const districts = this.add.graphics();
    for (const d of DISTRICTS) {
      districts.fillStyle(d.ground, 1);
      districts.fillRect(d.rect.x, d.rect.y, d.rect.w, d.rect.h);
      for (let i = 0; i < 22; i++) {
        districts.fillStyle(d.groundAlt, 0.4);
        districts.fillEllipse(
          rng.between(d.rect.x - 30, d.rect.x + d.rect.w + 30),
          rng.between(d.rect.y - 30, d.rect.y + d.rect.h + 30),
          rng.between(110, 260),
          rng.between(70, 170)
        );
      }
    }
    this.worldLayer.add(districts);

    // Roads
    const roads = this.add.graphics();
    for (const road of ROADS) {
      this.strokePath(roads, road, 66, 0x2f2a22, 1);
      this.strokePath(roads, road, 48, 0x6a5c42, 1);
      this.strokePath(roads, road, 34, 0x7b6a4c, 0.55);
    }
    this.worldLayer.add(roads);

    // Trees
    const trees = this.add.graphics();
    let placed = 0;
    let guard = 0;
    while (placed < 240 && guard < 4200) {
      guard++;
      const x = rng.between(40, WORLD_W - 40);
      const y = rng.between(40, WORLD_H - 40);
      if (this.insideAnyFort(x, y, 120)) continue;
      const d = districtAt(x, y);
      if (d && (d.id === "bazar" || d.id === "fort" || d.id === "mahal")) continue;
      const r = rng.between(16, 30);
      trees.fillStyle(0x000000, 0.28);
      trees.fillEllipse(x, y + r * 0.6, r * 1.7, r * 0.6);
      trees.fillStyle(rng.pick([0x2f4a2a, 0x365430, 0x2a4227]), 1);
      trees.fillCircle(x, y, r);
      trees.fillStyle(0x3f6236, 0.7);
      trees.fillCircle(x - r * 0.28, y - r * 0.3, r * 0.55);
      placed++;
    }
    this.worldLayer.add(trees);

    // Fort ramparts — seven forts, far apart, each with its own gate
    this.buildForts();

    // Buildings
    const bld = this.add.graphics();
    for (const b of BUILDINGS) this.drawBuilding(bld, b);
    this.worldLayer.add(bld);

    // Temples
    const tpl = this.add.graphics();
    for (const t of TEMPLES) this.drawTemple(tpl, t);
    this.worldLayer.add(tpl);

    // Camps
    const camps = this.add.graphics();
    for (const camp of CAMPS) {
      camps.fillStyle(0x000000, 0.22);
      camps.fillEllipse(camp.x, camp.y, camp.r * 1.5, camp.r * 0.9);
      camps.fillStyle(0xc65a1a, 0.35);
      camps.fillCircle(camp.x, camp.y, 10);
    }
    this.worldLayer.add(camps);
  }

  private strokePath(
    g: Phaser.GameObjects.Graphics,
    path: { x: number; y: number }[],
    width: number,
    color: number,
    alpha: number
  ) {
    if (path.length < 2) return;
    g.lineStyle(width, color, alpha);
    g.beginPath();
    g.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) g.lineTo(path[i].x, path[i].y);
    g.strokePath();
  }

  private buildForts() {
    for (const fort of FORTS) this.buildFort(fort);
  }

  private insideAnyFort(x: number, y: number, pad = 0) {
    for (const f of FORTS) {
      if (
        x >= f.x - f.w / 2 - pad &&
        x <= f.x + f.w / 2 + pad &&
        y >= f.y - f.h / 2 - pad &&
        y <= f.y + f.h / 2 + pad
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Every fort is built from its own data — tint, rampart style, gate side —
   * so Rajgad's lotus merlons never look like Shivneri's rock wall, and the sea
   * fort at Vijaydurg opens east onto the water.
   */
  private buildFort(f: FortDef) {
    const g = this.add.graphics();
    const t = 24;
    const gateW = 140;
    const x1 = f.x - f.w / 2;
    const x2 = f.x + f.w / 2;
    const y1 = f.y - f.h / 2;
    const y2 = f.y + f.h / 2;

    // Courtyard floor
    g.fillStyle(f.groundAlt, 1);
    g.fillRect(x1, y1, f.w, f.h);
    g.fillStyle(f.ground, 0.5);
    g.fillRect(x1 + 26, y1 + 26, f.w - 52, f.h - 52);

    const merlon = (mx: number, my: number, vertical: boolean) => {
      g.fillStyle(f.wallDark, 1);
      if (f.style === "step") {
        g.fillRect(mx - (vertical ? t / 2 : 0), my - (vertical ? 0 : t / 2), vertical ? t : 30, vertical ? 16 : t);
      } else if (f.style === "rock") {
        g.fillCircle(mx, my, 9);
      } else {
        g.fillTriangle(
          mx - (vertical ? t / 2 : 16),
          my + (vertical ? -t / 2 : -t / 2),
          mx + (vertical ? t / 2 : 16),
          my + (vertical ? -t / 2 : -t / 2),
          mx,
          my - t / 2 - 18
        );
      }
    };

    const horizontalWall = (y: number, hasGate: boolean) => {
      const segs = hasGate
        ? [
            { x: x1, w: f.x - gateW / 2 - x1 },
            { x: f.x + gateW / 2, w: x2 - (f.x + gateW / 2) },
          ]
        : [{ x: x1, w: f.w }];
      for (const s of segs) {
        if (s.w <= 0) continue;
        g.fillStyle(f.wall, 1);
        g.fillRect(s.x, y - t / 2, s.w, t);
        g.fillStyle(f.wallDark, 1);
        g.fillRect(s.x, y + t / 2 - 8, s.w, 8);
        for (let mx = s.x + 14; mx < s.x + s.w - 20; mx += 48) merlon(mx, y - t / 2, false);
        this.addStaticRect(s.x + s.w / 2, y, s.w, t);
      }
    };

    const verticalWall = (x: number, hasGate: boolean) => {
      const segs = hasGate
        ? [
            { y: y1, h: f.y - gateW / 2 - y1 },
            { y: f.y + gateW / 2, h: y2 - (f.y + gateW / 2) },
          ]
        : [{ y: y1, h: f.h }];
      for (const s of segs) {
        if (s.h <= 0) continue;
        g.fillStyle(f.wall, 1);
        g.fillRect(x - t / 2, s.y, t, s.h);
        g.fillStyle(f.wallDark, 1);
        g.fillRect(x + t / 2 - 8, s.y, 8, s.h);
        for (let my = s.y + 14; my < s.y + s.h - 20; my += 48) merlon(x, my, true);
        this.addStaticRect(x, s.y + s.h / 2, t, s.h);
      }
    };

    horizontalWall(y1, f.gate === "north");
    horizontalWall(y2, f.gate === "south");
    verticalWall(x1, f.gate === "west");
    verticalWall(x2, f.gate === "east");

    // Corner bastions
    for (const [bx, by] of [
      [x1, y1],
      [x2, y1],
      [x1, y2],
      [x2, y2],
    ]) {
      g.fillStyle(f.tower, 1);
      g.fillCircle(bx, by, 30);
      g.fillStyle(f.wallDark, 1);
      g.fillCircle(bx, by, 17);
    }

    // Gate towers and the Bhagwa standard
    const gate = fortGate(f);
    const along = f.gate === "north" || f.gate === "south";
    for (const dir of [-1, 1]) {
      const ox = along ? gate.x + dir * (gateW / 2 + 14) : gate.x;
      const oy = along ? gate.y : gate.y + dir * (gateW / 2 + 14);
      g.fillStyle(f.tower, 1);
      g.fillCircle(ox, oy, 22);
      g.fillStyle(f.wallDark, 1);
      g.fillCircle(ox, oy, 12);
    }
    g.fillStyle(f.flag, 1);
    if (along) g.fillRect(gate.x - gateW / 2, gate.y - 10, gateW, 10);
    else g.fillRect(gate.x - 10, gate.y - gateW / 2, 10, gateW);

    const poleX = along ? gate.x + gateW / 2 + 34 : gate.x;
    const poleY = along ? gate.y : gate.y - gateW / 2 - 34;
    g.fillStyle(0x6b5a3c, 1);
    g.fillRect(poleX, poleY - 96, 6, 98);
    g.fillStyle(f.flag, 1);
    g.fillTriangle(poleX + 6, poleY - 96, poleX + 70, poleY - 78, poleX + 6, poleY - 58);

    // Style flourishes so no two forts read alike
    if (f.style === "sea") {
      g.fillStyle(0x2c5a66, 0.55);
      g.fillRect(x1, y2 + t, f.w, 260);
      g.fillStyle(0x6ab0b8, 0.25);
      g.fillRect(x1, y2 + t, f.w, 14);
    }
    if (f.style === "rock") {
      for (let i = 0; i < 8; i++) {
        g.fillStyle(f.wallDark, 0.8);
        g.fillCircle(x1 + 60 + i * (f.w / 9), y1 + 40, 16 + (i % 3) * 6);
      }
    }
    if (f.style === "pass") {
      g.lineStyle(3, f.wallDark, 0.5);
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(x1 + 40 + i * (f.w / 7), y1 + 30);
        g.lineTo(x1 + 70 + i * (f.w / 7), y1 + 110);
        g.strokePath();
      }
    }
    if (f.style === "palace") {
      g.fillStyle(f.tower, 1);
      g.fillRect(f.x - 150, f.y - 100, 300, 200);
      g.fillStyle(f.wallDark, 1);
      g.fillRect(f.x - 26, f.y + 40, 52, 60);
    }
    if (f.style === "step") {
      for (let i = 0; i < 3; i++) {
        g.fillStyle(f.wallDark, 0.35);
        g.fillRect(x1 + 30 + i * 18, y1 + 30 + i * 18, f.w - 60 - i * 36, 10);
      }
    }

    this.worldLayer.add(g);

    const label = this.add
      .text(gate.x, along ? gate.y + 42 : gate.y - 42, f.name, {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#e8dcc0",
      })
      .setOrigin(0.5)
      .setAlpha(0.5)
      .setDepth(-8);
    label.setShadow(0, 2, "#0b0c0e", 4);
  }

  private addStaticRect(cx: number, cy: number, w: number, h: number) {
    const rect = this.add.rectangle(cx, cy, w, h, 0x000000, 0);
    this.physics.add.existing(rect, true);
    this.obstacles.add(rect);
  }

  /**
   * The palace is entered, not bumped into: four thin walls with a doorway on
   * the south face leave the hall walkable (fort access, GTA-style).
   */
  private addStaticPalace(b: (typeof BUILDINGS)[number]) {
    const t = 14;
    const doorW = 64;
    const cx = b.x + b.w / 2;

    this.addStaticRect(cx, b.y + t / 2, b.w, t);
    this.addStaticRect(b.x + t / 2, b.y + b.h / 2, t, b.h);
    this.addStaticRect(b.x + b.w - t / 2, b.y + b.h / 2, t, b.h);

    const leftW = cx - doorW / 2 - b.x;
    this.addStaticRect(b.x + leftW / 2, b.y + b.h - t / 2, leftW, t);
    const rightW = b.x + b.w - (cx + doorW / 2);
    this.addStaticRect(cx + doorW / 2 + rightW / 2, b.y + b.h - t / 2, rightW, t);
  }

  private drawBuilding(g: Phaser.GameObjects.Graphics, b: (typeof BUILDINGS)[number]) {
    g.fillStyle(0x000000, 0.3);
    g.fillRect(b.x + 6, b.y + 10, b.w, b.h);
    g.fillStyle(b.color, 1);
    g.fillRect(b.x, b.y, b.w, b.h);
    g.fillStyle(0x000000, 0.22);
    g.fillRect(b.x, b.y + b.h - 10, b.w, 10);

    switch (b.kind) {
      case "palace": {
        g.fillStyle(0x8a7355, 1);
        g.fillRect(b.x + 30, b.y - 46, b.w - 60, 50);
        g.fillStyle(0xc65a1a, 1);
        g.fillRect(b.x + b.w / 2 - 60, b.y - 54, 120, 8);
        g.fillStyle(0x2a2620, 1);
        g.fillRect(b.x + b.w / 2 - 26, b.y + b.h - 70, 52, 70);
        g.fillStyle(0xe8dcc0, 0.25);
        for (let i = 0; i < 4; i++) g.fillRect(b.x + 26 + i * 62, b.y + 30, 26, 30);
        this.addStaticPalace(b);
        break;
      }
      case "house": {
        g.fillStyle(0x2f2a22, 1);
        g.fillRect(b.x + b.w / 2 - 16, b.y + b.h - 44, 32, 44);
        g.fillStyle(0x8a6a3a, 1);
        g.fillTriangle(b.x - 8, b.y, b.x + b.w / 2, b.y - 34, b.x + b.w + 8, b.y);
        this.addStaticRect(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h);
        break;
      }
      case "stall": {
        g.fillStyle(0x8a6a3a, 1);
        g.fillRect(b.x, b.y + b.h - 8, b.w, 8);
        g.fillStyle(0xe0cfa8, 1);
        for (let i = 0; i < 5; i++) {
          g.fillRect(b.x + i * (b.w / 5), b.y - 22, b.w / 10, 22);
        }
        g.fillStyle(b.color, 1);
        g.fillRect(b.x, b.y - 30, b.w, 10);
        break;
      }
      case "well": {
        g.fillStyle(0x2a2a2a, 1);
        g.fillCircle(b.x + b.w / 2, b.y + b.h / 2, b.w / 2);
        g.fillStyle(0x121416, 1);
        g.fillCircle(b.x + b.w / 2, b.y + b.h / 2, b.w / 3.2);
        break;
      }
      case "mansion": {
        g.fillStyle(0x6a5872, 1);
        g.fillRect(b.x + 20, b.y - 40, b.w - 40, 44);
        g.fillStyle(0xe8dcc0, 0.2);
        for (let i = 0; i < 3; i++) g.fillRect(b.x + 40 + i * 78, b.y + 34, 34, 44);
        g.fillStyle(0x2a2620, 1);
        g.fillRect(b.x + b.w / 2 - 24, b.y + b.h - 64, 48, 64);
        this.addStaticRect(b.x + b.w / 2, b.y + b.h / 2, b.w, b.h);
        break;
      }
      case "tower": {
        g.fillStyle(0x584f42, 1);
        g.fillCircle(b.x + b.w / 2, b.y + b.h / 2, b.w / 2);
        g.fillStyle(0x3a332b, 1);
        g.fillCircle(b.x + b.w / 2, b.y + b.h / 2, b.w / 3);
        this.addStaticRect(b.x + b.w / 2, b.y + b.h / 2, b.w * 0.7, b.h * 0.7);
        break;
      }
      case "tent": {
        g.fillStyle(b.color, 1);
        g.fillTriangle(b.x, b.y + b.h, b.x + b.w / 2, b.y, b.x + b.w, b.y + b.h);
        g.fillStyle(0x2a2620, 0.6);
        g.fillTriangle(
          b.x + b.w / 2 - 12,
          b.y + b.h,
          b.x + b.w / 2,
          b.y + b.h * 0.45,
          b.x + b.w / 2 + 12,
          b.y + b.h
        );
        break;
      }
      default:
        break;
    }
  }

  private drawTemple(g: Phaser.GameObjects.Graphics, t: TempleDef) {
    const palettes = {
      bhavani: { stone: 0xe4dccb, shadow: 0xb8ad97, roof: 0x9a4a22, flag: 0xc65a1a },
      jagdamba: { stone: 0x4a4640, shadow: 0x34322d, roof: 0x584f42, flag: 0xd8a24a },
      bhairavnath: { stone: 0xa8563a, shadow: 0x7a3d28, roof: 0xc07048, flag: 0xe8dcc0 },
      mahadev: { stone: 0xc9c2b0, shadow: 0x8f8776, roof: 0x6a5a3c, flag: 0xc65a1a },
    } as const;
    const p = palettes[t.style];

    const cx = t.x;
    const baseY = t.y + 64;
    const w = t.style === "bhavani" ? 168 : t.style === "jagdamba" ? 140 : 112;

    // Courtyard
    g.fillStyle(p.shadow, 0.5);
    g.fillRect(cx - w * 0.9, baseY - 24, w * 1.8, 60);

    // Plinth
    g.fillStyle(p.stone, 1);
    g.fillRect(cx - w * 0.6, baseY - 30, w * 1.2, 30);
    g.fillStyle(p.shadow, 1);
    g.fillRect(cx - w * 0.6, baseY - 6, w * 1.2, 8);

    // Sanctum
    g.fillStyle(p.stone, 1);
    g.fillRect(cx - w * 0.42, baseY - 96, w * 0.84, 70);
    g.fillStyle(0x1a1613, 1);
    g.fillRect(cx - 18, baseY - 62, 36, 36);

    // Shikhara
    g.fillStyle(p.stone, 1);
    g.fillTriangle(cx - w * 0.46, baseY - 96, cx, baseY - 176, cx + w * 0.46, baseY - 96);
    g.fillStyle(p.shadow, 1);
    g.fillTriangle(cx, baseY - 96, cx, baseY - 176, cx + w * 0.46, baseY - 96);
    // Tiers
    g.fillStyle(p.roof, 0.85);
    g.fillRect(cx - w * 0.3, baseY - 118, w * 0.6, 6);
    g.fillRect(cx - w * 0.22, baseY - 138, w * 0.44, 6);

    // Finial + flag
    g.fillStyle(0xd8a24a, 1);
    g.fillCircle(cx, baseY - 182, 7);
    g.fillStyle(0x6b5a3c, 1);
    g.fillRect(cx - 2, baseY - 226, 4, 44);
    g.fillStyle(p.flag, 1);
    g.fillTriangle(cx + 2, baseY - 226, cx + 40, baseY - 214, cx + 2, baseY - 200);

    // Deepmal (lamp tower)
    g.fillStyle(p.shadow, 1);
    g.fillRect(cx + w * 0.72, baseY - 54, 14, 54);
    g.fillStyle(p.roof, 1);
    g.fillCircle(cx + w * 0.72 + 7, baseY - 58, 9);

    // Steps
    g.fillStyle(p.shadow, 0.8);
    g.fillRect(cx - w * 0.35, baseY + 2, w * 0.7, 8);
    g.fillRect(cx - w * 0.28, baseY + 10, w * 0.56, 8);
  }

  /* ══════════════════════════════════════════════════════════
     PLAYER
     ══════════════════════════════════════════════════════════ */

  private createPlayer() {
    this.player = this.physics.add.sprite(PLAYER_START.x, PLAYER_START.y, "mavala");
    this.player.setDepth(6);
    this.fitSprite(this.player, CFG.player.displayHeight);
    this.player.setCollideWorldBounds(true);
    this.applyCircleBody(this.player);
  }

  private applyMountVisual() {
    const key = this.mounted && this.textures.exists("mounted") ? "mounted" : "mavala";
    this.player.setTexture(key);
    this.fitSprite(
      this.player,
      this.mounted ? CFG.mount.displayHeight : CFG.player.displayHeight
    );
    this.applyCircleBody(this.player);
  }

  /* ══════════════════════════════════════════════════════════
     UPDATE
     ══════════════════════════════════════════════════════════ */

  update(time: number) {
    if (!this.running) return;
    const dt = Math.min(0.05, this.game.loop.delta / 1000);

    this.updatePlayer(time, dt);
    this.updateAlly(time);
    this.updateEnemies(time, dt);
    this.updateSiege(time);
    this.updateBoulders(time);
    this.updateFlare(time);
    this.updateInteractions(dt);
    this.updateMission();

    if (this.combo > 0 && time > this.comboExpiresAt) {
      this.combo = 0;
      this.pushStats(true);
    }

    this.drawWorldFx(time);
    this.pushStats();
  }

  private updatePlayer(time: number, dt: number) {
    const input = this.gameInput;
    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    const ax = input.axis.x;
    const ay = input.axis.y;
    if (Math.hypot(ax, ay) > 0.14) {
      dx = ax;
      dy = ay;
    }

    // Palkhi walks itself to the chosen fort when the Mavala lets go of input.
    if (
      this.travelMode === "palkhi" &&
      this.waypoint &&
      Math.hypot(dx, dy) < CFG.travel.autopilotBelow
    ) {
      const toPoint = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        this.waypoint.x,
        this.waypoint.y
      );
      dx = Math.cos(toPoint);
      dy = Math.sin(toPoint);
    }

    const magnitude = Math.min(1, Math.hypot(dx, dy));
    const body = getBody(this.player);
    const attacking = this.pendingSlash !== null;
    const baseSpeed =
      CFG.player.moveSpeed *
      (this.travelMode === "palkhi"
        ? CFG.travel.palkhiSpeedFactor
        : this.travelMode === "ride"
        ? CFG.mount.speedFactor
        : 1);
    const speed = baseSpeed * (attacking ? CFG.player.attackMoveFactor : 1);

    if (magnitude > 0.02 && body) {
      const len = Math.hypot(dx, dy) || 1;
      body.setVelocity((dx / len) * speed * magnitude, (dy / len) * speed * magnitude);
      if (!attacking) this.facing = Math.atan2(dy / len, dx / len);
    } else if (body) {
      body.setVelocity(0, 0);
    }

    const district = districtAt(this.player.x, this.player.y);
    if (district) this.districtName = district.name;

    // Stance recovery
    this.posture = Math.min(
      this.maxPosture(),
      this.posture + (CFG.player.postureRegenPerSec + this.postureRegenBonus) * dt
    );
    if (time - this.lastHurtAt > CFG.player.vitalityRegenDelayMs) {
      this.vitality = Math.min(
        this.maxVitality(),
        this.vitality + CFG.player.vitalityRegenPerSec * dt
      );
    }

    // The palkhi is a rest: carried pilgrims mend on the road.
    if (this.travelMode === "palkhi") {
      this.vitality = Math.min(
        this.maxVitality(),
        this.vitality + CFG.travel.palkhiHealPerSec * dt
      );
      this.posture = Math.min(
        this.maxPosture(),
        this.posture + CFG.travel.palkhiHealPerSec * dt
      );
    }

    // Arriving at the fort the palkhi was sent to.
    if (this.waypoint) {
      const toWay = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.waypoint.x,
        this.waypoint.y
      );
      if (toWay <= CFG.travel.waypointArriveRadius) {
        this.toast(`Arrived — ${this.waypoint.label}`, 2600);
        sfx.bell();
        this.waypoint = null;
        this.pushStats(true);
      }
    }

    // Mounted trample
    if (this.mounted && magnitude > 0.4) {
      for (const unit of this.units.values()) {
        if (!unit.sprite.active) continue;
        const next = this.trampleAt.get(unit) ?? 0;
        if (time < next) continue;
        const d = Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          unit.sprite.x,
          unit.sprite.y
        );
        if (d > CFG.mount.trampleRadius + unit.bodyRadius) continue;
        this.trampleAt.set(unit, time + CFG.mount.trampleCooldownMs);
        const ang = Phaser.Math.Angle.Between(
          this.player.x,
          this.player.y,
          unit.sprite.x,
          unit.sprite.y
        );
        unit.sprite.x += Math.cos(ang) * 26;
        unit.sprite.y += Math.sin(ang) * 26;
        this.hitEnemy(unit, CFG.mount.trampleDamage, 34, time);
      }
    }

    if (this.pendingSlash && time >= this.pendingSlash.at) {
      this.resolveSlash(this.pendingSlash.angle, this.pendingSlash.mounted, time);
      this.pendingSlash = null;
    }

    if (input.actionA && !this.prevActionA) this.trySlash(time);
    this.prevActionA = input.actionA;

    if (input.actionB && !this.prevActionB) this.tryBoulder(time);
    this.prevActionB = input.actionB;

    const hurt = time < this.invulnUntil;
    this.player.setFlipX(Math.cos(this.facing) < 0);
    if (hurt) {
      this.player.setAlpha(0.92);
      this.player.setTint(0xff8f6a);
    } else {
      this.player.clearTint();
      this.player.setAlpha(1);
    }
  }

  private trySlash(time: number) {
    if (this.travelMode === "palkhi") {
      this.toast("You cannot fight from a palkhi — step out first.", 1500);
      return;
    }
    if (time < this.attackNextAt) return;
    if (this.posture < CFG.player.slashPostureCost) return;

    this.posture -= CFG.player.slashPostureCost;
    this.attackNextAt =
      time +
      CFG.player.slashCooldownMs * (this.mounted ? CFG.mount.slashCooldownFactor : 1);

    const angle = this.pickAimAngle();
    this.facing = angle;
    this.pendingSlash = { at: time + CFG.player.slashWindupMs, angle, mounted: this.mounted };
  }

  private slashRange() {
    return CFG.player.slashRange + (this.mounted ? CFG.mount.slashRangeBonus : 0);
  }

  private slashDamage() {
    return (
      CFG.player.slashDamage +
      this.damageBonus +
      (this.mounted ? CFG.mount.slashDamageBonus : 0)
    );
  }

  private pickAimAngle(): number {
    let best: EnemyUnit | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    const range = this.slashRange() * CFG.player.aimAssistRangeFactor;

    for (const unit of this.units.values()) {
      const d = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        unit.sprite.x,
        unit.sprite.y
      );
      if (d <= range && d < bestDist) {
        bestDist = d;
        best = unit;
      }
    }

    if (best) {
      return Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        best.sprite.x,
        best.sprite.y
      );
    }
    return this.facing;
  }

  private resolveSlash(angle: number, mounted: boolean, time: number) {
    this.slashFxUntil = time + CFG.player.slashActiveMs;
    this.slashFxAngle = angle;
    sfx.slash();

    const halfArc = Phaser.Math.DegToRad(CFG.player.slashArcDeg) / 2;
    const range = CFG.player.slashRange + (mounted ? CFG.mount.slashRangeBonus : 0);
    const damage =
      CFG.player.slashDamage + this.damageBonus + (mounted ? CFG.mount.slashDamageBonus : 0);

    for (const unit of Array.from(this.units.values())) {
      if (!unit.sprite.active) continue;
      const d = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        unit.sprite.x,
        unit.sprite.y
      );
      if (d > range) continue;
      const ang = Phaser.Math.Angle.Between(
        this.player.x,
        this.player.y,
        unit.sprite.x,
        unit.sprite.y
      );
      if (Math.abs(Phaser.Math.Angle.Wrap(ang - angle)) > halfArc) continue;
      this.hitEnemy(unit, damage, CFG.player.slashPostureDamage, time);
    }
  }

  /* ── Damage resolution ──────────────────────────────────── */

  private hitEnemy(unit: EnemyUnit, damage: number, postureDamage: number, time: number) {
    if (!unit.sprite.active) return;
    const broken = unit.staggerUntil > time;
    let applied = broken ? damage * CFG.player.finisherMultiplier : damage;
    if (unit.armored && !broken) applied *= ARMORED_CHIP;

    unit.hp -= applied;
    unit.posture -= postureDamage;

    const ang = Phaser.Math.Angle.Between(
      this.player.x,
      this.player.y,
      unit.sprite.x,
      unit.sprite.y
    );
    const nudge = unit.bossId ? CFG.player.knockbackNudge * 0.35 : CFG.player.knockbackNudge;
    unit.sprite.x += Math.cos(ang) * nudge;
    unit.sprite.y += Math.sin(ang) * nudge;

    if (unit.hp <= 0) {
      this.killEnemy(unit, time);
      return;
    }

    if (unit.posture <= 0 && !broken) {
      unit.posture = 0;
      unit.staggerUntil = time + CFG.enemy.breakDurationMs;
      unit.winding = false;
      this.addScore(CFG.scoring.breakBonus);
    }
  }

  private killEnemy(unit: EnemyUnit, time: number) {
    const boss = unit.bossId;
    const px = unit.sprite.x;
    const py = unit.sprite.y;
    this.units.delete(unit.sprite);
    this.trampleAt.delete(unit);
    unit.sprite.destroy();

    if (unit.campId) this.campNextAt.set(unit.campId, time + CFG.enemy.roamRespawnMs);

    if (boss) {
      this.onBossDefeated(boss, time);
      return;
    }

    this.combo = Math.min(CFG.scoring.comboMax, this.combo + 1);
    this.comboExpiresAt = time + CFG.scoring.comboWindowMs;
    const multiplier = 1 + (this.combo - 1) * CFG.scoring.comboStep;
    const tierCfg = CFG.enemy.tiers[Math.max(0, unit.tier)];
    this.addScore(Math.round(tierCfg.score * multiplier));
    this.mohars += CFG.economy.moharPerTier[Math.max(0, unit.tier)] ?? 6;
    this.creditSkirmishKill();

    const puff = this.add.circle(px, py, 16, 0xd4c9b4, 0.55).setDepth(18);
    this.tweens.add({
      targets: puff,
      scale: 2.6,
      alpha: 0,
      duration: 320,
      onComplete: () => puff.destroy(),
    });

    this.pushStats(true);
  }

  private damagePlayer(
    amount: number,
    time: number,
    postureDrain = FALLBACK_POSTURE_DRAIN
  ) {
    if (time < this.invulnUntil || !this.running) return;

    this.vitality = Math.max(0, this.vitality - amount);
    this.posture = Math.max(0, this.posture - postureDrain);
    this.invulnUntil = time + CFG.player.hurtInvulnMs;
    this.lastHurtAt = time;
    sfx.strike();

    this.cameras.main.shake(120, 0.005);
    this.cameras.main.flash(90, 120, 30, 20);

    if (this.mounted) {
      this.horseHits += 1;
      if (this.horseHits >= CFG.mount.knockOffHits) {
        this.mounted = false;
        this.horseHits = 0;
        this.applyMountVisual();
        this.toast("You are thrown from the saddle!", 1500);
      }
    }

    this.pushStats(true);
    if (this.vitality <= 0) this.endRun();
  }

  /* ── Enemies ────────────────────────────────────────────── */

  private createUnit(opts: {
    key: string;
    x: number;
    y: number;
    height: number;
    hp: number;
    posture: number;
    damage: number;
    speed: number;
    engageSpeed: number;
    bodyRadius: number;
    tier: number;
    aggroRadius?: number;
    bossId?: string;
    campId?: string;
    guard?: boolean;
    gateRunner?: boolean;
    windupMs?: number;
    cooldownMs?: number;
    postureDrain?: number;
    retreatMs?: number;
    armored?: boolean;
  }): EnemyUnit {
    const sprite = this.physics.add.sprite(opts.x, opts.y, opts.key);
    this.enemies.add(sprite);
    sprite.setDepth(opts.bossId ? 7 : 4);
    this.fitSprite(sprite, opts.height);
    this.applyCircleBody(sprite);

    const unit: EnemyUnit = {
      sprite,
      tier: opts.tier,
      bossId: opts.bossId,
      campId: opts.campId,
      guard: opts.guard,
      gateRunner: opts.gateRunner,
      hp: opts.hp,
      maxHp: opts.hp,
      posture: opts.posture,
      maxPosture: opts.posture,
      damage: opts.damage,
      speed: opts.speed,
      engageSpeed: opts.engageSpeed,
      bodyRadius: opts.bodyRadius,
      aggroRadius: opts.aggroRadius ?? CFG.enemy.aggroRadius,
      engaged: false,
      nextAttackAt: 0,
      staggerUntil: 0,
      windupEndsAt: 0,
      windupAngle: 0,
      winding: false,
      homeX: opts.x,
      homeY: opts.y,
      windupMs: opts.windupMs ?? CFG.enemy.attackWindupMs,
      cooldownMs: opts.cooldownMs ?? CFG.enemy.attackCooldownMs,
      postureDrain: opts.postureDrain ?? FALLBACK_POSTURE_DRAIN,
      retreatMs: opts.retreatMs ?? 0,
      retreatUntil: 0,
      armored: opts.armored ?? false,
    };

    this.units.set(sprite, unit);
    return unit;
  }

  private spawnCampUnit(campId: string, tier: number, x: number, y: number) {
    const tierCfg = CFG.enemy.tiers[tier];
    const px = x + Phaser.Math.Between(-46, 46);
    const py = y + Phaser.Math.Between(-40, 40);
    this.createUnit({
      key: tierCfg.key,
      x: px,
      y: py,
      height: tierCfg.displayHeight,
      hp: tierCfg.hp,
      posture: CFG.player.maxPosture,
      damage: tierCfg.damage,
      speed: tierCfg.speed,
      engageSpeed: tierCfg.engageSpeed,
      bodyRadius: tierCfg.bodyRadius,
      tier,
      campId,
    });
  }

  private respawnCamps() {
    if (!this.running) return;
    const now = this.time.now;
    for (const camp of CAMPS) {
      let alive = 0;
      for (const unit of this.units.values()) if (unit.campId === camp.id) alive++;
      if (alive > 0) continue;
      const at = this.campNextAt.get(camp.id) ?? 0;
      if (now < at) continue;
      for (let i = 0; i < camp.count; i++) {
        this.spawnCampUnit(camp.id, camp.tier, camp.x, camp.y);
      }
      this.campNextAt.set(camp.id, now + CFG.enemy.roamRespawnMs);
    }
  }

  private updateEnemies(time: number, dt: number) {
    const flare = this.flare;

    for (const [key, unit] of Array.from(this.units.entries())) {
      if (!unit.sprite.active) {
        this.units.delete(key);
        continue;
      }
      const body = getBody(unit.sprite);
      if (!body) continue;

      if (unit.staggerUntil > time) {
        body.setVelocity(0, 0);
        continue;
      }
      unit.posture = Math.min(
        unit.maxPosture,
        unit.posture + CFG.enemy.postureRegenPerSec * dt
      );

      if (unit.winding) {
        if (time >= unit.windupEndsAt) {
          unit.winding = false;
          unit.nextAttackAt = time + unit.cooldownMs;
          if (unit.retreatMs > 0) unit.retreatUntil = time + unit.retreatMs;
          const d = Phaser.Math.Distance.Between(
            unit.sprite.x,
            unit.sprite.y,
            this.player.x,
            this.player.y
          );
          if (d <= CFG.enemy.attackRange * 1.6) {
            this.damagePlayer(unit.damage, time, unit.postureDrain);
          }
        }
        body.setVelocity(0, 0);
        continue;
      }

      // Siege minions ignore the Mavala and drive for the gate
      if (unit.gateRunner) {
        const gx = this.siegeGate.x;
        const gy = this.siegeGate.y - 34;
        const d = Phaser.Math.Distance.Between(unit.sprite.x, unit.sprite.y, gx, gy);
        if (d < 44) {
          this.integrity = Math.max(0, this.integrity - CFG.fort.siegeGateCost);
          sfx.breach();
          this.cameras.main.shake(160, 0.006);
          this.units.delete(key);
          unit.sprite.destroy();
          this.pushStats(true);
          if (this.integrity <= 0) this.endRun();
          continue;
        }
        this.steer(unit, body, gx, gy, unit.speed);
        continue;
      }

      const distToPlayer = Phaser.Math.Distance.Between(
        unit.sprite.x,
        unit.sprite.y,
        this.player.x,
        this.player.y
      );

      // Flare decoy
      if (flare && time < flare.until) {
        const fd = Phaser.Math.Distance.Between(unit.sprite.x, unit.sprite.y, flare.x, flare.y);
        if (fd < CFG.abilities.flare.radius && !unit.bossId) {
          if (fd > 40) this.steer(unit, body, flare.x, flare.y, unit.speed * 1.1);
          else body.setVelocity(0, 0);
          continue;
        }
      }

      const stealth = this.travelMode === "palkhi" ? CFG.travel.palkhiAggroFactor : 1;
      const leash = unit.bossId ? unit.aggroRadius * 1.4 : CFG.enemy.leashRadius;
      const canSee = distToPlayer <= unit.aggroRadius * stealth;
      const stillEngaged = unit.engaged && distToPlayer <= leash;

      if (canSee || stillEngaged) {
        unit.engaged = true;
        const retreating = time < unit.retreatUntil;
        if (retreating) {
          // Hit-and-run: slip away from the Mavala, then strike again.
          this.steer(
            unit,
            body,
            unit.sprite.x * 2 - this.player.x,
            unit.sprite.y * 2 - this.player.y,
            unit.engageSpeed * 1.35
          );
        } else if (distToPlayer <= CFG.enemy.attackRange) {
          body.setVelocity(0, 0);
          if (time >= unit.nextAttackAt) {
            unit.winding = true;
            unit.windupEndsAt = time + unit.windupMs;
            unit.windupAngle = Phaser.Math.Angle.Between(
              unit.sprite.x,
              unit.sprite.y,
              this.player.x,
              this.player.y
            );
          }
        } else {
          this.steer(unit, body, this.player.x, this.player.y, unit.engageSpeed);
        }
        continue;
      }

      unit.engaged = false;

      // Drift home
      const homeDist = Phaser.Math.Distance.Between(
        unit.sprite.x,
        unit.sprite.y,
        unit.homeX,
        unit.homeY
      );
      if (homeDist > 46) {
        this.steer(unit, body, unit.homeX, unit.homeY, unit.speed);
      } else {
        body.setVelocity(0, 0);
      }
    }
  }

  private steer(
    unit: EnemyUnit,
    body: Phaser.Physics.Arcade.Body,
    x: number,
    y: number,
    speed: number
  ) {
    const ang = Phaser.Math.Angle.Between(unit.sprite.x, unit.sprite.y, x, y);
    body.setVelocity(Math.cos(ang) * speed, Math.sin(ang) * speed);
  }

  /* ── Ally Mavala ────────────────────────────────────────── */

  private updateAlly(time: number) {
    if (!this.ally) return;
    const sprite = this.ally.sprite;
    if (!sprite.active) {
      this.ally = null;
      return;
    }
    const body = getBody(sprite);
    if (!body) return;

    let target: EnemyUnit | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const unit of this.units.values()) {
      if (!unit.sprite.active || unit.gateRunner) continue;
      const d = Phaser.Math.Distance.Between(sprite.x, sprite.y, unit.sprite.x, unit.sprite.y);
      if (d < 260 && d < bestDist) {
        bestDist = d;
        target = unit;
      }
    }

    if (target) {
      if (bestDist <= CFG.ally.attackRange) {
        body.setVelocity(0, 0);
        if (time >= this.ally.nextAttackAt) {
          this.ally.nextAttackAt = time + CFG.ally.attackCooldownMs;
          this.hitEnemy(target, CFG.ally.damage + this.damageBonus * 0.4, CFG.ally.postureDamage, time);
        }
      } else {
        const ang = Phaser.Math.Angle.Between(sprite.x, sprite.y, target.sprite.x, target.sprite.y);
        body.setVelocity(Math.cos(ang) * CFG.ally.speed, Math.sin(ang) * CFG.ally.speed);
      }
      return;
    }

    const followDist = Phaser.Math.Distance.Between(
      sprite.x,
      sprite.y,
      this.player.x,
      this.player.y
    );
    if (followDist > CFG.ally.followDistance) {
      const ang = Phaser.Math.Angle.Between(sprite.x, sprite.y, this.player.x, this.player.y);
      body.setVelocity(Math.cos(ang) * CFG.ally.speed, Math.sin(ang) * CFG.ally.speed);
    } else {
      body.setVelocity(0, 0);
    }
  }

  /* ══════════════════════════════════════════════════════════
     BOSSES
     ══════════════════════════════════════════════════════════ */

  private updateSiege(time: number) {
    for (const def of BOSSES) {
      if (this.bossesDown.has(def.id) || this.bossTriggered.has(def.id)) continue;
      const mission = this.currentMission();
      if (!mission || mission.bossId !== def.id) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, def.x, def.y);
      if (d <= def.arena) this.startBoss(def, time);
    }

    const boss = this.activeBoss;
    const def = this.activeBossDef;
    if (!boss || !def) return;

    if (def.kind === "siege") {
      let minions = 0;
      for (const unit of this.units.values()) if (unit.gateRunner) minions++;
      if (time >= this.siegeSpawnAt && minions < CFG.fort.siegeMaxMinions) {
        this.siegeSpawnAt = time + CFG.fort.siegeSpawnMs;
        const tier = this.waveTierForSiege(minions);
        const tierCfg = CFG.enemy.tiers[tier];
        const sx = this.siegeGate.x + Phaser.Math.Between(-40, 40);
        const sy = this.siegeGate.y + 150 + Phaser.Math.Between(-40, 40);
        this.createUnit({
          key: tierCfg.key,
          x: sx,
          y: sy,
          height: tierCfg.displayHeight,
          hp: tierCfg.hp,
          posture: CFG.player.maxPosture,
          damage: tierCfg.damage,
          speed: tierCfg.speed * 1.15,
          engageSpeed: tierCfg.engageSpeed,
          bodyRadius: tierCfg.bodyRadius,
          tier,
          gateRunner: true,
        });
      }
    }
  }

  private waveTierForSiege(minions: number) {
    return minions % 3 === 2 ? 2 : minions % 2 === 1 ? 1 : 0;
  }

  private startBoss(def: BossDef, time: number) {
    this.bossTriggered.add(def.id);
    const behavior = bossBehaviorFor(def.id);

    const boss = this.createUnit({
      key: this.textures.exists(def.id) ? def.id : "aurangzeb",
      x: def.x,
      y: def.y,
      height: def.height,
      hp: def.hp,
      posture: def.posture,
      damage: def.damage,
      speed: def.speed,
      engageSpeed: def.engageSpeed,
      bodyRadius: 22,
      tier: 2,
      aggroRadius: def.arena,
      bossId: def.id,
      windupMs: behavior.windupMs,
      cooldownMs: behavior.cooldownMs,
      postureDrain: behavior.postureDrain,
      retreatMs: behavior.retreatMs,
      armored: behavior.armored,
    });
    boss.sprite.setTint(def.color);
    this.activeBoss = boss;
    this.activeBossDef = def;
    this.siegeSpawnAt = time + 1400;
    sfx.horn();
    this.cryWarcry();

    for (let i = 0; i < def.guards; i++) {
      const ang = (i / def.guards) * Math.PI * 2;
      const tierCfg = CFG.enemy.tiers[i % 2 === 0 ? 1 : 2];
      this.createUnit({
        key: tierCfg.key,
        x: def.x + Math.cos(ang) * 84,
        y: def.y + Math.sin(ang) * 84,
        height: tierCfg.displayHeight,
        hp: tierCfg.hp,
        posture: CFG.player.maxPosture,
        damage: tierCfg.damage,
        speed: tierCfg.speed,
        engageSpeed: tierCfg.engageSpeed,
        bodyRadius: tierCfg.bodyRadius,
        tier: i % 2 === 0 ? 1 : 2,
        guard: true,
      });
    }

    this.banner(`${def.name}`, def.title, 0xd6452f);
    this.pushStats(true);
  }

  private onBossDefeated(bossId: string, time: number) {
    const def = BOSSES.find((b) => b.id === bossId);
    this.bossesDown.add(bossId);
    this.bossTriggered.add(bossId);

    this.mohars += CFG.economy.bossReward;
    this.addScore(CFG.scoring.bossReward);
    sfx.horn();
    this.cryWarcry();
    this.cameras.main.shake(320, 0.01);

    if (this.activeBoss && this.activeBoss.bossId === bossId) {
      this.activeBoss = null;
      this.activeBossDef = null;
    }

    // Clear that boss's guards
    for (const unit of Array.from(this.units.values())) {
      if (unit.guard) {
        this.units.delete(unit.sprite);
        unit.sprite.destroy();
      }
    }

    if (def) this.banner("Vijay", `${def.name} is fallen`, 0xd8a24a);
    reportPoints(this.score);

    // A duel or siege mission closes when its commander falls.
    const mission = this.currentMission();

    // Aurangzeb is a mid-campaign boss: the gate holds, but Swarajya still has
    // Sambhaji's road, Tararani's war and the Peshwa's march ahead of it.
    if (bossId === "aurangzeb") {
      this.banner(
        "THE GATE HOLDS",
        "The Emperor withdraws south — the war of the forts goes on",
        0xc65a1a,
        3400
      );
      reportPoints(this.score);
    }

    if (mission && mission.bossId === bossId) {
      this.completeMission();
    }

    this.pushStats(true);
  }

  /* ══════════════════════════════════════════════════════════
     INTERACTION
     ══════════════════════════════════════════════════════════ */

  private updateInteractions(dt: number) {
    let foundId = "";
    let foundKind: PromptKind = "";
    let foundLabel = "";
    let bestDist = Number.POSITIVE_INFINITY;

    for (const zone of ZONES) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, zone.x, zone.y);
      if (d <= zone.r && d < bestDist) {
        bestDist = d;
        foundId = zone.id;
        foundKind = zone.kind;
        foundLabel = zone.label;
      }
    }

    for (const temple of TEMPLES) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, temple.x, temple.y);
      if (d <= temple.r && d < bestDist) {
        bestDist = d;
        foundId = temple.id;
        foundKind = "temple";
        foundLabel = `Enter ${temple.name}`;
      }
    }

    this.nearVendor = foundKind === "vendor";
    this.promptKind = foundKind;
    this.promptText = foundLabel;
    this.nearZoneId = foundId;

    if (!foundId) {
      this.dwellMs = 0;
      this.zoneUsed = "";
      return;
    }

    if (this.zoneUsed === foundId) return;

    this.dwellMs += dt * 1000;
    if (this.dwellMs >= CFG.interaction.dwellMs) {
      this.dwellMs = 0;
      this.zoneUsed = foundId;
      this.useZone(foundId, foundKind);
    }
  }

  private useZone(id: string, kind: PromptKind) {
    if (!this.running) return;
    if (kind === "vendor") {
      this.toast("Bajarpeth vendor — buy from the panel.", 1400);
      return;
    }
    if (kind === "stable") {
      this.claimHorse();
      return;
    }
    if (kind === "temple") {
      const temple = TEMPLES.find((t) => t.id === id);
      if (temple) this.enterTemple(temple);
    }
  }

  private claimHorse() {
    sfx.coin();
    if (!this.hasHorse) {
      this.hasHorse = true;
      this.toast("The Karkhanis leads out your stallion — MOUNT up.", 2600);
    } else {
      this.toast("Your horse is saddled and waiting.", 1600);
    }
    this.pushStats(true);
  }

  private enterTemple(temple: TempleDef) {
    sfx.bell();
    this.vitality = this.maxVitality();
    this.posture = this.maxPosture();

    if (!this.blessings.has(temple.id)) {
      this.blessings.add(temple.id);
      if (temple.blessing === "vitality") this.maxVitalityBonus += 18;
      if (temple.blessing === "posture") {
        this.maxPostureBonus += 22;
        this.postureRegenBonus += 6;
      }
      if (temple.blessing === "might") this.damageBonus += 12;
      this.addScore(CFG.scoring.templeBlessing);
      this.vitality = this.maxVitality();
      this.posture = this.maxPosture();
      this.toast(temple.blessingText, 2800);
    } else {
      this.toast(`${temple.name} — your wounds are eased.`, 1800);
    }

    // Darshan heals and blesses — the campaign no longer gates on temples.
    this.celebrateFestival(temple);
    this.pushStats(true);

    // Step inside: the sanctum, the deity, and the blessing.
    this.darshanOpen = true;
    EventBus.emit("darshan-open", {
      id: temple.id,
      name: temple.name,
      marathi: temple.marathi,
      deity: temple.deity,
      art: temple.deityArt,
      darshan: temple.darshan,
      blessingText: temple.blessingText,
      style: temple.style,
      fort: temple.fort,
      visited: this.blessings.size,
      total: TEMPLES.length,
    });
    this.scene.pause();
    this.physics.world.pause();
  }

  /* ══════════════════════════════════════════════════════════
     CAMPAIGN — the journey from Shivneri to Hindavi Swarajya
     ══════════════════════════════════════════════════════════ */

  private currentMission(): MissionDef | null {
    if (this.campaignComplete) return null;
    return missionAt(this.objectiveIndex);
  }

  /** Rite and ride missions close as soon as the Mavala reaches the place. */
  private updateMission() {
    const mission = this.currentMission();
    if (!mission) return;
    if (mission.type !== "rite" && mission.type !== "ride") return;
    const radius = mission.radius ?? CFG.campaign.arrivalRadius;
    const d = Phaser.Math.Distance.Between(
      this.player.x,
      this.player.y,
      mission.x,
      mission.y
    );
    if (d <= radius) this.completeMission();
  }

  /** Skirmishes count down a quota of felled enemies. */
  private creditSkirmishKill() {
    const mission = this.currentMission();
    if (!mission || mission.type !== "skirmish" || !mission.quota) return;
    this.questProgress += 1;
    if (this.questProgress >= mission.quota) this.completeMission();
  }

  private completeMission() {
    const mission = this.currentMission();
    if (!mission) return;

    const era = eraOfMission(mission);
    const eraColor = Number.parseInt(era.color.replace("#", ""), 16);
    const completesEra = eraFinalMissionIndex(mission.era) === this.objectiveIndex;
    const completesCampaign = this.objectiveIndex >= MISSION_COUNT - 1;

    this.mohars += CFG.campaign.missionMohars;
    this.addScore(CFG.campaign.missionScore);
    this.questProgress = 0;
    this.objectiveIndex = Math.min(MISSION_COUNT - 1, this.objectiveIndex + 1);

    if (completesCampaign) {
      this.campaignComplete = true;
      this.mohars += CFG.campaign.eraMohars;
      this.addScore(CFG.campaign.eraScore);
      this.banner("HINDAVI SWARAJYA", mission.chronicle, 0xc65a1a, 5200);
      reportPoints(this.score);
      this.pushStats(true);
      return;
    }

    if (completesEra) {
      this.mohars += CFG.campaign.eraMohars;
      this.addScore(CFG.campaign.eraScore);
      this.banner(
        `ERA ${era.index} COMPLETE`,
        `${era.name} — ${mission.chronicle}`,
        eraColor,
        4200
      );
      reportPoints(this.score);
    } else {
      this.banner(mission.title, mission.chronicle, 0xd8a24a, 3400);
    }

    const next = missionAt(this.objectiveIndex);
    if (next) {
      this.toast(`${eraOfMission(next).name} — ${next.title}: ${next.brief}`, 3400);
    }
    this.pushStats(true);
  }

  /* ══════════════════════════════════════════════════════════
     ABILITIES
     ══════════════════════════════════════════════════════════ */

  private tryBoulder(time: number) {
    if (this.mounted) {
      this.toast("Dismount to roll a boulder.", 1400);
      return;
    }
    if (time < this.boulderReadyAt) return;
    this.boulderReadyAt = time + CFG.abilities.boulder.cooldownMs;
    sfx.boulder();

    const dx = Math.cos(this.facing);
    const dy = Math.sin(this.facing);
    const sprite = this.physics.add.sprite(
      this.player.x + dx * 30,
      this.player.y + dy * 30,
      "boulder"
    );
    this.boulders.add(sprite);
    sprite.setDepth(5).setDisplaySize(46, 46);
    this.applyCircleBody(sprite);

    const body = getBody(sprite);
    if (body) body.setVelocity(dx * CFG.abilities.boulder.speed, dy * CFG.abilities.boulder.speed);

    this.boulderList.push({
      sprite,
      expiresAt: time + CFG.abilities.boulder.lifeMs,
      hits: new Set<EnemyUnit>(),
    });
  }

  private updateBoulders(time: number) {
    for (const boulder of [...this.boulderList]) {
      if (!boulder.sprite.active || time >= boulder.expiresAt) {
        boulder.sprite.destroy();
        this.boulderList = this.boulderList.filter((b) => b !== boulder);
        continue;
      }

      const { x, y } = boulder.sprite;
      if (x < -40 || x > WORLD_W + 40 || y < -40 || y > WORLD_H + 40) {
        boulder.sprite.destroy();
        this.boulderList = this.boulderList.filter((b) => b !== boulder);
        continue;
      }

      for (const unit of Array.from(this.units.values())) {
        if (boulder.hits.has(unit) || !unit.sprite.active) continue;
        const d = Phaser.Math.Distance.Between(x, y, unit.sprite.x, unit.sprite.y);
        if (d > CFG.abilities.boulder.radius + unit.bodyRadius + 8) continue;
        boulder.hits.add(unit);
        const ang = Phaser.Math.Angle.Between(
          this.player.x,
          this.player.y,
          unit.sprite.x,
          unit.sprite.y
        );
        unit.sprite.x += Math.cos(ang) * CFG.abilities.boulder.nudge;
        unit.sprite.y += Math.sin(ang) * CFG.abilities.boulder.nudge;
        this.hitEnemy(
          unit,
          CFG.abilities.boulder.damage,
          CFG.abilities.boulder.postureDamage,
          time
        );
      }
    }
  }

  private tryFlare(time: number) {
    if (time < this.flareReadyAt) return;
    this.flareReadyAt = time + CFG.abilities.flare.cooldownMs;
    sfx.flare();
    this.flare = {
      x: this.player.x,
      y: this.player.y,
      until: time + CFG.abilities.flare.durationMs,
    };

    const ring = this.add.circle(this.player.x, this.player.y, 18, 0x000000, 0).setDepth(19);
    ring.setStrokeStyle(4, 0xc65a1a, 0.9);
    this.tweens.add({
      targets: ring,
      scale: CFG.abilities.flare.radius / 18,
      alpha: 0,
      duration: 620,
      onComplete: () => ring.destroy(),
    });

    this.pushStats(true);
  }

  private updateFlare(time: number) {
    if (this.flare && time >= this.flare.until) this.flare = null;
  }

  private tryAmbush(time: number) {
    if (time < this.ambushReadyAt) return;

    let lead: EnemyUnit | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const unit of this.units.values()) {
      if (!unit.sprite.active) continue;
      const d = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        unit.sprite.x,
        unit.sprite.y
      );
      if (d < bestDist) {
        bestDist = d;
        lead = unit;
      }
    }
    if (!lead) return;

    this.ambushReadyAt = time + CFG.abilities.ambush.cooldownMs;
    sfx.horn();
    const cx = lead.sprite.x;
    const cy = lead.sprite.y;

    const ring = this.add.circle(cx, cy, 18, 0x000000, 0).setDepth(19);
    ring.setStrokeStyle(5, 0xd8b25a, 0.95);
    this.tweens.add({
      targets: ring,
      scale: CFG.abilities.ambush.radius / 18,
      alpha: 0,
      duration: 420,
      onComplete: () => ring.destroy(),
    });

    for (const unit of Array.from(this.units.values())) {
      if (!unit.sprite.active) continue;
      const d = Phaser.Math.Distance.Between(cx, cy, unit.sprite.x, unit.sprite.y);
      if (d > CFG.abilities.ambush.radius) continue;
      this.hitEnemy(unit, CFG.abilities.ambush.damage, CFG.abilities.ambush.postureDamage, time);
    }

    this.pushStats(true);
  }

  /* ══════════════════════════════════════════════════════════
     RENDERING
     ══════════════════════════════════════════════════════════ */

  private drawWorldFx(time: number) {
    const g = this.fxGfx;
    g.clear();
    this.drawShadows();

    // Mission marker — where on the map this step of the journey happens
    const objective = this.currentMission();
    if (objective) {
      const pulse = 0.55 + 0.45 * Math.sin(time / 240);
      g.lineStyle(4, 0xc65a1a, pulse);
      g.strokeCircle(objective.x, objective.y, 46);
      g.fillStyle(0xd8a24a, pulse);
      g.fillCircle(objective.x, objective.y - 62, 9);

      // Compass chevron pointing at the objective
      const dx = objective.x - this.player.x;
      const dy = objective.y - this.player.y;
      const len = Math.hypot(dx, dy) || 1;
      if (len > 150) {
        const ux = dx / len;
        const uy = dy / len;
        const px = this.player.x + ux * 104;
        const py = this.player.y + uy * 104;
        const s = 15;
        g.fillStyle(0xf2c46b, 0.92);
        g.fillTriangle(
          px + ux * s,
          py + uy * s,
          px - ux * s * 0.7 - uy * s * 0.75,
          py - uy * s * 0.7 + ux * s * 0.75,
          px - ux * s * 0.7 + uy * s * 0.75,
          py - uy * s * 0.7 - ux * s * 0.75
        );
      }
    }

    // Temple auras
    for (const temple of TEMPLES) {
      const blessed = this.blessings.has(temple.id);
      g.lineStyle(2, 0xe8dcc0, blessed ? 0.16 : 0.34);
      g.strokeCircle(temple.x, temple.y + 30, temple.r * 0.72);
    }

    // Travel waypoint — where the palkhi is carrying you
    if (this.waypoint) {
      const pulse = 0.5 + 0.5 * Math.sin(time / 200);
      g.lineStyle(3, 0x8fd0ff, 0.35 + 0.45 * pulse);
      g.strokeCircle(this.waypoint.x, this.waypoint.y, 60 + pulse * 12);
      g.fillStyle(0x8fd0ff, 0.8);
      g.fillCircle(this.waypoint.x, this.waypoint.y - 74, 8);
    }

    // Palkhi — four bearers carry the Mavala between the forts
    if (this.travelMode === "palkhi") {
      const spin = time / 260;
      for (let i = 0; i < 4; i++) {
        const a = spin + (i / 4) * Math.PI * 2;
        g.fillStyle(0x2a2620, 0.85);
        g.fillCircle(this.player.x + Math.cos(a) * 30, this.player.y + Math.sin(a) * 22, 7);
        g.fillStyle(0xd8a24a, 0.7);
        g.fillCircle(this.player.x + Math.cos(a) * 30, this.player.y + Math.sin(a) * 22, 3);
      }
      g.lineStyle(3, 0xd8a24a, 0.75);
      g.strokeCircle(this.player.x, this.player.y, 36);
    }

    // Flare field
    if (this.flare && time < this.flare.until) {
      const pulse = 0.18 + 0.1 * Math.sin(time / 130);
      g.fillStyle(0xc65a1a, pulse * 0.35);
      g.fillCircle(this.flare.x, this.flare.y, CFG.abilities.flare.radius);
      g.lineStyle(2, 0xc65a1a, 0.7);
      g.strokeCircle(this.flare.x, this.flare.y, CFG.abilities.flare.radius);
    }

    // Boss arena
    if (this.activeBossDef && this.activeBoss) {
      const def = this.activeBossDef;
      g.lineStyle(3, 0xd6452f, 0.3 + 0.15 * Math.sin(time / 200));
      g.strokeCircle(def.x, def.y, def.arena);
    }

    // Night falls on Lal Mahal while Shaista Khan's raid is live
    const wantNight = this.activeBossDef?.id === "shaista" ? 0.44 : 0;
    this.nightGfx.setAlpha(Phaser.Math.Linear(this.nightGfx.alpha, wantNight, 0.03));
    if (this.nightGfx.alpha > 0.05) {
      const glow = this.nightGfx.alpha;
      const lal = BOSSES.find((b) => b.id === "shaista") ?? HOME_FORT;
      const torches = [
        { x: lal.x - 320, y: lal.y - 280 },
        { x: lal.x + 300, y: lal.y - 40 },
        { x: lal.x - 260, y: lal.y + 120 },
        { x: lal.x + 180, y: lal.y + 220 },
      ];
      for (const t of torches) {
        g.fillStyle(0xd8a24a, 0.5 * glow * 2);
        g.fillCircle(t.x, t.y, 14);
        g.fillStyle(0xffd98a, 0.7 * glow * 2);
        g.fillCircle(t.x, t.y, 6);
      }
    }

    // Enemies
    for (const unit of this.units.values()) {
      if (!unit.sprite.active) continue;

      if (unit.staggerUntil > time) {
        unit.sprite.setTint(0xf2c46b);
        g.lineStyle(2, 0xf2c46b, 0.95);
        g.strokeCircle(unit.sprite.x, unit.sprite.y, unit.sprite.displayHeight * 0.55);
      } else if (unit.bossId) {
        unit.sprite.setTint(BOSS_TINT[unit.bossId] ?? 0x9fc0ff);
        if (unit.armored) {
          // Guarded stance — his posture must break before steel tells.
          g.lineStyle(3, 0x8fb6e0, 0.55);
          g.strokeCircle(unit.sprite.x, unit.sprite.y, unit.sprite.displayHeight * 0.6);
        }
      } else {
        unit.sprite.clearTint();
      }

      if (unit.winding) {
        const t = Phaser.Math.Clamp(1 - (unit.windupEndsAt - time) / unit.windupMs, 0, 1);
        const len = CFG.enemy.attackRange * (0.5 + 0.5 * t);
        g.lineStyle(3, 0xd6452f, 0.35 + 0.6 * t);
        g.beginPath();
        g.moveTo(unit.sprite.x, unit.sprite.y);
        g.lineTo(
          unit.sprite.x + Math.cos(unit.windupAngle) * len,
          unit.sprite.y + Math.sin(unit.windupAngle) * len
        );
        g.strokePath();
      }

      if (!unit.bossId && unit.hp < unit.maxHp) {
        const w = 30;
        const x = unit.sprite.x - w / 2;
        const y = unit.sprite.y - unit.sprite.displayHeight * 0.62;
        g.fillStyle(0x000000, 0.55);
        g.fillRect(x, y, w, 4);
        g.fillStyle(unit.staggerUntil > time ? 0xf2c46b : 0xd6452f, 1);
        g.fillRect(x, y, w * Math.max(0, unit.hp / unit.maxHp), 4);
      }
    }

    // Ally marker
    if (this.ally && this.ally.sprite.active) {
      g.lineStyle(2, 0x8fd0a0, 0.6);
      g.strokeCircle(this.ally.sprite.x, this.ally.sprite.y + 22, 22);
    }

    // Slash arc
    if (time < this.slashFxUntil) {
      const halfArc = Phaser.Math.DegToRad(CFG.player.slashArcDeg) / 2;
      g.lineStyle(10, 0xffe6b8, 0.8);
      g.beginPath();
      g.arc(
        this.player.x,
        this.player.y,
        this.slashRange() * 0.78,
        this.slashFxAngle - halfArc,
        this.slashFxAngle + halfArc
      );
      g.strokePath();
    }

    // Boulder recharge ring / interaction dwell
    if (this.promptText && this.dwellMs > 0) {
      const t = Phaser.Math.Clamp(this.dwellMs / CFG.interaction.dwellMs, 0, 1);
      g.lineStyle(6, 0xd8a24a, 0.9);
      g.beginPath();
      g.arc(this.player.x, this.player.y, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
      g.strokePath();
    } else {
      const recharge = Phaser.Math.Clamp(
        1 - (this.boulderReadyAt - time) / CFG.abilities.boulder.cooldownMs,
        0,
        1
      );
      g.lineStyle(4, recharge >= 1 ? 0x9fd6a0 : 0x8b98a6, 0.7);
      g.beginPath();
      g.arc(
        this.player.x,
        this.player.y,
        this.mounted ? 46 : 32,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * recharge
      );
      g.strokePath();
    }

    // Facing pip
    g.fillStyle(0xf4e6cd, 0.8);
    g.fillCircle(
      this.player.x + Math.cos(this.facing) * (this.mounted ? 34 : 24),
      this.player.y + Math.sin(this.facing) * (this.mounted ? 34 : 24),
      4
    );
  }

  private drawShadows() {
    const s = this.shadowGfx;
    s.clear();
    const stamp = (x: number, y: number, h: number, w = 0.6) => {
      s.fillStyle(0x000000, 0.3);
      s.fillEllipse(x, y + h * 0.44, h * w, h * 0.17);
    };

    if (this.player && this.player.active) {
      stamp(
        this.player.x,
        this.player.y,
        this.player.displayHeight,
        this.mounted ? 1.1 : 0.6
      );
    }
    if (this.ally && this.ally.sprite.active) {
      stamp(this.ally.sprite.x, this.ally.sprite.y, CFG.ally.displayHeight);
    }
    for (const unit of this.units.values()) {
      if (!unit.sprite.active) continue;
      stamp(unit.sprite.x, unit.sprite.y, unit.sprite.displayHeight, unit.bossId ? 0.9 : 0.6);
    }
  }

  /* ══════════════════════════════════════════════════════════
     SCORE / STATS / LIFECYCLE
     ══════════════════════════════════════════════════════════ */

  private setScore(value: number) {
    this.score = value;
    EventBus.emit("score-update", this.score);
  }

  private addScore(amount: number) {
    this.setScore(this.score + amount);
  }

  private pushStats(force = false) {
    const now = this.time.now;
    if (!force && now - this.lastStatsAt < 90) return;
    this.lastStatsAt = now;

    const objective = this.currentMission();
    const era = eraOfMission(objective);
    const boss = this.activeBoss;
    const def = this.activeBossDef;
    const distance = objective
      ? Math.round(
          Phaser.Math.Distance.Between(this.player.x, this.player.y, objective.x, objective.y) / 8
        )
      : 0;

    EventBus.emit("game-stats", {
      district: this.districtName,
      objective: objective ? objective.brief : "",
      objectiveStep: this.objectiveIndex,
      objectiveDist: distance,
      // ── Campaign: era → mission → quest ──
      eraName: era.name,
      eraYears: era.years,
      eraIndex: era.index,
      eraColor: era.color,
      eraStep: eraStepOf(this.objectiveIndex),
      eraMissions: eraMissionCount(era.id),
      missionId: objective ? objective.id : "",
      missionTitle: objective ? objective.title : "",
      missionType: objective ? objective.type : "",
      missionStep: Math.min(MISSION_COUNT, this.objectiveIndex + 1),
      missionCount: MISSION_COUNT,
      campaignPct: campaignPctAt(this.objectiveIndex),
      questNow: this.questProgress,
      questGoal: objective?.quota ?? 0,
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      mohars: this.mohars,
      mounted: this.mounted ? 1 : 0,
      hasHorse: this.hasHorse ? 1 : 0,
      prompt: this.promptText,
      promptKind: this.promptKind,
      vitality: Math.round(this.vitality),
      maxVitality: this.maxVitality(),
      posture: Math.round(this.posture),
      maxPosture: this.maxPosture(),
      gate: Math.round(this.integrity),
      siege: def && def.kind === "siege" ? 1 : 0,
      combo: this.combo,
      bossName: def ? def.name : "",
      bossTitle: def ? def.title : "",
      bossActive: boss && def ? 1 : 0,
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPosture: boss ? Math.round(boss.posture) : 0,
      bossMaxPosture: boss ? boss.maxPosture : 0,
      flareCd: Math.max(0, (this.flareReadyAt - now) / 1000),
      ambushCd: Math.max(0, (this.ambushReadyAt - now) / 1000),
      boulderCd: Math.max(0, (this.boulderReadyAt - now) / 1000),
      victory: this.campaignComplete ? 1 : 0,
      cameraAngle: cameraAngleAt(this.cameraAngleIndex).label,
      festival: festivalAt(this.festivalIndex).name,
      festivalMarathi: festivalAt(this.festivalIndex).marathi,
      festivalReady: this.time.now >= this.festivalReadyAt ? 1 : 0,
      festivalsHeld: this.festivalsHeld,
      templesVisited: this.blessings.size,
      templesTotal: TEMPLES.length,
      travelMode: this.travelMode,
      travelLabel:
        this.travelMode === "palkhi" ? "PALKHI" : this.travelMode === "ride" ? "RIDE" : "RUN",
      waypoint: this.waypoint ? this.waypoint.label : "",
      waypointDist: this.waypoint
        ? Math.round(
            Phaser.Math.Distance.Between(
              this.player.x,
              this.player.y,
              this.waypoint.x,
              this.waypoint.y
            ) / 10
          )
        : 0,
    });
  }

  private banner(title: string, subtitle: string, color: number, hold = 1500) {
    const hex = `#${color.toString(16).padStart(6, "0")}`;
    const cam = this.cameras.main;
    const x = cam.worldView.centerX;
    const y = cam.worldView.centerY - 60;

    const t = this.add
      .text(x, y, title, {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "42px",
        fontStyle: "bold",
        color: hex,
        stroke: "#0b0c0e",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(60)
      .setAlpha(0);

    const s = this.add
      .text(x, y + 46, subtitle, {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "20px",
        color: "#ede3d0",
        stroke: "#0b0c0e",
        strokeThickness: 4,
        align: "center",
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5)
      .setDepth(60)
      .setAlpha(0);

    this.tweens.add({
      targets: [t, s],
      alpha: 1,
      duration: 420,
      yoyo: true,
      hold,
      onComplete: () => {
        t.destroy();
        s.destroy();
      },
    });
  }

  private toast(text: string, hold = 2000) {
    const t = this.add
      .text(this.player.x, this.player.y - 70, text, {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "20px",
        color: "#ffe6b8",
        stroke: "#0b0c0e",
        strokeThickness: 5,
        align: "center",
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5)
      .setDepth(55);

    this.tweens.add({
      targets: t,
      y: t.y - 46,
      alpha: 0,
      duration: hold,
      ease: "Sine.easeOut",
      onComplete: () => t.destroy(),
    });
  }

  private endRun() {
    if (!this.running) return;
    this.running = false;
    this.pendingSlash = null;

    for (const unit of this.units.values()) {
      getBody(unit.sprite)?.setVelocity(0, 0);
    }
    this.physics.world.pause();

    const finalScore = this.score;
    EventBus.emit("game-over", { score: finalScore });
    reportPoints(finalScore);
  }

  /* ══════════════════════════════════════════════════════════
     EVENT HANDLERS
     ══════════════════════════════════════════════════════════ */

  private handlePause = () => {
    stopSound("music");
    this.scene.pause();
    this.physics.world.pause();
    EventBus.emit("game-paused");
  };

  private handleResume = () => {
    sfx.music();
    this.scene.resume();
    this.physics.world.resume();
    EventBus.emit("game-resumed");
  };

  /** The journey map is read-only: freeze the field, never the pause menu. */
  private handleMapOpen = () => {
    if (!this.running) return;
    stopSound("music");
    this.scene.pause();
    this.physics.world.pause();
  };

  private handleMapClose = () => {
    sfx.music();
    this.scene.resume();
    this.physics.world.resume();
  };

  private handleRestart = () => {
    stopSound("music");
    this.scene.resume();
    this.physics.world.resume();
    this.scene.restart();
  };

  private handleFlare = () => {
    if (this.running) this.tryFlare(this.time.now);
  };

  private handleAmbush = () => {
    if (this.running) this.tryAmbush(this.time.now);
  };

  /* ── Camera angles ─────────────────────────────────────── */

  /** Snap the field to one of the preset camera angles. */
  private applyCameraAngle(index: number, announce = true) {
    const cam = this.cameras.main;
    const angle = cameraAngleAt(index);
    this.cameraAngleIndex = CAMERA_ANGLES.findIndex((a) => a.id === angle.id);
    cam.setRotation(Phaser.Math.DegToRad(angle.rotationDeg));
    cam.setZoom(
      Phaser.Math.Clamp(
        CFG.camera.defaultZoom * angle.zoom,
        PINCH.minZoom,
        PINCH.maxZoom
      )
    );
    if (announce) {
      this.toast(`Camera — ${angle.label}`, 1200);
      this.pushStats(true);
    }
  }

  /** CAM button / C key: cycle through the battlefield angles. */
  private cycleCamera() {
    this.applyCameraAngle(this.cameraAngleIndex + 1);
  }

  private handleCycleCamera = () => {
    if (!this.running) return;
    this.cycleCamera();
  };

  private handleShoutWarcry = () => {
    if (!this.running) return;
    this.cryWarcry(true);
  };

  /* ── Warcries ──────────────────────────────────────────── */

  /** Shout a warcry — the chant plays and the line crosses the field. */
  private cryWarcry(force = false) {
    const now = this.time.now;
    if (!force && now - this.lastWarcryAt < 2600) return;
    this.lastWarcryAt = now;
    const cry = warcryAt(this.warcryIndex);
    this.warcryIndex += 1;
    sfx[cry.sound]();
    this.banner(cry.text, cry.marathi, 0xf2c46b, 1100);
  }

  /* ── Festivals of Maharashtra ──────────────────────────── */

  /** A temple keeps the day's festival: lamps, kites, colour and a shout. */
  private celebrateFestival(temple: TempleDef) {
    const now = this.time.now;
    if (now < this.festivalReadyAt) return;

    const fest = festivalAt(this.festivalIndex);
    this.festivalReadyAt = now + FESTIVAL_TUNING.cooldownMs;
    this.festivalIndex += 1;
    this.festivalsHeld += 1;

    this.addScore(fest.score);
    this.mohars += fest.mohars;
    this.vitality = this.maxVitality();
    this.posture = this.maxPosture();
    sfx.bell();

    this.festivalFx(fest.fx, fest.colors, temple.x, temple.y - 30);
    this.cryWarcry(true);
    this.banner(
      `${fest.marathi} · ${fest.name}`,
      `${temple.name} — ${fest.story}`,
      0xd8a24a,
      FESTIVAL_TUNING.holdMs
    );
    reportPoints(this.score);
    this.pushStats(true);
  }

  /** Shape-based celebration FX — no art assets needed. */
  private festivalFx(kind: string, colors: number[], x: number, y: number) {
    const count = FESTIVAL_TUNING.count;
    for (let i = 0; i < count; i++) {
      const color = colors[i % colors.length];
      const ang = (i / count) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.25, 0.25);
      const dist = Phaser.Math.Between(26, FESTIVAL_TUNING.spread);
      const px = x + Math.cos(ang) * dist;
      const py = y + Math.sin(ang) * dist * 0.7;

      let shape: Phaser.GameObjects.Shape;
      if (kind === "kites") {
        shape = this.add.triangle(px, py, 0, 0, 22, 10, 8, 26, color).setDepth(52);
      } else if (kind === "colours") {
        shape = this.add
          .circle(px, py, Phaser.Math.Between(5, 12), color, 0.9)
          .setDepth(52);
      } else if (kind === "flags") {
        shape = this.add.rectangle(px, py, 6, 32, color, 0.95).setDepth(52);
      } else {
        shape = this.add
          .circle(px, py, Phaser.Math.Between(4, 9), color, 0.95)
          .setDepth(52);
      }

      const rise =
        kind === "kites"
          ? Phaser.Math.Between(160, 320)
          : Phaser.Math.Between(70, 200);

      this.tweens.add({
        targets: shape,
        y: py - rise,
        x: px + Phaser.Math.Between(-46, 46),
        alpha: 0,
        scale: kind === "colours" ? 2.1 : 1,
        duration: Phaser.Math.Between(900, 1900),
        delay: i * 40,
        ease: "Sine.easeOut",
        onComplete: () => shape.destroy(),
      });
    }

    const ring = this.add.circle(x, y, 22, 0x000000, 0).setDepth(51);
    ring.setStrokeStyle(4, 0xffe6b8, 0.85);
    this.tweens.add({
      targets: ring,
      scale: 8,
      alpha: 0,
      duration: 720,
      onComplete: () => ring.destroy(),
    });
  }

  private handleInteract = () => {
    if (!this.running) return;
    if (this.nearZoneId) this.useZone(this.nearZoneId, this.promptKind);
  };

  private handleToggleMount = () => {
    if (!this.running) return;
    if (!this.hasHorse) {
      this.toast("No horse yet — claim one at a fort stable.", 2000);
      return;
    }
    if (this.travelMode === "ride") {
      this.travelMode = "run";
      this.mounted = false;
    } else {
      this.travelMode = "ride";
      this.mounted = true;
    }
    this.horseHits = 0;
    this.applyMountVisual();
    sfx.hooves();
    this.toast(
      this.travelMode === "ride" ? "Mounted — ride for the next fort." : "On foot again.",
      1600
    );
    this.pushStats(true);
  };

  /** RUN / RIDE / PALKHI from the field bar. */
  private handleTravelMode = (mode: unknown) => {
    if (!this.running) return;
    const next = String(mode);
    if (next === "ride") {
      if (!this.hasHorse) {
        this.toast("No horse yet — claim one at a fort stable.", 2000);
        return;
      }
      this.travelMode = "ride";
      this.mounted = true;
      this.horseHits = 0;
      this.applyMountVisual();
      sfx.hooves();
      this.toast("Ride — faster on the road, but the road still bites.", 1800);
    } else if (next === "palkhi") {
      this.travelMode = "palkhi";
      this.mounted = false;
      this.palkhiBearers = 4;
      this.applyMountVisual();
      this.toast("Palkhi — carried on, rested and unarmed.", 2200);
    } else {
      this.travelMode = "run";
      this.mounted = false;
      this.applyMountVisual();
      this.toast("On foot — run.", 1400);
    }
    this.pushStats(true);
  };

  /** Pick the next fort and have the palkhi carry you there. */
  private handleTravelWaypoint = () => {
    if (!this.running) return;
    const fort = FORTS[this.waypointIndex % FORTS.length];
    this.waypointIndex = (this.waypointIndex + 1) % FORTS.length;
    const gate = fortGate(fort);
    this.waypoint = {
      x: gate.x,
      y: gate.y + (fort.gate === "south" ? 70 : 0),
      label: fort.name,
    };
    this.travelMode = "palkhi";
    this.mounted = false;
    this.palkhiBearers = 4;
    this.applyMountVisual();
    sfx.bell();
    const kos = Math.round(
      Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.waypoint.x,
        this.waypoint.y
      ) / 10
    );
    this.toast(`Palkhi to ${fort.name} — ${kos} kos. Let go of the stick to travel.`, 3400);
    this.pushStats(true);
  };

  private handleDarshanClose = () => {
    if (!this.darshanOpen) return;
    this.darshanOpen = false;
    this.scene.resume();
    this.physics.world.resume();
  };

  private handleBuyHeal = () => {
    if (!this.running || !this.nearVendor) return;
    if (this.vitality >= this.maxVitality()) {
      this.toast("You are already whole.", 1400);
      return;
    }
    if (this.mohars < CFG.economy.healCost) {
      this.toast("Not enough mohars.", 1400);
      return;
    }
    this.mohars -= CFG.economy.healCost;
    this.vitality = this.maxVitality();
    sfx.coin();
    this.toast("Vitality restored.", 1500);
    this.pushStats(true);
  };

  private handleBuyPosture = () => {
    if (!this.running || !this.nearVendor) return;
    if (this.posturePurchases >= CFG.economy.postureUpgradeCap) {
      this.toast("Your posture is already steel.", 1500);
      return;
    }
    if (this.mohars < CFG.economy.postureCost) {
      this.toast("Not enough mohars.", 1400);
      return;
    }
    this.mohars -= CFG.economy.postureCost;
    this.posturePurchases += 1;
    this.maxPostureBonus += CFG.economy.postureUpgrade;
    this.posture = this.maxPosture();
    sfx.coin();
    this.toast("Posture training — your guard grows.", 1600);
    this.pushStats(true);
  };

  private handleBuyMavala = () => {
    if (!this.running || !this.nearVendor) return;
    if (this.ally) {
      this.toast("A Mavala already rides with you.", 1500);
      return;
    }
    if (this.mohars < CFG.economy.mavalaCost) {
      this.toast("Not enough mohars.", 1400);
      return;
    }
    this.mohars -= CFG.economy.mavalaCost;

    const sprite = this.physics.add.sprite(
      this.player.x + 46,
      this.player.y + 30,
      "mavala"
    );
    sprite.setDepth(5);
    this.fitSprite(sprite, CFG.ally.displayHeight);
    this.applyCircleBody(sprite);
    this.physics.add.collider(sprite, this.obstacles);

    this.ally = { sprite, nextAttackAt: 0 };
    sfx.coin();
    this.toast("A Mavala joins your band.", 1800);
    this.pushStats(true);
  };
}

interface BossBehavior {
  windupMs: number;
  cooldownMs: number;
  postureDrain: number;
  retreatMs: number;
  armored: boolean;
}

const BOSS_BEHAVIOR: Record<string, BossBehavior> = { ...CFG.bossBehavior };

function bossBehaviorFor(id: string): BossBehavior {
  const found = BOSS_BEHAVIOR[id];
  if (found) return found;
  return {
    windupMs: CFG.enemy.attackWindupMs,
    cooldownMs: CFG.enemy.attackCooldownMs,
    postureDrain: FALLBACK_POSTURE_DRAIN,
    retreatMs: 0,
    armored: false,
  };
}
