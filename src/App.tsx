import { useCallback, useEffect, useRef, useState } from "react";
import { PhaserGame, GameRef } from "./game/PhaserGame";
import { useGameState } from "./game/useGameState";
import { EventBus } from "./game/EventBus";
import { LoadingScreen, HUD, PauseMenu, GameOver, JourneyMap } from "./components/game-ui";
import { FieldButtons } from "./components/game-ui/FieldButtons";
import { DarshanLayer } from "./components/game-ui/DarshanLayer";
import { TravelBar } from "./components/game-ui/TravelBar";
import { TouchOverlay } from "./components/touch-overlay";

export default function App() {
  const gameRef = useRef<GameRef>(null);
  const {
    screen,
    score,
    stats,
    loadingProgress,
    finalScore,
    pauseGame,
    resumeGame,
    restartGame,
    castFlare,
    castAmbush,
  } = useGameState();

  const [mapOpen, setMapOpen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  // The game plays in BOTH orientations: landscape gets the wide 16:9 stage,
  // portrait gets a full-screen stage with the field letterboxed inside it and
  // the same on-screen controls, so a phone can never end up unplayable.
  useEffect(() => {
    const update = () => setIsPortrait(window.innerHeight > window.innerWidth * 1.05);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  const openMap = useCallback(() => {
    setMapOpen(true);
    EventBus.emit("map-open");
  }, []);

  const closeMap = useCallback(() => {
    setMapOpen(false);
    EventBus.emit("map-close");
  }, []);

  // Leaving the field (pause, game over, restart) always closes the map.
  useEffect(() => {
    if (screen !== "playing") setMapOpen(false);
  }, [screen]);

  const stageStyle: React.CSSProperties = isPortrait
    ? {
        position: "relative",
        width: "100vw",
        height: "100vh",
        background: "linear-gradient(180deg, #1b1b1f 0%, #770955 100%)",
        overflow: "hidden",
        containerType: "size" as React.CSSProperties["containerType"],
      }
    : {
        position: "relative",
        width: "min(100vw, calc(100vh * 16 / 9))",
        height: "min(100vh, calc(100vw * 9 / 16))",
        maxWidth: "1280px",
        maxHeight: "720px",
        background: "linear-gradient(180deg, #1b1b1f 0%, #770955 100%)",
        overflow: "hidden",
        containerType: "size" as React.CSSProperties["containerType"],
      };

  return (
    <div className="app-container">
      <div style={stageStyle}>
        {/* Phaser canvas — fallback gradient shows through transparent canvas */}
        <PhaserGame ref={gameRef} />

        {/* React UI layers - all positioned within canvas bounds */}
        {screen === "loading" && <LoadingScreen progress={loadingProgress} />}
        {screen === "playing" && (
          <>
            {/*
              HUD stats contract: every stat displayed here must be emitted by
              the scene via EventBus "game-stats". Displaying a stat nothing
              emits shows a frozen value.
            */}
            {!mapOpen && (
              <HUD
                score={score}
                stats={stats}
                onPause={pauseGame}
                onFlare={castFlare}
                onAmbush={castAmbush}
                onOpenMap={openMap}
              />
            )}
            {/* CAM · warcry · festival — touch-first, works in both orientations */}
            {!mapOpen && <FieldButtons stats={stats} />}
            {/* RUN / RIDE / PALKHI + choose the next fort to travel to */}
            {!mapOpen && <TravelBar stats={stats} />}
            {/*
              The joystick and action buttons are ALWAYS on screen (forceShow),
              on desktop and phone, in landscape and portrait: A = Talwar slash,
              B = boulder roll. Keyboard (WASD/arrows, Space, J) works too.
            */}
            {!mapOpen && (
              <TouchOverlay forceShow buttonALabel="⚔" buttonBLabel="⛰" />
            )}
            {/* Temple interior — the deity, shown when the Mavala steps inside */}
            <DarshanLayer />
            {mapOpen && <JourneyMap stats={stats} onClose={closeMap} />}
          </>
        )}
        {screen === "paused" && <PauseMenu onResume={resumeGame} onRestart={restartGame} />}
        {screen === "gameover" && (
          <GameOver score={finalScore} onRestart={restartGame} />
        )}

        {/* Portrait still plays — this only suggests the wider view. */}
        {isPortrait && screen === "playing" && !mapOpen && (
          <div className="rotate-tip" role="status">
            ⟳ Rotate for the wide battle view — or keep playing
          </div>
        )}
      </div>
    </div>
  );
}
