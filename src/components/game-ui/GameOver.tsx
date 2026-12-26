import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { JabaliBranding } from "./JabaliBranding";

interface GameOverProps {
  score: number;
  onRestart: () => void;
}

const FONT = "Inter, system-ui, -apple-system, sans-serif";

export function GameOver({ score, onRestart }: GameOverProps) {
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
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        background:
          "radial-gradient(circle at 50% 40%, rgba(60,20,8,0.85) 0%, rgba(8,9,11,0.94) 70%)",
        fontFamily: FONT,
        padding: "0 8cqw",
        textAlign: "center",
      }}
    >
      <Box
        sx={{
          fontSize: "1.1cqw",
          letterSpacing: "0.35em",
          fontWeight: 700,
          color: "rgba(198,90,26,0.9)",
          mb: "0.8cqh",
        }}
      >
        स्वराज्य
      </Box>

      <Typography
        sx={{
          fontSize: "4.2cqw",
          fontWeight: 800,
          textTransform: "uppercase",
          color: "#EDE3D0",
          letterSpacing: "0.04em",
          lineHeight: 1.05,
          textShadow: "0 4px 24px rgba(198,90,26,0.45)",
        }}
      >
        The Gate Has Fallen
      </Typography>

      <Box
        sx={{
          mt: "1.4cqh",
          fontSize: "1.15cqw",
          color: "rgba(237,227,208,0.55)",
          maxWidth: "46cqw",
          lineHeight: 1.45,
        }}
      >
        The Bhagwa comes down from the bastion. Gather the Mavalas and climb again —
        the journey of the Marathas does not end here.
      </Box>

      <Box
        sx={{
          mt: "1.8cqh",
          px: "3cqw",
          py: "1.2cqh",
          borderRadius: "2.4cqw",
          border: "1px solid rgba(198,90,26,0.45)",
          background: "rgba(198,90,26,0.12)",
        }}
      >
        <Box sx={{ fontSize: "0.95cqw", letterSpacing: "0.25em", color: "rgba(237,227,208,0.6)" }}>
          SCORE
        </Box>
        <Box sx={{ fontSize: "3.2cqw", fontWeight: 800, color: "#FFD08A", lineHeight: 1.1 }}>
          {score}
        </Box>
      </Box>

      <Box
        component="button"
        onClick={onRestart}
        sx={{
          mt: "2.4cqh",
          px: "3.4cqw",
          py: "1.9cqh",
          borderRadius: "3cqw",
          fontSize: "1.5cqw",
          fontWeight: 800,
          fontFamily: "inherit",
          letterSpacing: "0.06em",
          textTransform: "none",
          color: "#14100a",
          background: "linear-gradient(180deg, #E8913F 0%, #C65A1A 100%)",
          border: "none",
          cursor: "pointer",
          minHeight: 44,
          boxShadow: "0 10px 26px rgba(198,90,26,0.35)",
          transition: "all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)",
          "&:hover": { transform: "scale(1.02) translateY(-2px)" },
          "&:active": { transform: "scale(0.98)" },
        }}
      >
        Climb Again
      </Box>

      <Box sx={{ position: "absolute", bottom: "2cqh" }}>
        <JabaliBranding />
      </Box>
    </Box>
  );
}
