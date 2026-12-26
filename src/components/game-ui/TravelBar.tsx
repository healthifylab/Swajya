import type { GameStats } from "../../game/EventBus";
import { EventBus } from "../../game/EventBus";

interface TravelBarProps {
  stats?: GameStats;
}

const MODES: { id: string; label: string; glyph: string; hint: string }[] = [
  { id: "run", label: "RUN", glyph: "🏃", hint: "On foot — free, but slow and you fight on the way" },
  { id: "ride", label: "RIDE", glyph: "🐎", hint: "Horse — fast, and you trample what you hit" },
  { id: "palkhi", label: "PALKHI", glyph: "🛏", hint: "Carried — fastest, rested, unarmed" },
];

/**
 * How you get from one fort to the next.
 *
 * The forts are far apart now, so travel is its own decision: run on foot, ride
 * the horse, or be carried in a palkhi. The palkhi also takes an order — pick a
 * fort and it walks you there while you rest.
 */
export function TravelBar({ stats }: TravelBarProps) {
  const active = String(stats?.travelMode ?? "run");
  const waypoint = String(stats?.waypoint ?? "");
  const dist = Number(stats?.waypointDist ?? 0);

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        transform: "translateX(-50%)",
        bottom: "calc(env(safe-area-inset-bottom, 0px) + clamp(62px, 11cqh, 104px))",
        zIndex: 9,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "clamp(4px, 0.6cqh, 8px)",
        pointerEvents: "none",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: "clamp(4px, 0.6cqw, 8px)",
          padding: "clamp(3px, 0.5cqh, 5px)",
          borderRadius: 999,
          background: "rgba(12,12,14,0.72)",
          border: "1px solid rgba(232,220,192,0.22)",
          backdropFilter: "blur(6px)",
          pointerEvents: "auto",
        }}
      >
        {MODES.map((mode) => {
          const on = active === mode.id;
          return (
            <button
              key={mode.id}
              title={mode.hint}
              onClick={() => EventBus.emit("travel-mode", mode.id)}
              style={{
                minHeight: 40,
                padding: "0 clamp(9px, 1.4cqw, 15px)",
                borderRadius: 999,
                border: on ? "1px solid #f2c46b" : "1px solid transparent",
                background: on ? "linear-gradient(180deg,#f2c46b,#c68a25)" : "transparent",
                color: on ? "#1b1208" : "#e6dcc6",
                fontWeight: 800,
                fontSize: "clamp(9px, 1.5cqh, 12px)",
                letterSpacing: "0.06em",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <span aria-hidden>{mode.glyph}</span>
              {mode.label}
            </button>
          );
        })}
      </div>

      <button
        onClick={() => EventBus.emit("travel-waypoint")}
        style={{
          pointerEvents: "auto",
          minHeight: 40,
          padding: "0 clamp(11px, 1.8cqw, 18px)",
          borderRadius: 999,
          border: "1px solid rgba(143,208,255,0.45)",
          background: "rgba(12,12,14,0.72)",
          color: "#cfe6ff",
          fontWeight: 700,
          fontSize: "clamp(9px, 1.5cqh, 12px)",
          letterSpacing: "0.05em",
          cursor: "pointer",
          backdropFilter: "blur(6px)",
        }}
        title="Choose the next fort and let the palkhi carry you there"
      >
        ⛩ {waypoint ? `${waypoint} · ${dist} kos` : "TRAVEL TO NEXT FORT"}
      </button>
    </div>
  );
}
