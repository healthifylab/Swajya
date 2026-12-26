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
