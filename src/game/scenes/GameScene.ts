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
import { CAMERA_ANGLES, PINCH, cameraAngleAt } from "../camera";
import { FESTIVAL_TUNING, festivalAt } from "../festivals";
import { warcryAt } from "../warcries";

const CFG = GAME_CONFIG;

/** Posture a hit costs when no per-unit value is supplied. */
const FALLBACK_POSTURE_DRAIN = CFG.enemy.attackPostureDrain ?? 14;
/** Damage kept by an armoured boss that has not had his guard broken. */
const ARMORED_CHIP = CFG.player.armoredChipFactor ?? 0.5;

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
  private integrity = CFG.fort.maxIntegrity;
  /** Index into MISSIONS — the campaign step the player is on. */
  private objectiveIndex = 0;
  /** Enemies felled towards the current skirmish mission's quota. */
  private questProgress = 0;
  private campaignComplete = false;
  private districtName = "Rajgad";

  // ── Player ───────────────────────────────────────────────
  private vitality = CFG.player.maxVitality;
  private posture = CFG.player.maxPosture;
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

  privat
