import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { GameStats } from "../../game/EventBus";

interface HUDProps {
  score: number;
  stats?: GameStats;
  onPause: () => void;
  onFlare: () => void;
  onAmbush: () => void;
  /** Opens the full journey map. Hidden when not supplied. */
  onOpenMap?: () => void;
}

const FONT = "Inter, system-ui, -apple-system, sans-serif";
const IVORY = "#EDE3D0";
const SAFFRON = "#C65A1A";
const AMBER = "#D8A24A";

const num = (value: unknown, fallback = 0): number => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;

const clampPct = (value: number): number => Math.max(0, Math.min(100, value));

const pillSx = {
  display: "flex",
  alignItems: "baseline",
  gap: "0.4cqw",
  padding: "0.6cqh 0.9cqw",
  borderRadius: "1.6cqw",
  background: "rgba(12,14,18,0.62)",
  border: "1px solid rgba(198,90,26,0.32)",
} as const;

const pillLabelSx = {
  fontSize: "0.75cqw",
  letterSpacing: "0.16em",
  fontWeight: 800,
  color: "rgba(237,227,208,0.55)",
} as const;

const pillValueSx = {
  fontSize: "1.1cqw",
  fontWeight: 800,
  color: IVORY,
  lineHeight: 1.1,
  whiteSpace: "nowrap",
} as const;

function Meter({ value, color, height }: { value: number; color: string; height: string }) {
  return (
    <Box
      sx={{
        flex: 1,
        height,
        borderRadius: height,
        background: "rgba(0,0,0,0.55)",
        border: "1px solid rgba(237,227,208,0.16)",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          width: `${clampPct(value)}%`,
          height: "100%",
          borderRadius: height,
          background: color,
          transition: "width 110ms linear",
        }}
      />
    </Box>
  );
}

function BarRow({
  label,
  value,
  color,
  height = "0.65cqh",
}: {
  label: string;
  value: number;
  color: string;
  height?: string;
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: "0.8cqw" }}>
      <Typography
        sx={{
          width: "3.2cqw",
          fontSize: "0.78cqw",
          fontWeight: 800,
          letterSpacing: "0.1em",
          color: "rgba(237,227,208,0.5)",
        }}
      >
        {label}
      </Typography>
      <Meter value={value} color={color} height={height} />
    </Box>
  );
}

function RoundButton({
  label,
  onClick,
  ariaLabel,
  accent = "rgba(198,90,26,0.4)",
  children,
}: {
  label?: string;
  onClick: () => void;
  ariaLabel: string;
  accent?: string;
  children: ReactNode;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      sx={{
        pointerEvents: "auto",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.2cqh",
        minWidth: 44,
        minHeight: 44,
        padding: label ? "0.8cqh 1.1cqw" : 0,
        width: label ? "auto" : "min(5.2cqw, 9.5cqh)",
        height: label ? "auto" : "min(5.2cqw, 9.5cqh)",
        borderRadius: label ? "1.4cqw" : "50%",
        fontFamily: FONT,
        background: "rgba(12,14,18,0.6)",
        border: `1px solid ${accent}`,
        WebkitTapHighlightColor: "transparent",
      }}
    >
      {children}
      {label && (
        <Box
          component="span"
          sx={{
            fontSize: "0.78cqw",
            fontWeight: 900,
            letterSpacing: "0.12em",
            color: IVORY,
            lineHeight: 1,
          }}
        >
          {label}
        </Box>
      )}
    </Box>
  );
}


/** Main in-field HUD. Values come only from the Phaser scene's game-stats event. */
export function HUD({
  score,
  stats = {},
  onPause,
  onFlare,
  onAmbush,
  onOpenMap,
}: HUDProps) {
  const vitality = clampPct(num(stats.vitality));
  const posture = clampPct(num(stats.posture));
  const gate = clampPct(num(stats.gate));
  const bossActive = num(stats.bossActive) > 0;
  const campaignPct = clampPct(num(stats.campaignPct));
  const cooldown = (key: string) => Math.max(0, num(stats[key]));

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 4,
        pointerEvents: "none",
        color: IVORY,
        fontFamily: FONT,
        p: "1.4cqh 1.5cqw",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "0.55cqh", minWidth: "24cqw", maxWidth: "44cqw" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: "0.8cqw", flexWrap: "wrap" }}>
            <Typography sx={{ fontSize: "1.05cqw", fontWeight: 900, letterSpacing: "0.16em", color: "#FFD08A" }}>
              SWARAJYA
            </Typography>
            <Typography sx={{ fontSize: "0.78cqw", fontWeight: 800, color: "rgba(237,227,208,0.72)" }}>
              {str(stats.district, "Deccan Plateau")}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: "0.5cqw", flexWrap: "wrap" }}>
            <Box sx={pillSx}><Typography sx={pillLabelSx}>SCORE</Typography><Typography sx={pillValueSx}>{score.toLocaleString()}</Typography></Box>
            <Box sx={pillSx}><Typography sx={pillLabelSx}>MOHARS</Typography><Typography sx={{ ...pillValueSx, color: "#FFD08A" }}>{num(stats.mohars)}</Typography></Box>
            <Box sx={pillSx}><Typography sx={pillLabelSx}>COMBO</Typography><Typography sx={pillValueSx}>{num(stats.combo)}×</Typography></Box>
          </Box>
          <Box sx={{ background: "rgba(8,9,11,0.68)", border: "1px solid rgba(237,227,208,0.16)", borderRadius: "1cqw", px: "0.9cqw", py: "0.55cqh" }}>
            <Typography sx={{ fontSize: "0.72cqw", fontWeight: 900, color: "#D8A24A", letterSpacing: "0.12em" }}>
              {str(stats.eraName, "THE DECCAN")}{stats.eraYears ? ` · ${str(stats.eraYears)}` : ""}
            </Typography>
            <Typography sx={{ fontSize: "0.9cqw", fontWeight: 800, lineHeight: 1.25 }}>
              {str(stats.missionTitle, "The journey begins")}
            </Typography>
            <Typography sx={{ fontSize: "0.72cqw", color: "rgba(237,227,208,0.68)", lineHeight: 1.3 }}>
              {str(stats.objective, "Explore the fort and prepare for the campaign.")}
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: "0.6cqw", mt: "0.45cqh" }}>
              <Meter value={campaignPct} color={SAFFRON} height="0.55cqh" />
              <Typography sx={{ fontSize: "0.68cqw", minWidth: "3.5cqw", color: "#FFD08A" }}>{Math.round(campaignPct)}%</Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: "flex", alignItems: "flex-start", gap: "0.55cqw", pointerEvents: "auto" }}>
          {onOpenMap && <RoundButton onClick={onOpenMap} ariaLabel="Open journey map" accent="rgba(216,162,74,0.55)"><span style={{ fontSize: "1.45cqw" }}>🗺</span><span style={{ color: IVORY, fontSize: "0.62cqw", fontWeight: 900 }}>MAP</span></RoundButton>}
          <RoundButton onClick={onPause} ariaLabel="Pause game"><span style={{ fontSize: "1.4cqw", color: IVORY }}>Ⅱ</span><span style={{ color: IVORY, fontSize: "0.62cqw", fontWeight: 900 }}>PAUSE</span></RoundButton>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 2 }}>
        <Box sx={{ width: "min(24cqw, 360px)", display: "flex", flexDirection: "column", gap: "0.55cqh", background: "rgba(8,9,11,0.62)", border: "1px solid rgba(237,227,208,0.14)", borderRadius: "1.2cqw", p: "0.8cqh 1cqw" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between" }}><Typography sx={pillLabelSx}>VITALITY</Typography><Typography sx={{ ...pillValueSx, fontSize: "0.85cqw" }}>{num(stats.vitality)}/{num(stats.maxVitality, 100)}</Typography></Box>
          <Meter value={vitality} color="#D85A43" height="0.8cqh" />
          <Box sx={{ display: "flex", justifyContent: "space-between" }}><Typography sx={pillLabelSx}>POSTURE</Typography><Typography sx={{ ...pillValueSx, fontSize: "0.85cqw" }}>{num(stats.posture)}/{num(stats.maxPosture, 100)}</Typography></Box>
          <Meter value={posture} color="#D8A24A" height="0.8cqh" />
          <Box sx={{ display: "flex", justifyContent: "space-between" }}><Typography sx={pillLabelSx}>FORT GATE</Typography><Typography sx={{ ...pillValueSx, fontSize: "0.85cqw" }}>{num(stats.gate)}%</Typography></Box>
          <Meter value={gate} color="#75A879" height="0.65cqh" />
        </Box>

        <Box sx={{ display: "flex", alignItems: "flex-end", gap: "0.65cqw", pointerEvents: "auto" }}>
          <RoundButton onClick={onFlare} ariaLabel="Use saffron flare" accent="rgba(216,162,74,0.65)"><span style={{ fontSize: "1.35cqw" }}>🚩</span><span style={{ color: IVORY, fontSize: "0.62cqw", fontWeight: 900 }}>{cooldown("flareCd") > 0 ? `${cooldown("flareCd").toFixed(0)}s` : "FLARE"}</span></RoundButton>
          <RoundButton onClick={onAmbush} ariaLabel="Call Mavala ambush"><span style={{ fontSize: "1.35cqw" }}>⚔</span><span style={{ color: IVORY, fontSize: "0.62cqw", fontWeight: 900 }}>{cooldown("ambushCd") > 0 ? `${cooldown("ambushCd").toFixed(0)}s` : "AMBUSH"}</span></RoundButton>
          <Box sx={{ ...pillSx, display: "flex", flexDirection: "column", gap: "0.2cqh", minWidth: "8cqw" }}>
            <Typography sx={pillLabelSx}>TRAVEL</Typography>
            <Typography sx={{ ...pillValueSx, fontSize: "0.9cqw" }}>{str(stats.travelLabel, "RUN")}</Typography>
            {stats.waypoint ? <Typography sx={{ fontSize: "0.68cqw", color: "#FFD08A" }}>{str(stats.waypoint)} · {num(stats.waypointDist)} km</Typography> : null}
          </Box>
        </Box>
      </Box>

      {bossActive && (
        <Box sx={{ position: "absolute", left: "30%", right: "30%", top: "2cqh", mt: "10cqh", background: "rgba(8,9,11,0.86)", border: "1px solid rgba(216,162,74,0.45)", borderRadius: "1cqw", p: "0.8cqh 1cqw" }}>
          <Typography sx={{ textAlign: "center", fontSize: "0.9cqw", fontWeight: 900, color: "#FFD08A" }}>{str(stats.bossName)} · {str(stats.bossTitle)}</Typography>
          <Meter value={num(stats.bossMaxHp) > 0 ? (num(stats.bossHp) / num(stats.bossMaxHp)) * 100 : 0} color="#B84338" height="0.8cqh" />
        </Box>
      )}
    </Box>
  );
}
