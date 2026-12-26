/**
 * SWARAJYA — Ganimi Kava
 *
 * Single source of truth for every value that affects play feel. Rebalancing is
 * a values-only edit: change numbers here, never redesign mechanics.
 */

export const GAME_CONFIG = {
  world: {
    width: 6800,
    height: 5200,
  },

  camera: {
    /** Close over-the-shoulder framing — the old zoom showed too much ground. */
    defaultZoom: 1.5,
    minZoom: 1,
    maxZoom: 3.2,
    wheelStep: 1.12,
    followLerp: 0.14,
    /** A full 360° swing: the camera can orbit right around the Mavala. */
    pinchMaxRotationDeg: 180,
    /** Fraction of pinch scale change ignored before zoom kicks in. */
    pinchDeadZone: 0.02,
  },

  /** Getting from one fort to the next — run, ride, or be carried by palkhi. */
  travel: {
    /** Palkhi is the fastest way to cross the Deccan, but you cannot fight. */
    palkhiSpeedFactor: 2.15,
    palkhiHealPerSec: 5,
    /** Bearers are pilgrims: enemies barely notice a palkhi passing. */
    palkhiAggroFactor: 0.22,
    /** How close counts as "arrived" at a travel waypoint. */
    waypointArriveRadius: 160,
    /** Palkhi walks itself to the chosen fort when the Mavala lets go of input. */
    autopilotBelow: 0.12,
  },

  player: {
    moveSpeed: 236,
    displayHeight: 70,
    attackMoveFactor: 0.42,
    maxVitality: 100,
    maxPosture: 100,
    slashDamage: 34,
    slashPostureDamage: 30,
    slashRange: 92,
    slashArcDeg: 112,
    slashCooldownMs: 320,
    slashWindupMs: 80,
    slashActiveMs: 150,
    slashPostureCost: 18,
    finisherMultiplier: 2,
    armoredChipFactor: 0.5,
    knockbackNudge: 14,
    aimAssistRangeFactor: 1.3,
    postureRegenPerSec: 24,
    vitalityRegenPerSec: 2.2,
    vitalityRegenDelayMs: 4200,
    hurtInvulnMs: 750,
  },

  mount: {
    speedFactor: 1.75,
    displayHeight: 104,
    trampleDamage: 26,
    trampleRadius: 46,
    trampleCooldownMs: 520,
    slashRangeBonus: 26,
    slashDamageBonus: 8,
    slashCooldownFactor: 1.25,
    knockOffHits: 3,
  },

  ally: {
    speed: 205,
    damage: 18,
    postureDamage: 14,
    attackRange: 74,
    attackCooldownMs: 900,
    followDistance: 90,
    displayHeight: 58,
  },

  enemy: {
    aggroRadius: 250,
    leashRadius: 540,
    attackRange: 62,
    attackWindupMs: 520,
    attackCooldownMs: 1150,
    breakDurationMs: 2600,
    postureRegenPerSec: 8,
    attackPostureDrain: 14,
    foliageAggroMultiplier: 0.35,
    gateDamage: [6, 9, 13],
    roamRespawnMs: 14000,
    patrolRadius: 130,
    tiers: [
      {
        key: "sepoy",
        hp: 68,
        speed: 54,
        engageSpeed: 80,
        damage: 8,
        displayHeight: 54,
        bodyRadius: 12,
        score: 10,
      },
      {
        key: "sowar",
        hp: 112,
        speed: 68,
        engageSpeed: 98,
        damage: 12,
        displayHeight: 60,
        bodyRadius: 13,
        score: 18,
      },
      {
        key: "havildar",
        hp: 168,
        speed: 46,
        engageSpeed: 64,
        damage: 16,
        displayHeight: 72,
        bodyRadius: 15,
        score: 28,
      },
    ],
  },

  /**
   * Per-boss fight feel. Afzal Khan is a posture duel: armoured until his guard
   * breaks, but his blows tear through your posture. Shaista Khan's night raid
   * is fast and kiting — he darts in, strikes, and slips back behind his guards.
   * Aurangzeb fights slower and heavier while his column runs the gate.
   */
  bossBehavior: {
    afzal: {
      windupMs: 1020,
      cooldownMs: 1700,
      postureDrain: 34,
      retreatMs: 0,
      armored: true,
    },
    shaista: {
      windupMs: 430,
      cooldownMs: 900,
      postureDrain: 20,
      retreatMs: 660,
      armored: false,
    },
    aurangzeb: {
      windupMs: 640,
      cooldownMs: 1120,
      postureDrain: 28,
      retreatMs: 0,
      armored: false,
    },
    /** Tararani's war: Zulfikar Khan presses hard and wears your guard down. */
    zulfikar: {
      windupMs: 780,
      cooldownMs: 1240,
      postureDrain: 26,
      retreatMs: 0,
      armored: false,
    },
    /** Peshwa era: the Nizam's vanguard is heavy, patient and armoured. */
    nizam: {
      windupMs: 920,
      cooldownMs: 1500,
      postureDrain: 30,
      retreatMs: 420,
      armored: true,
    },
  },

  /** Campaign pacing — rewards for closing a mission and an era. */
  campaign: {
    missionScore: 80,
    missionMohars: 24,
    eraScore: 260,
    eraMohars: 70,
    arrivalRadius: 120,
  },

  abilities: {
    boulder: {
      cooldownMs: 5200,
      speed: 620,
      radius: 34,
      damage: 52,
      postureDamage: 40,
      lifeMs: 1400,
      nudge: 22,
    },
    flare: {
      cooldownMs: 9000,
      durationMs: 3200,
      radius: 200,
    },
    ambush: {
      cooldownMs: 12000,
      radius: 170,
      damage: 64,
      postureDamage: 60,
    },
  },

  scoring: {
    comboWindowMs: 2600,
    comboStep: 0.25,
    comboMax: 5,
    breakBonus: 6,
    bossReward: 120,
    templeBlessing: 40,
  },

  economy: {
    moharPerTier: [6, 11, 18],
    bossReward: 90,
    healCost: 20,
    postureCost: 40,
    mavalaCost: 60,
    postureUpgrade: 8,
    postureUpgradeCap: 40,
    allyDamageBonus: 6,
  },

  fort: {
    maxIntegrity: 100,
    siegeSpawnMs: 2600,
    siegeGateCost: 7,
    siegeMaxMinions: 7,
  },

  interaction: {
    dwellMs: 460,
    radiusPad: 0,
  },

  media: {
    lowVitalityThreshold: 30,
  },
} as const;
