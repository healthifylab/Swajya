import { useEffect, useState } from "react";
import { EventBus } from "../../game/EventBus";
import type { DarshanData } from "../../game/EventBus";

/** The idol inside the sanctum, per deity. */
const ART: Record<string, string> = {
  mahadev: "images/deity-mahadev.png",
  devi: "images/deity-devi.png",
  ganesh: "images/deity-ganesh.png",
  vitthal: "images/deity-vitthal.png",
};

/** Each shrine's stone, so the interior reads like the temple you walked into. */
const STONE: Record<string, { wall: string; arch: string; glow: string }> = {
  hemadpanthi: { wall: "#241f1a", arch: "#3a332b", glow: "#d8a24a" },
  marble: { wall: "#2b2b30", arch: "#d9d2c4", glow: "#f2e6c8" },
  gopuram: { wall: "#2a1d16", arch: "#8a5a2a", glow: "#e0a24a" },
  open: { wall: "#1c1f22", arch: "#4a4640", glow: "#bfc6cf" },
  cave: { wall: "#161314", arch: "#2f2a26", glow: "#e8b877" },
  painted: { wall: "#2a1a16", arch: "#a8563a", glow: "#f0c07a" },
};

/**
 * Darshan — the inside of the temple.
 *
 * Entering a shrine opens this view: the sanctum arch, the deity's idol lit by
 * brass lamps, the Marathi name of the temple and the blessing that was given.
 * The field is paused underneath and resumes on "step out".
 */
export function DarshanLayer() {
  const [data, setData] = useState<DarshanData | null>(null);

  useEffect(() => {
    const open = (payload: DarshanData) => setData(payload);
    EventBus.on("darshan-open", open);
    return () => EventBus.off("darshan-open", open);
  }, []);

  if (!data) return null;

  const stone = STONE[data.style] ?? STONE.hemadpanthi;
  const art = ART[data.art] ?? ART.devi;

  const stepOut = () => {
    setData(null);
    EventBus.emit("darshan-close");
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 60,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "clamp(6px, 1.4cqh, 16px)",
        padding: "clamp(10px, 2.5cqh, 26px)",
        background: `radial-gradient(circle at 50% 38%, ${stone.arch} 0%, ${stone.wall} 62%, #0b0c0e 100%)`,
        color: "#f3e8d2",
        fontFamily: "Inter, system-ui, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Pillars */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: `linear-gradient(90deg, ${stone.arch} 0%, transparent 14%, transparent 86%, ${stone.arch} 100%)`,
          opacity: 0.5,
        }}
      />

      <div
        style={{
          fontSize: "clamp(11px, 1.5cqh, 15px)",
          letterSpacing: "0.22em",
          textTransform: "uppercase",
          color: stone.glow,
          opacity: 0.9,
        }}
      >
        Inside the sanctum
      </div>

      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "min(74%, 420px)",
          height: "46%",
          borderRadius: "50% 50% 12px 12px / 22% 22% 12px 12px",
          border: `3px solid ${stone.arch}`,
          background: `radial-gradient(circle at 50% 62%, ${stone.glow}33 0%, transparent 68%)`,
          boxShadow: `0 0 60px ${stone.glow}44`,
          overflow: "hidden",
        }}
      >
        <img
          src={art}
          alt={data.deity}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            objectFit: "contain",
            filter: "drop-shadow(0 8px 22px rgba(0,0,0,0.65))",
          }}
        />
      </div>

      <div style={{ textAlign: "center", lineHeight: 1.25 }}>
        <div style={{ fontSize: "clamp(20px, 3.4cqh, 34px)", fontWeight: 700, color: stone.glow }}>
          {data.marathi}
        </div>
        <div style={{ fontSize: "clamp(12px, 1.7cqh, 17px)", opacity: 0.92 }}>{data.name}</div>
        <div style={{ fontSize: "clamp(11px, 1.5cqh, 15px)", opacity: 0.7, marginTop: 2 }}>
          {data.deity}
        </div>
      </div>

      <div
        style={{
          maxWidth: "min(92%, 620px)",
          textAlign: "center",
          fontSize: "clamp(11px, 1.6cqh, 15px)",
          opacity: 0.85,
        }}
      >
        {data.darshan}
      </div>

      <div
        style={{
          maxWidth: "min(92%, 620px)",
          textAlign: "center",
          fontSize: "clamp(12px, 1.7cqh, 16px)",
          color: "#f2c46b",
        }}
      >
        ✦ {data.blessingText}
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "clamp(8px, 1.6cqh, 16px)",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        <div style={{ fontSize: "clamp(10px, 1.4cqh, 13px)", opacity: 0.65 }}>
          Darshan {data.visited}/{data.total}
        </div>
        <button
          onClick={stepOut}
          style={{
            padding: "clamp(9px, 1.6cqh, 14px) clamp(18px, 3cqw, 34px)",
            minHeight: 44,
            borderRadius: 999,
            border: `2px solid ${stone.glow}`,
            background: `linear-gradient(180deg, ${stone.glow}, #b8761f)`,
            color: "#1b1208",
            fontWeight: 800,
            fontSize: "clamp(12px, 1.7cqh, 16px)",
            letterSpacing: "0.04em",
            cursor: "pointer",
          }}
        >
          Namaskar — step out
        </button>
      </div>
    </div>
  );
}
