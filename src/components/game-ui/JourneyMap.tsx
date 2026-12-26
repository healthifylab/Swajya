import { useMemo, useState } from "react";
import type { GameStats } from "../../game/EventBus";
import {
  ERAS,
  MISSIONS,
  MISSION_TYPE_GLYPH,
  MISSION_TYPE_LABEL,
  eraOfMission,
  missionsOfEra,
} from "../../game/campaign";
import { DISTRICTS, WORLD_H, WORLD_W } from "../../game/world";

interface JourneyMapProps {
  stats?: GameStats;
  onClose: () => void;
}

const FONT = "Inter, system-ui, -apple-system, sans-serif";
const IVORY = "#EDE3D0";
const SAFFRON = "#C65A1A";
const AMBER = "#D8A24A";

const num = (value: number | string | undefined, fallback = 0) =>
  typeof value === "number" ? value : fallback;

const str = (value: number | string | undefined, fallback = "") =>
  typeof value === "string" ? value : fallback;

/** Rough Deccan silhouette (0..100 user space) — the road of the campaign lies inside it. */
const DECCAN_PATH =
  "M 10,26 L 20,10 L 38,6 L 54,12 L 70,8 L 86,18 L 92,34 L 86,48 L 80,62 " +
  "L 70,72 L 60,74 L 52,84 L 40,90 L 30,94 L 18,92 L 10,78 L 6,60 L 8,42 Z";

const ROUTE = MISSIONS.map((m) => `${m.map.x * 100},${m.map.y * 100}`).join(" ");

export function JourneyMap({ stats, onClose }: JourneyMapProps) {
  const missionStep = num(stats?.missionStep, 1);
  const missionCount = num(stats?.missionCount, MISSIONS.length);
  const campaignPct = num(stats?.campaignPct, 0);
  const victory = num(stats?.victory) === 1;
  const playerX = num(stats?.playerX);
  const playerY = num(stats?.playerY);
  const objectiveDist = num(stats?.objectiveDist);
  const questNow = num(stats?.questNow);
  const questGoal = num(stats?.questGoal);

  const currentIndex = victory
    ? MISSIONS.length
    : Math.max(0, Math.min(MISSIONS.length - 1, missionStep - 1));

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const focusIndex = Math.min(
    MISSIONS.length - 1,
    selectedIndex ?? Math.min(currentIndex, MISSIONS.length - 1)
  );
  const focus = MISSIONS[focusIndex];
  const focusEra = eraOfMission(focus);
  const focusDone = focusIndex < currentIndex;
  const focusCurrent = focusIndex === currentIndex && !victory;

  const travelled = useMemo(
    () =>
      MISSIONS.slice(0, Math.max(1, Math.min(currentIndex + 1, MISSIONS.length)))
        .map((m) => `${m.map.x * 100},${m.map.y * 100}`)
        .join(" "),
    [currentIndex]
  );

  const missionsDone = Math.min(MISSIONS.length, currentIndex);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 30,
        display: "flex",
        flexDirection: "column",
        padding: "1.6cqh 2cqw 1.2cqh",
        gap: "1.2cqh",
        background:
          "radial-gradient(circle at 30% 20%, rgba(52,26,10,0.96) 0%, rgba(8,9,11,0.97) 72%)",
        fontFamily: FONT,
        color: IVORY,
        overflow: "hidden",
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1.4cqw",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "1.2cqw" }}>
          <div
            style={{
              fontSize: "0.9cqw",
              letterSpacing: "0.35em",
              fontWeight: 700,
              color: "rgba(198,90,26,0.95)",
            }}
          >
            स्वराज्य
          </div>
          <div
            style={{
              fontSize: "1.9cqw",
              fontWeight: 900,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              lineHeight: 1,
            }}
          >
            The Journey
          </div>
          <div
            style={{
              fontSize: "0.95cqw",
              fontWeight: 800,
              color: AMBER,
              whiteSpace: "nowrap",
            }}
          >
            {victory ? "Hindavi Swarajya" : `${missionsDone} / ${missionCount} missions`}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1cqw" }}>
          <div style={{ width: "16cqw", display: "flex", alignItems: "center", gap: "0.6cqw" }}>
            <div
              style={{
                flex: 1,
                height: "0.8cqh",
                borderRadius: "0.8cqh",
                background: "rgba(0,0,0,0.6)",
                border: "1px solid rgba(237,227,208,0.14)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, campaignPct))}%`,
                  height: "100%",
                  background: "linear-gradient(90deg,#8A2F2F,#C65A1A,#D8A24A)",
                }}
              />
            </div>
            <div style={{ fontSize: "0.85cqw", fontWeight: 800, color: "rgba(237,227,208,0.6)" }}>
              {campaignPct}%
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              cursor: "pointer",
              padding: "0.9cqh 1.8cqw",
              minHeight: 44,
              borderRadius: "1.6cqw",
              background: "rgba(237,227,208,0.08)",
              border: "1px solid rgba(237,227,208,0.3)",
              color: IVORY,
              fontSize: "1.1cqw",
              fontWeight: 800,
              letterSpacing: "0.08em",
              fontFamily: FONT,
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* ── Body: map + dossier ── */}
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: "1.6cqw" }}>
        {/* Map panel */}
        <div
          style={{
            position: "relative",
            height: "100%",
            aspectRatio: "1 / 1",
            borderRadius: "1.6cqw",
            background:
              "radial-gradient(circle at 40% 30%, rgba(60,44,26,0.6) 0%, rgba(14,12,10,0.86) 70%)",
            border: "1px solid rgba(216,162,74,0.28)",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          >
            {/* Deccan landmass */}
            <path
              d={DECCAN_PATH}
              fill="rgba(120,96,54,0.22)"
              stroke="rgba(216,162,74,0.45)"
              strokeWidth={0.5}
            />
            {/* Sea to the west */}
            <path
              d="M 4,40 L 8,42 L 6,60 L 10,78 L 14,92 L 4,96 Z"
              fill="rgba(46,74,104,0.35)"
            />

            {/* Grid */}
            {[20, 40, 60, 80].map((v) => (
              <g key={v} stroke="rgba(237,227,208,0.06)" strokeWidth={0.25}>
                <line x1={v} y1={4} x2={v} y2={96} />
                <line x1={4} y1={v} x2={96} y2={v} />
              </g>
            ))}

            {/* The whole route, unattended */}
            <polyline
              points={ROUTE}
              fill="none"
              stroke="rgba(237,227,208,0.16)"
              strokeWidth={0.7}
              strokeDasharray="1.4 1.8"
              strokeLinejoin="round"
            />
            {/* The route already ridden */}
            <polyline
              points={travelled}
              fill="none"
              stroke={SAFFRON}
              strokeOpacity={0.9}
              strokeWidth={1.1}
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Nodes */}
            {MISSIONS.map((mission, index) => {
              const cx = mission.map.x * 100;
              const cy = mission.map.y * 100;
              const era = eraOfMission(mission);
              const done = index < currentIndex;
              const current = index === currentIndex && !victory;
              const focused = index === focusIndex;

              return (
                <g
                  key={mission.id}
                  onClick={() => setSelectedIndex(index)}
                  style={{ cursor: "pointer" }}
                >
                  {current && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={3.4}
                      fill="none"
                      stroke={era.color}
                      strokeWidth={0.8}
                      opacity={0.8}
                      className="journey-node-pulse"
                    />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={focused ? 2.5 : 2}
                    fill={done ? era.color : current ? "rgba(237,227,208,0.92)" : "rgba(20,18,16,0.9)"}
                    stroke={done ? "rgba(255,240,214,0.8)" : era.color}
                    strokeWidth={focused ? 0.9 : 0.5}
                  />
                  {done && (
                    <text
                      x={cx}
                      y={cy + 0.9}
                      textAnchor="middle"
                      fontSize={2.4}
                      fontWeight={900}
                      fill="rgba(20,14,10,0.9)"
                      style={{ pointerEvents: "none" }}
                    >
                      ✓
                    </text>
                  )}
                  {!done && !current && (
                    <circle cx={cx} cy={cy} r={0.7} fill="rgba(237,227,208,0.35)" />
                  )}
                  {focused && (
                    <text
                      x={cx}
                      y={cy - 4}
                      textAnchor="middle"
                      fontSize={2.6}
                      fontWeight={900}
                      fill={IVORY}
                      stroke="rgba(0,0,0,0.85)"
                      strokeWidth={0.5}
                      style={{ pointerEvents: "none" }}
                    >
                      {mission.title}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Play-area inset — where the Mavala actually stands */}
          <div
            style={{
              position: "absolute",
              left: "1cqw",
              bottom: "1cqw",
              width: "34%",
              aspectRatio: `${WORLD_W} / ${WORLD_H}`,
              borderRadius: "0.9cqw",
              background: "rgba(10,11,14,0.86)",
              border: "1px solid rgba(216,162,74,0.35)",
              overflow: "hidden",
            }}
          >
            <svg
              viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
              preserveAspectRatio="xMidYMid meet"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            >
              {DISTRICTS.map((d) => (
                <rect
                  key={d.id}
                  x={d.rect.x}
                  y={d.rect.y}
                  width={d.rect.w}
                  height={d.rect.h}
                  fill={`#${d.ground.toString(16).padStart(6, "0")}`}
                  opacity={0.65}
                />
              ))}
              {focus && (
                <circle
                  cx={focus.x}
                  cy={focus.y}
                  r={90}
                  fill="none"
                  stroke={AMBER}
                  strokeWidth={26}
                  opacity={0.85}
                />
              )}
              <circle cx={playerX} cy={playerY} r={46} fill="#FFE6B8" />
              <circle cx={playerX} cy={playerY} r={92} fill="#FFE6B8" opacity={0.25} />
            </svg>
            <div
              style={{
                position: "absolute",
                top: "0.3cqh",
                left: "0.5cqw",
                fontSize: "0.72cqw",
                fontWeight: 800,
                letterSpacing: "0.14em",
                color: "rgba(237,227,208,0.55)",
              }}
            >
              YOUR POSITION
            </div>
          </div>
        </div>

        {/* Dossier */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: "1cqh",
            overflowY: "auto",
          }}
        >
          {/* Selected mission card */}
          <div
            style={{
              padding: "1.2cqh 1.4cqw",
              borderRadius: "1.6cqw",
              background: "rgba(237,227,208,0.05)",
              border: `1px solid ${focusEra.color}66`,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.8cqw",
                fontSize: "0.85cqw",
                fontWeight: 800,
                letterSpacing: "0.18em",
                color: focusEra.color,
              }}
            >
              <span>
                ERA {focusEra.index} · {focusEra.name.toUpperCase()}
              </span>
              <span style={{ color: "rgba(237,227,208,0.4)" }}>{focusEra.years}</span>
              <span style={{ marginLeft: "auto", color: "rgba(237,227,208,0.55)" }}>
                MISSION {focusIndex + 1} / {MISSIONS.length}
              </span>
            </div>

            <div
              style={{
                marginTop: "0.6cqh",
                display: "flex",
                alignItems: "baseline",
                gap: "0.8cqw",
              }}
            >
              <span style={{ fontSize: "1.7cqw", color: focusEra.color, lineHeight: 1 }}>
                {MISSION_TYPE_GLYPH[focus.type]}
              </span>
              <span
                style={{
                  fontSize: "1.7cqw",
                  fontWeight: 900,
                  lineHeight: 1.1,
                  color: IVORY,
                }}
              >
                {focus.title}
              </span>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: "0.78cqw",
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  color: "rgba(237,227,208,0.45)",
                  whiteSpace: "nowrap",
                }}
              >
                {MISSION_TYPE_LABEL[focus.type]}
              </span>
            </div>

            <div
              style={{
                marginTop: "0.7cqh",
                fontSize: "1.05cqw",
                lineHeight: 1.4,
                color: "rgba(237,227,208,0.82)",
              }}
            >
              {focus.brief}
            </div>

            {focusDone && (
              <div
                style={{
                  marginTop: "0.9cqh",
                  padding: "0.9cqh 1cqw",
                  borderRadius: "1.1cqw",
                  background: "rgba(78,154,120,0.1)",
                  border: "1px solid rgba(78,154,120,0.28)",
                  fontSize: "1cqw",
                  lineHeight: 1.4,
                  color: "rgba(237,227,208,0.78)",
                }}
              >
                <b style={{ color: "#8FD6A0", letterSpacing: "0.1em" }}>CHRONICLE · </b>
                {focus.chronicle}
              </div>
            )}

            {focusCurrent && (
              <div
                style={{
                  marginTop: "0.9cqh",
                  display: "flex",
                  alignItems: "center",
                  gap: "1cqw",
                  fontSize: "1cqw",
                  fontWeight: 800,
                  color: AMBER,
                }}
              >
                <span>◆ YOU ARE HERE</span>
                <span style={{ color: "rgba(237,227,208,0.6)" }}>
                  {objectiveDist} m away
                </span>
                {questGoal > 0 && (
                  <span style={{ color: "rgba(237,227,208,0.6)" }}>
                    · {questNow}/{questGoal} felled
                  </span>
                )}
              </div>
            )}

            {!focusDone && !focusCurrent && (
              <div
                style={{
                  marginTop: "0.9cqh",
                  fontSize: "0.95cqw",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "rgba(237,227,208,0.4)",
                }}
              >
                LOCKED — later in the journey
              </div>
            )}
          </div>

          {/* Era progress */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.7cqh",
            }}
          >
            {ERAS.map((era) => {
              const list = missionsOfEra(era.id);
              const done = Math.min(
                list.length,
                Math.max(
                  0,
                  list.filter((m) => MISSIONS.indexOf(m) < currentIndex).length
                )
              );
              return (
                <div
                  key={era.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.9cqw",
                    padding: "0.9cqh 1.1cqw",
                    borderRadius: "1.2cqw",
                    background:
                      era.id === focusEra.id
                        ? "rgba(237,227,208,0.07)"
                        : "rgba(237,227,208,0.03)",
                    border: `1px solid ${era.color}44`,
                  }}
                >
                  <div
                    style={{
                      width: "0.55cqw",
                      height: "0.55cqw",
                      borderRadius: "50%",
                      background: era.color,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: "1.05cqw", fontWeight: 800, lineHeight: 1.2 }}>
                      {era.name}
                    </div>
                    <div
                      style={{
                        fontSize: "0.8cqw",
                        color: "rgba(237,227,208,0.5)",
                        lineHeight: 1.3,
                      }}
                    >
                      {era.ruler} · {era.years}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: "0.95cqw",
                      fontWeight: 900,
                      color: done === list.length ? "#8FD6A0" : "rgba(237,227,208,0.6)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {done}/{list.length}
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: "auto",
              fontSize: "0.85cqw",
              lineHeight: 1.4,
              color: "rgba(237,227,208,0.42)",
            }}
          >
            {str(stats?.eraName)
              ? `Now riding: ${str(stats?.eraName)} — ${str(stats?.missionTitle)}`
              : "Tap any node to read its place in the chronicle."}
          </div>
        </div>
      </div>
    </div>
  );
}
