import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { EventBus } from "../../game/EventBus";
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

/* Landscape sizing rule: type and horizontal rhythm in cqw (the wide axis),
   vertical offsets in cqh. 1cqw ≈ 12.8px and 1cqh ≈ 7.2px at 1280×720. */

const num = (value: number | string | undefined, fallback = 0) =>
  typeof value === "number" ? value : fallback;

const str = (value: number | string | undefined, fallback = "") =>
  typeof value === "string" ? value : fallback;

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

function Meter({
  value,
  color,
  height,
}: {
  value: number;
  color: string;
  height: string;
}) {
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
          width: `${Math.max(0, Math.min(100, value))}%`,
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
  height,
}: {
  label: string;
  value: number;
  color: string;
  height: string;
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

function AbilityButton({
  label,
  cooldown,
  onPress,
  accent = SAFFRON,
}: {
  label: string;
  cooldown: number;
  onPress: () => void;
  accent?: string;
}) {
  const ready = cooldown <= 0.05;

  return (
    <Box
      component="button"
      type="button"
      onClick={onPress}
      aria-label={label}
      sx={{
        pointerEvents: "auto",
        cursor: "pointer",
        width: "min(9cqw, 16cqh)",
        height: "min(9cqw, 16cqh)",
        borderRadius: "50%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.2cqh",
        p: 0,
        fontFamily: FONT,
        background: ready
          ? `radial-gradient(circle at 50% 28%, ${accent}, rgba(46,20,6,0.94))`
          : "rgba(14,16,20,0.74)",
        border: `2px solid ${
          ready ? "rgba(240,200,140,0.9)" : "rgba(237,227,208,0.18)"
        }`,
        boxShadow: ready ? "0 0 16px rgba(198,90,26,0.5)" : "none",
        transition: "background 140ms ease, box-shadow 140ms ease",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <Box
        component="span"
        sx={{
          fontSize: "0.8cqw",
          fontWeight: 900,
          letterSpacing: "0.05em",
          lineHeight: 1,
          color: ready ? "#FFF3E0" : "rgba(237,227,208,0.55)",
        }}
      >
        {label}
      </Box>
      <Box
        component="span"
        sx={{
          fontSize: "0.82cqw",
          fontWeight: 800,
          lineHeight: 1,
          color: ready ? "#FFE0B2" : "#98A2AE",
        }}
      >
        {ready ? "READY" : `${Math.ceil(cooldown)}s`}
      </Box>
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
  children: React.ReactNode;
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

function BuyChip({
  label,
  cost,
  disabled,
  onPress,
}: {
  label: string;
  cost: number;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onPress}
      disabled={disabled}
      sx={{
        pointerEvents: "auto",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.42 : 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.15cqh",
        padding: "0.9cqh 1.4cqw",
        borderRadius: "1.4cqw",
        fontFamily: FONT,
        background: "rgba(20,16,12,0.86)",
        border: `1px solid rgba(216,162,74,0.5)`,
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <Box
        component="span"
        sx={{
          fontSize: "0.85cqw",
          fontWeight: 800,
          letterSpacing: "0.06em",
          color: IVORY,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </Box>
      <Box
        component="span"
        sx={{
          fontSize: "0.78cqw",
          fontWeight: 800,
          color: AMBER,
          whiteSpace: "nowrap",
        }}
      >
        {cost} mohar
      </Box>
    </Box>
  );
}

export function HUD({ score, stats, onPause, onFlare, onAmbush, onOpenMap }: HUDProps) {
  const gate = num(stats?.gate, 100);
  const combo = num(stats?.combo);
  const vitality = num(stats?.vitality, 100);
  const maxVitality = num(stats?.maxVitality, 100);
  const posture = num(stats?.posture, 100);
  const maxPosture = num(stats?.maxPosture, 100);
  const flareCd = num(stats?.flareCd);
  const ambushCd = num(stats?.ambushCd);
  const mohars = num(stats?.mohars);
  const mounted = num(stats?.mounted) === 1;
  const hasHorse = num(stats?.hasHorse) === 1;
  const siege = num(stats?.siege) === 1;
  const victory = num(stats?.victory) === 1;
  const bossActive = num(stats?.bossActive) === 1;
  const district = str(stats?.district, "Rajgad");
  const objective = str(stats?.objective);
  const objectiveDist = num(stats?.objectiveDist);
  const prompt = str(stats?.prompt);
  const promptKind = str(stats?.promptKind);
  const bossName = str(stats?.bossName);
  const bossTitle = str(stats?.bossTitle);

  // ── Campaign (era → mission) — fed by the scene's mission engine ──
  const eraName = str(stats?.eraName);
  const eraYears = str(stats?.eraYears);
  const eraIndex = num(stats?.eraIndex, 1);
  const missionTitle = str(stats?.missionTitle);
  const missionType = str(stats?.missionType);
  const missionStep = num(stats?.missionStep, 1);
  const missionCount = num(stats?.missionCount, 1);
  const eraStep = num(stats?.eraStep, 1);
  const eraMissions = num(stats?.eraMissions, 1);
  const campaignPct = num(stats?.campaignPct);
  const questNow = num(stats?.questNow);
  const questGoal = num(stats?.questGoal);

  const vitPct = maxVitality > 0 ? (vitality / maxVitality) * 100 : 0;
  const postPct = maxPosture > 0 ? (posture / maxPosture) * 100 : 0;
  const bossHpPct =
    num(stats?.bossMaxHp) > 0
      ? (num(stats?.bossHp) / num(stats?.bossMaxHp)) * 100
      : 0;
  const bossPostPct =
    num(stats?.bossMaxPosture) > 0
      ? (num(stats?.bossPosture) / num(stats?.bossMaxPosture)) * 100
      : 0;

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 5,
        fontFamily: FONT,
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      {/* ── Top-left: era + mission card + campaign progress ── */}
      <Box
        sx={{
          position: "absolute",
          top: "1.8cqh",
          left: "1.8cqw",
          width: "31cqw",
          padding: "1.1cqh 1.4cqw",
          borderRadius: "1.4cqw",
          background: "rgba(10,11,14,0.62)",
          border: "1px solid rgba(198,90,26,0.28)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "baseline", gap: "0.7cqw" }}>
          <Typography
            sx={{
              fontSize: "0.82cqw",
              fontWeight: 900,
              letterSpacing: "0.2em",
              color: SAFFRON,
              whiteSpace: "nowrap",
            }}
          >
            ERA {eraIndex} · {eraName || "SWARAJYA"}
          </Typography>
          <Typography
            sx={{
              fontSize: "0.72cqw",
              fontWeight: 700,
              color: "rgba(237,227,208,0.42)",
              whiteSpace: "nowrap",
            }}
          >
            {eraYears}
          </Typography>
        </Box>

        <Box
          sx={{
            marginTop: "0.5cqh",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "0.8cqw",
          }}
        >
          <Typography
            sx={{
              fontSize: "1.35cqw",
              fontWeight: 900,
              color: IVORY,
              lineHeight: 1.15,
              textShadow: "0 2px 12px rgba(0,0,0,0.7)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {missionTitle || objective || "The Deccan awaits"}
          </Typography>
          <Typography
            sx={{
              fontSize: "0.8cqw",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "rgba(237,227,208,0.55)",
              whiteSpace: "nowrap",
            }}
          >
            {objectiveDist > 0 ? `${objectiveDist} m · ` : ""}
            {missionStep}/{missionCount}
          </Typography>
        </Box>

        {objective && !victory && (
          <Typography
            sx={{
              marginTop: "0.35cqh",
              fontSize: "0.92cqw",
              fontWeight: 600,
              color: "rgba(237,227,208,0.72)",
              lineHeight: 1.3,
            }}
          >
            {objective}
          </Typography>
        )}

        {questGoal > 0 && !victory && (
          <Typography
            sx={{
              marginTop: "0.3cqh",
              fontSize: "0.85cqw",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: AMBER,
            }}
          >
            {missionType === "skirmish" ? "FOES FELLED" : "PROGRESS"} {questNow}/{questGoal}
          </Typography>
        )}

        {/* Campaign progress */}
        <Box sx={{ marginTop: "0.7cqh", display: "flex", alignItems: "center", gap: "0.8cqw" }}>
          <Box
            sx={{
              flex: 1,
              height: "0.7cqh",
              borderRadius: "0.7cqh",
              background: "rgba(0,0,0,0.6)",
              border: "1px solid rgba(237,227,208,0.12)",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${Math.max(0, Math.min(100, campaignPct))}%`,
                height: "100%",
                background: "linear-gradient(90deg,#8A2F2F,#C65A1A,#D8A24A)",
                transition: "width 280ms ease",
              }}
            />
          </Box>
          <Typography
            sx={{
              fontSize: "0.72cqw",
              fontWeight: 800,
              letterSpacing: "0.1em",
              color: "rgba(237,227,208,0.5)",
              whiteSpace: "nowrap",
            }}
          >
            ERA {eraStep}/{eraMissions}
          </Typography>
        </Box>

        {victory && (
          <Box
            sx={{
              marginTop: "0.7cqh",
              padding: "0.6cqh 1cqw",
              borderRadius: "1.2cqw",
              background: "rgba(198,90,26,0.9)",
              display: "inline-flex",
            }}
          >
            <Typography sx={{ fontSize: "0.9cqw", fontWeight: 900, color: "#FFF3E0" }}>
              HINDAVI SWARAJYA ENDURES
            </Typography>
          </Box>
        )}
      </Box>

      {/* ── Top-right: score, mohars, district, map + pause ── */}
      <Box
        sx={{
          position: "absolute",
          top: "1.8cqh",
          right: "1.8cqw",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: "0.6cqh",
          maxWidth: "30cqw",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "0.7cqw" }}>
          {onOpenMap && (
            <RoundButton label="MAP" onClick={onOpenMap} ariaLabel="Open the journey map">
              <Box component="span" sx={{ fontSize: "1.1cqw", lineHeight: 1, color: AMBER }}>
                ❖
              </Box>
            </RoundButton>
          )}
          <RoundButton onClick={onPause} ariaLabel="Pause">
            <Box sx={{ display: "flex", gap: "0.25cqw" }}>
              <Box
                sx={{
                  width: "0.24cqw",
                  height: "1.9cqh",
                  background: "rgba(237,227,208,0.85)",
                  borderRadius: "0.2cqw",
                }}
              />
              <Box
                sx={{
                  width: "0.24cqw",
                  height: "1.9cqh",
                  background: "rgba(237,227,208,0.85)",
                  borderRadius: "0.2cqw",
                }}
              />
            </Box>
          </RoundButton>
        </Box>

        <Typography
          sx={{
            fontSize: "2.6cqw",
            fontWeight: 900,
            color: IVORY,
            lineHeight: 1,
            textShadow: "0 2px 10px rgba(0,0,0,0.6)",
          }}
        >
          {score.toLocaleString()}
        </Typography>

        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "0.6cqw" }}>
          <Box sx={pillSx}>
            <Typography sx={pillValueSx}>{district}</Typography>
          </Box>
          <Box sx={pillSx}>
            <Typography sx={{ ...pillLabelSx, color: AMBER }}>◈</Typography>
            <Typography sx={pillValueSx}>{mohars}</Typography>
          </Box>
          {combo > 1 && (
            <Box
              sx={{
                ...pillSx,
                border: "1px solid rgba(240,200,140,0.6)",
                background: "rgba(198,90,26,0.4)",
              }}
            >
              <Typography sx={pillLabelSx}>COMBO</Typography>
              <Typography sx={pillValueSx}>{combo}x</Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* ── Top-centre: boss banner ── */}
      {bossActive && (
        <Box
          sx={{
            position: "absolute",
            top: "1.8cqh",
            left: "50%",
            transform: "translateX(-50%)",
            width: "34cqw",
            padding: "0.9cqh 1.2cqw",
            borderRadius: "1.4cqw",
            background: "rgba(10,8,10,0.78)",
            border: "1px solid rgba(214,69,47,0.45)",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              gap: "0.8cqw",
            }}
          >
            <Typography
              sx={{
                fontSize: "1.05cqw",
                fontWeight: 900,
                color: "#F2C46B",
                letterSpacing: "0.08em",
                whiteSpace: "nowrap",
              }}
            >
              {bossName}
            </Typography>
            <Typography
              sx={{
                fontSize: "0.72cqw",
                fontWeight: 700,
                color: "rgba(237,227,208,0.55)",
                textAlign: "right",
                lineHeight: 1.15,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {bossTitle}
            </Typography>
          </Box>
          <Box
            sx={{
              marginTop: "0.5cqh",
              height: "0.8cqh",
              borderRadius: "0.8cqh",
              background: "rgba(0,0,0,0.6)",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${Math.max(0, Math.min(100, bossHpPct))}%`,
                height: "100%",
                background: "linear-gradient(90deg,#D6452F,#F2C46B)",
                transition: "width 140ms linear",
              }}
            />
          </Box>
          <Box
            sx={{
              marginTop: "0.35cqh",
              display: "flex",
              alignItems: "center",
              gap: "0.7cqw",
            }}
          >
            <Typography
              sx={{
                fontSize: "0.65cqw",
                fontWeight: 800,
                letterSpacing: "0.12em",
                color: "rgba(237,227,208,0.45)",
                whiteSpace: "nowrap",
              }}
            >
              POSTURE
            </Typography>
            <Box
              sx={{
                flex: 1,
                height: "0.45cqh",
                borderRadius: "0.45cqh",
                background: "rgba(0,0,0,0.6)",
                overflow: "hidden",
              }}
            >
              <Box
                sx={{
                  width: `${Math.max(0, Math.min(100, bossPostPct))}%`,
                  height: "100%",
                  background: "linear-gradient(90deg,#8FA8C8,#E6D9BE)",
                  transition: "width 140ms linear",
                }}
              />
            </Box>
          </Box>
        </Box>
      )}

      {/* ── Bottom-centre: vitals (clear of the joystick and ability buttons) ── */}
      <Box
        sx={{
          position: "absolute",
          bottom: "2.4cqh",
          left: "50%",
          transform: "translateX(-50%)",
          width: "24cqw",
          display: "flex",
          flexDirection: "column",
          gap: "0.4cqh",
          padding: "0.8cqh 1cqw",
          borderRadius: "1.4cqw",
          background: "rgba(10,11,14,0.55)",
          border: "1px solid rgba(237,227,208,0.12)",
        }}
      >
        <BarRow
          label="VIT"
          value={vitPct}
          color={vitPct <= 30 ? "#D6452F" : SAFFRON}
          height="0.85cqh"
        />
        <BarRow label="POST" value={postPct} color="#E6D9BE" height="0.6cqh" />
        {siege && (
          <BarRow
            label="GATE"
            value={gate}
            color={gate <= 30 ? "#D6452F" : "#
