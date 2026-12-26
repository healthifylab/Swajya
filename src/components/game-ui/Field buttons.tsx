import { useCallback } from "react";
import { EventBus } from "../../game/EventBus";
import type { GameStats } from "../../game/EventBus";

interface FieldButtonsProps {
  stats?: GameStats;
}

/**
 * The field bar — always-visible touch controls that work in landscape AND
 * portrait, sized with `clamp()` so they stay thumb-friendly on a phone held
 * upright. CAM cycles the camera angles, the cry button shouts a warcry, and
 * the festival chip shows which festival is being kept and where.
 */
export function FieldButtons({ stats }: FieldButtonsProps) {
  const cycleCamera = useCallback(() => EventBus.emit("cycle-camera"), []);
  const shout = useCallback(() => EventBus.emit("shout-warcry"), []);

  const angle = String(stats?.cameraAngle ?? "North-up");
  const festival = String(stats?.festival ?? "Gudi Padwa");
  const marathi = String(stats?.festivalMarathi ?? "");
  const ready = Number(stats?.festivalReady ?? 0) > 0;
  const held = Number(stats?.festivalsHeld ?? 0);
  const temples = Number(stats?.templesVisited ?? 0);
  const templesTotal = Number(stats?.templesTotal ?? 12);

  const chip: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "1px",
    minHeight: "clamp(38px, 7.5cqh, 62px)",
    padding: "0.5em 0.85em",
    borderRadius: "10px",
    border: "1px solid rgba(216, 162, 74, 0.42)",
    background: "rgba(11, 12, 14, 0.74)",
    color: "#ede3d0",
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    fontSize: "clamp(9px, 1.05cqw, 15px)",
    fontWeight: 700,
    letterSpacing: "0.04em",
    lineHeight: 1.15,
    cursor: "pointer",
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    pointerEvents: "auto",
  };

  const sub: React.CSSProperties = {
    fontSize: "0.78em",
    fontWeight: 600,
    opacity: 0.72,
    letterSpacing: "0.02em",
  };

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "clamp(46px, 9cqh, 86px)",
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "stretch",
        gap: "clamp(4px, 0.7cqw, 10px)",
        zIndex: 22,
        pointerEvents: "none",
        maxWidth: "96%",
      }}
    >
      <button type="button" style={chip} onClick={cycleCamera} aria-label="Change camera angle">
        <span>◎ CAM</span>
        <span style={sub}>{angle}</span>
      </button>

      <button
        type="button"
        style={{ ...chip, borderColor: "rgba(198, 90, 26, 0.6)" }}
        onClick={shout}
        aria-label="Shout a warcry"
      >
        <span>📣 JAI</span>
        <span style={sub}>Har Har Mahadev</span>
      </button>

      <div
        style={{
          ...chip,
          cursor: "default",
          borderColor: ready ? "rgba(216, 162, 74, 0.9)" : "rgba(216, 162, 74, 0.28)",
          boxShadow: ready ? "0 0 14px rgba(216, 162, 74, 0.35)" : "none",
        }}
      >
        <span>🪔 {marathi || festival}</span>
        <span style={sub}>
          {ready ? "celebrate at a temple" : `${held} kept · ${temples}/${templesTotal} temples`}
        </span>
      </div>
    </div>
  );
}
