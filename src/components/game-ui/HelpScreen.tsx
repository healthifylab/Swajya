import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { JabaliBranding } from "./JabaliBranding";
import { ERAS } from "../../game/campaign";

interface HelpScreenProps {
  onBack: () => void;
}

const FONT = "Inter, system-ui, -apple-system, sans-serif";

const CONTROLS: { input: string; action: string }[] = [
  { input: "Joystick / WASD", action: "Ride the Deccan — fort, peth, pass and temple" },
  { input: "SPACE · ⚔", action: "Talwar slash in a wide arc" },
  { input: "J · ⛰", action: "Roll a boulder (on foot only)" },
  { input: "MOUNT", action: "Saddle up for speed, trample and reach" },
  { input: "FLARE / AMBUSH", action: "Saffron flare decoy · Mavala ambush" },
  { input: "MAP ❖", action: "Open the full journey map and your progress" },
  { input: "CAM ◎", action: "Cycle North-up · West lean · East lean · Tactical wide" },
  { input: "PINCH", action: "Two fingers spread to zoom in and out, twist to lean the view" },
  { input: "📣 JAI", action: "Shout Har Har Mahadev · Chhatrapati Shivaji Maharaj ki Jai" },
  { input: "Approach", action: "Temples, stable and vendor react as you arrive" },
  { input: "🏃 RUN / 🐎 RIDE", action: "Cross the Deccan on foot, or mounted once a fort stable gives you a horse" },
  { input: "🛏 PALKHI", action: "Be carried: fastest travel, mends wounds, but you cannot fight on the road" },
  { input: "⛩ TRAVEL", action: "Name the next fort — the palkhi walks you there when you let go of the stick" },
  { input: "Enter a shrine", action: "Step inside the sanctum for darshan, then step back out to the field" },
];

const RULES: string[] = [
  "The forts stand far apart: Shivneri, Rajgad, Pratapgad, Sinhagad, Raigad, Vijaydurg and Panhala. Choose run, ride or palkhi for the road between them.",
  "Walk into a temple to stand before the deity — the field waits while you take darshan.",
  "Every mission is one step on the journey: arrive, raid, duel or hold the gate.",
  "Slash chips an enemy's POSTURE. A staggered enemy takes double damage.",
  "Your POSTURE drains with every swing — spend it like blood.",
  "Thirteen temples stand on the map: the fort's shrines, Tulja Bhavani, Khandoba of Jejuri, Vitthal of Pandharpur, Siddhivinayak, Shani Shingnapur, Grishneshwar, Trimbakeshwar, Ambabai and Ekvira. Each blesses you once.",
  "Every temple also keeps the day's festival — Gudi Padwa, Ganpati, Navratri, Dasara, Diwali, Holi, Makar Sankrant and Ashadhi Ekadashi. Walk in and the celebration begins.",
  "Mohars buy healing, posture training and a Mavala companion in the Bajarpeth.",
  "Break a siege column before it reaches the Mahadarwaza — at zero gate, the fort falls.",
];

const CAST: { src: string; name: string; note: string }[] = [
  { src: "images/generated-1798301387779.png", name: "Shivaji", note: "Maharaj" },
  { src: "images/generated-1798301455827.png", name: "Sepoy", note: "Line" },
  { src: "images/generated-1798301513335.png", name: "Sowar", note: "Swift" },
  { src: "images/generated-1798301513337.png", name: "Havildar", note: "Heavy" },
];

function KeyCap({ children }: { children: string }) {
  return (
    <Box
      sx={{
        background: "rgba(237,227,208,0.12)",
        border: "1px solid rgba(237,227,208,0.24)",
        borderRadius: "1.2cqw",
        padding: "0.5cqh 1cqw",
        minWidth: "min(13cqw, 24cqh)",
        textAlign: "center",
        flexShrink: 0,
      }}
    >
      <Typography
        sx={{
          fontWeight: 800,
          fontSize: "0.9cqw",
          color: "#EDE3D0",
          letterSpacing: "0.05em",
        }}
      >
        {children}
      </Typography>
    </Box>
  );
}

export function HelpScreen({ onBack }: HelpScreenProps) {
  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 20,
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        background:
          "radial-gradient(circle at 50% 30%, rgba(48,22,10,0.9) 0%, rgba(8,9,11,0.95) 75%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        fontFamily: FONT,
        padding: "2cqh 3.4cqw 1.2cqh",
        color: "#EDE3D0",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1.4cqw",
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "baseline", gap: "1.2cqw" }}>
          <Box
            sx={{
              fontSize: "0.95cqw",
              letterSpacing: "0.35em",
              color: "rgba(198,90,26,0.9)",
              fontWeight: 700,
            }}
          >
            स्वराज्य
          </Box>
          <Typography
            sx={{
              fontSize: "2.3cqw",
              fontWeight: 800,
              color: "#EDE3D0",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              lineHeight: 1,
            }}
          >
            How to Play
          </Typography>
        </Box>
        <Box
          component="button"
          onClick={onBack}
          sx={{
            background: "rgba(237,227,208,0.07)",
            border: "1px solid rgba(237,227,208,0.3)",
            borderRadius: "2.4cqw",
            padding: "1cqh 2.6cqw",
            color: "#EDE3D0",
            fontSize: "1.2cqw",
            fontWeight: 800,
            fontFamily: "inherit",
            letterSpacing: "0.08em",
            cursor: "pointer",
            minHeight: 44,
            transition: "all 0.2s ease",
            "&:hover": { background: "rgba(237,227,208,0.16)" },
            "&:active": { transform: "scale(0.98)" },
          }}
        >
          Back
        </Box>
      </Box>

      {/* Two columns — controls left, world & rules right */}
      <Box
        sx={{
          width: "100%",
          flex: 1,
          minHeight: 0,
          display: "flex",
          gap: "1.6cqw",
          marginTop: "1.4cqh",
        }}
      >
        {/* Left: controls */}
        <Box
          sx={{
            flex: 1.05,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: "0.6cqh",
            overflowY: "auto",
          }}
        >
          {CONTROLS.map((row) => (
            <Box
              key={row.input}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: "1.2cqw",
                background: "rgba(237,227,208,0.05)",
                border: "1px solid rgba(237,227,208,0.1)",
                borderRadius: "1.6cqw",
                padding: "0.7cqh 1.2cqw",
              }}
            >
              <KeyCap>{row.input}</KeyCap>
              <Typography
                sx={{ fontSize: "1cqw", color: "rgba(237,227,208,0.86)", lineHeight: 1.25 }}
              >
                {row.action}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Right: cast, journey, rules */}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: "1cqh",
            overflowY: "auto",
          }}
        >
          <Box sx={{ display: "flex", gap: "1cqw" }}>
            {CAST.map((fighter) => (
              <Box
                key={fighter.name}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "0.3cqh",
                  padding: "0.7cqh 0.6cqw",
                  borderRadius: "1.6cqw",
                  background: "rgba(237,227,208,0.04)",
                  border: "1px solid rgba(237,227,208,0.12)",
                }}
              >
                <Box
                  component="img"
                  src={fighter.src}
                  alt={fighter.name}
                  draggable={false}
                  sx={{ width: "100%", height: "7cqh", objectFit: "contain" }}
                />
                <Typography
                  sx={{ fontSize: "0.85cqw", fontWeight: 800, color: "#EDE3D0", lineHeight: 1.1 }}
                >
                  {fighter.name}
                </Typography>
                <Typography
                  sx={{ fontSize: "0.75cqw", color: "rgba(237,227,208,0.5)", lineHeight: 1.1 }}
                >
                  {fighter.note}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* The journey */}
          <Box
            sx={{
              padding: "1cqh 1.4cqw",
              borderRadius: "1.8cqw",
              background: "rgba(216,162,74,0.07)",
              border: "1px solid rgba(216,162,74,0.24)",
              display: "flex",
              flexDirection: "column",
              gap: "0.5cqh",
            }}
          >
            <Typography
              sx={{ fontSize: "0.95cqw", fontWeight: 800, letterSpacing: "0.2em", color: "#D8A24A" }}
            >
              THE JOURNEY
            </Typography>
            {ERAS.map((era) => (
              <Box key={era.id} sx={{ display: "flex", gap: "1cqw", alignItems: "baseline" }}>
                <Box
                  sx={{
                    width: "0.5cqw",
                    height: "0.5cqw",
                    borderRadius: "50%",
                    background: era.color,
                    flexShrink: 0,
                  }}
                />
                <Typography
                  sx={{ fontSize: "0.9cqw", color: "rgba(237,227,208,0.8)", lineHeight: 1.3 }}
                >
                  <b style={{ color: "#EDE3D0" }}>{era.name}</b> · {era.years} — {era.blurb}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* Rules */}
          <Box
            sx={{
              padding: "1cqh 1.4cqw",
              borderRadius: "1.8cqw",
              background: "rgba(198,90,26,0.08)",
              border: "1px solid rgba(198,90,26,0.28)",
              display: "flex",
              flexDirection: "column",
              gap: "0.5cqh",
            }}
          >
            <Typography
              sx={{ fontSize: "0.95cqw", fontWeight: 800, letterSpacing: "0.2em", color: "#E8913F" }}
            >
              GANIMI KAVA
            </Typography>
            {RULES.map((rule) => (
              <Box key={rule} sx={{ display: "flex", gap: "0.8cqw" }}>
                <Box sx={{ color: "#C65A1A", fontSize: "0.95cqw", lineHeight: 1.3 }}>◆</Box>
                <Typography
                  sx={{ fontSize: "0.9cqw", color: "rgba(237,227,208,0.72)", lineHeight: 1.3 }}
                >
                  {rule}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      <Box sx={{ marginTop: "1cqh", flexShrink: 0 }}>
        <JabaliBranding />
      </Box>
    </Box>
  );
}
