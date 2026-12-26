import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { JabaliBranding } from "./JabaliBranding";
import { HelpScreen } from "./HelpScreen";

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
}

const FONT = "Inter, system-ui, -apple-system, sans-serif";

/* Landscape sizing — type in cqw (wide axis), vertical rhythm in cqh. */

const primaryBtn = {
  px: "2.8cqw",
  py: "1.9cqh",
  borderRadius: "3cqw",
  fontSize: "1.5cqw",
  fontWeight: 800,
  fontFamily: FONT,
  letterSpacing: "0.06em",
  textTransform: "none",
  color: "#14100a",
  background: "linear-gradient(180deg, #E8913F 0%, #C65A1A 100%)",
  border: "none",
  cursor: "pointer",
  minWidth: "min(19cqw, 34cqh)",
  minHeight: 44,
  boxShadow: "0 10px 26px rgba(198,90,26,0.3)",
  transition: "all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)",
  "&:hover": { transform: "scale(1.02) translateY(-2px)" },
  "&:active": { transform: "scale(0.98)" },
};

const secondaryBtn = {
  ...primaryBtn,
  color: "#EDE3D0",
  background: "rgba(237,227,208,0.07)",
  border: "1px solid rgba(237,227,208,0.25)",
  boxShadow: "none",
  "&:hover": { background: "rgba(237,227,208,0.16)", transform: "scale(1.02) translateY(-2px)" },
};

export function PauseMenu({ onResume, onRestart }: PauseMenuProps) {
  const [showHelp, setShowHelp] = useState(false);

  if (showHelp) {
    return <HelpScreen onBack={() => setShowHelp(false)} />;
  }

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 10,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1.6cqh",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        background:
          "radial-gradient(circle at 50% 45%, rgba(48,22,10,0.82) 0%, rgba(8,9,11,0.9) 75%)",
        fontFamily: FONT,
      }}
    >
      <Box
        sx={{
          fontSize: "1.1cqw",
          letterSpacing: "0.35em",
          fontWeight: 700,
          color: "rgba(198,90,26,0.9)",
        }}
      >
        विश्रांती
      </Box>

      <Typography
        sx={{
          fontSize: "3.6cqw",
          fontWeight: 800,
          color: "#EDE3D0",
          letterSpacing: "0.14em",
          mb: "1.4cqh",
          textTransform: "uppercase",
        }}
      >
        Paused
      </Typography>

      <Box sx={{ display: "flex", alignItems: "center", gap: "1.4cqw", flexWrap: "wrap", justifyContent: "center" }}>
        <Box component="button" onClick={onResume} sx={primaryBtn}>
          Resume
        </Box>
        <Box component="button" onClick={() => setShowHelp(true)} sx={secondaryBtn}>
          How to Play
        </Box>
        <Box component="button" onClick={onRestart} sx={secondaryBtn}>
          Restart
        </Box>
      </Box>

      <Box sx={{ position: "absolute", bottom: "2cqh" }}>
        <JabaliBranding />
      </Box>
    </Box>
  );
}
